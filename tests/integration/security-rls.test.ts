import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockGetAuthContext = vi.fn();
const mockAdminFrom = vi.fn();
const mockAdminRpc = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getAuthContext: () => mockGetAuthContext(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: mockAdminFrom,
    rpc: mockAdminRpc,
  }),
}));

import { GET as getMe } from "@/app/api/me/route";
import { GET as getTeacherOverview } from "@/app/api/teacher/overview/route";
import { GET as exportCsv } from "@/app/api/teacher/export.csv/route";
import { GET as getMaterial } from "@/app/api/materials/[id]/route";
import { POST as postAttempt } from "@/app/api/questions/[id]/attempt/route";
import { POST as postHint } from "@/app/api/questions/[id]/hint/route";
import { POST as createChatSession } from "@/app/api/chat/sessions/route";
import { POST as cronKeepalive } from "@/app/api/cron/keepalive/route";

function makeTableChain(result: { data?: unknown; count?: number; error?: unknown }) {
  const chain: Record<string, unknown> = {
    select: () => chain,
    insert: () => chain,
    update: () => chain,
    delete: () => chain,
    eq: () => chain,
    neq: () => chain,
    is: () => chain,
    not: () => chain,
    in: () => chain,
    gte: () => chain,
    contains: () => chain,
    order: () => chain,
    limit: () => chain,
    maybeSingle: async () => result,
    single: async () => result,
    then: (resolve: (val: unknown) => void) => resolve(result),
  };
  return chain;
}

describe("Phase 8 API Authorization, Role Isolation & Research Gate Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAdminFrom.mockImplementation(() => makeTableChain({ data: null, count: 0 }));
    mockAdminRpc.mockResolvedValue({ data: false, error: null });
  });

  it("rejects unauthenticated requests with 401 across student and teacher endpoints", async () => {
    mockGetAuthContext.mockResolvedValue(null);

    const r1 = await getMe();
    expect(r1.status).toBe(401);

    const r2 = await getTeacherOverview();
    expect(r2.status).toBe(401);

    const r3 = await exportCsv(new NextRequest("http://localhost/api/teacher/export.csv"));
    expect(r3.status).toBe(401);
  });

  it("blocks student accounts from accessing teacher endpoints (403 FORBIDDEN)", async () => {
    mockGetAuthContext.mockResolvedValue({
      userId: "stu-1",
      email: "siswa@example.com",
      role: "student",
      fullName: "Siswa Satu",
      anonCode: "S-11111111",
      cohortId: "coh-1",
      cohort: { id: "coh-1", name: "X-A", group_type: "treatment", is_active: true },
      accountType: "eksperimen",
      consentAt: "2026-12-20T00:00:00Z",
      consentVersion: "v1.0",
    });

    const rOverview = await getTeacherOverview();
    expect(rOverview.status).toBe(403);

    const rExport = await exportCsv(new NextRequest("http://localhost/api/teacher/export.csv"));
    expect(rExport.status).toBe(403);
  });

  it("blocks control group students from accessing learning materials, attempts, hints, and chatbot", async () => {
    mockGetAuthContext.mockResolvedValue({
      userId: "stu-ctrl",
      email: "kontrol@example.com",
      role: "student",
      fullName: "Siswa Kontrol",
      anonCode: "S-22222222",
      cohortId: "coh-ctrl",
      cohort: { id: "coh-ctrl", name: "X-B", group_type: "control", is_active: true },
      accountType: "kontrol",
      consentAt: "2026-12-20T00:00:00Z",
      consentVersion: "v1.0",
    });

    const rMat = await getMaterial(new Request("http://localhost"), {
      params: Promise.resolve({ id: "mat-1" }),
    });
    expect(rMat.status).toBe(403);

    const rAtt = await postAttempt(
      new NextRequest("http://localhost/api/questions/q1/attempt", {
        method: "POST",
        body: JSON.stringify({ answer_text: "10" }),
      }),
      { params: Promise.resolve({ id: "q1" }) }
    );
    expect(rAtt.status).toBe(403);

    const rHint = await postHint(new Request("http://localhost"), {
      params: Promise.resolve({ id: "q1" }),
    });
    expect(rHint.status).toBe(403);

    const rChat = await createChatSession(
      new NextRequest("http://localhost/api/chat/sessions", {
        method: "POST",
        body: JSON.stringify({ module_id: "33333333-3333-4333-8333-333333333301" }),
      })
    );
    expect(rChat.status).toBe(403);
  });

  it("blocks hints and chatbot sessions when student has an active in_progress test session", async () => {
    mockGetAuthContext.mockResolvedValue({
      userId: "stu-exp",
      email: "exp@example.com",
      role: "student",
      fullName: "Siswa Eksperimen",
      anonCode: "S-33333333",
      cohortId: "coh-exp",
      cohort: { id: "coh-exp", name: "X-A", group_type: "treatment", is_active: true },
      accountType: "eksperimen",
      consentAt: "2026-12-20T00:00:00Z",
      consentVersion: "v1.0",
    });

    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "test_sessions") {
        return makeTableChain({ data: { id: "active-session-id" } });
      }
      return makeTableChain({ data: null, count: 0 });
    });

    const rHint = await postHint(new Request("http://localhost"), {
      params: Promise.resolve({ id: "q1" }),
    });
    expect(rHint.status).toBe(403);

    const rChat = await createChatSession(
      new NextRequest("http://localhost/api/chat/sessions", {
        method: "POST",
        body: JSON.stringify({ module_id: "33333333-3333-4333-8333-333333333301" }),
      })
    );
    expect(rChat.status).toBe(403);
  });

  it("blocks answering test questions through the practice/mission attempt endpoint", async () => {
    mockGetAuthContext.mockResolvedValue({
      userId: "stu-exp",
      email: "exp@example.com",
      role: "student",
      fullName: "Siswa Eksperimen",
      anonCode: "S-33333333",
      cohortId: "coh-exp",
      cohort: { id: "coh-exp", name: "X-A", group_type: "treatment", is_active: true },
      accountType: "eksperimen",
      consentAt: "2026-12-20T00:00:00Z",
      consentVersion: "v1.0",
    });

    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "questions") {
        return makeTableChain({
          data: {
            id: "test-q-1",
            module_id: "m1",
            mission_id: null,
            purpose: "test",
            answer_type: "mcq",
            numeric_answer: null,
            numeric_tolerance: null,
            explanation: "",
            base_xp: 0,
            question_options: [],
          },
        });
      }
      return makeTableChain({ data: null, count: 0 });
    });

    const rAtt = await postAttempt(
      new NextRequest("http://localhost/api/questions/test-q-1/attempt", {
        method: "POST",
        body: JSON.stringify({ selected_option_id: "11111111-1111-4111-8111-111111111111" }),
      }),
      { params: Promise.resolve({ id: "test-q-1" }) }
    );
    expect(rAtt.status).toBe(403);
  });

  it("rejects cron keepalive calls without valid CRON_SECRET", async () => {
    process.env.CRON_SECRET = "super-secret-cron-token-123";
    const req = new NextRequest("http://localhost/api/cron/keepalive", {
      method: "POST",
      headers: { "x-cron-secret": "wrong-token" },
    });
    const res = await cronKeepalive(req);
    expect(res.status).toBe(401);
  });
});
