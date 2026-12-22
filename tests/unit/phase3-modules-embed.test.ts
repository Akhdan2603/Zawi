import { describe, expect, it } from "vitest";
import { validateAndNormalizeEmbedUrl } from "@/lib/domain/embed-validator";
import { computeModulesStatus } from "@/lib/domain/modules";

describe("Phase 3 Embed Domain Validation & Module Gating", () => {
  it("normalizes YouTube URLs to youtube-nocookie and allows PhET", () => {
    const yt1 = validateAndNormalizeEmbedUrl(
      "https://www.youtube.com/watch?v=w4QFJb9a8vo"
    );
    expect(yt1.valid).toBe(true);
    expect(yt1.normalizedUrl).toBe(
      "https://www.youtube-nocookie.com/embed/w4QFJb9a8vo"
    );

    const yt2 = validateAndNormalizeEmbedUrl("https://youtu.be/w4QFJb9a8vo");
    expect(yt2.valid).toBe(true);
    expect(yt2.normalizedUrl).toBe(
      "https://www.youtube-nocookie.com/embed/w4QFJb9a8vo"
    );

    const phet = validateAndNormalizeEmbedUrl(
      "https://phet.colorado.edu/sims/html/energy-skate-park/latest/energy-skate-park_all.html"
    );
    expect(phet.valid).toBe(true);
    expect(phet.provider).toBe("phet");
  });

  it("rejects non-HTTPS or disallowed embed domains", () => {
    expect(
      validateAndNormalizeEmbedUrl("http://www.youtube.com/watch?v=w4QFJb9a8vo")
        .valid
    ).toBe(false);
    expect(
      validateAndNormalizeEmbedUrl("https://evil.example.com/embed/123").valid
    ).toBe(false);
  });

  it("gates experiment students behind pretest and sequential module completion", () => {
    const modules = [
      {
        id: "m1",
        title: "M1",
        learning_objective: "Obj 1",
        order_no: 1,
        is_published: true,
        requiredMaterialIds: ["mat1"],
        requiredMissionIds: ["mis1"],
      },
      {
        id: "m2",
        title: "M2",
        learning_objective: "Obj 2",
        order_no: 2,
        is_published: true,
        requiredMaterialIds: ["mat2"],
        requiredMissionIds: ["mis2"],
      },
    ];

    // Before pretest: M1 learning locked, M2 locked
    const beforePretest = computeModulesStatus({
      modules,
      completedMaterialIds: new Set(),
      completedMissionIds: new Set(),
      testSessions: [],
      manualUnlockedModuleIds: new Set(),
      accountType: "eksperimen",
    });
    expect(beforePretest[0].learning_unlocked).toBe(false);
    expect(beforePretest[1].status).toBe("locked");

    // After M1 pretest submitted: M1 learning unlocked
    const afterPretest = computeModulesStatus({
      modules,
      completedMaterialIds: new Set(),
      completedMissionIds: new Set(),
      testSessions: [{ module_id: "m1", type: "pretest", status: "submitted" }],
      manualUnlockedModuleIds: new Set(),
      accountType: "eksperimen",
    });
    expect(afterPretest[0].learning_unlocked).toBe(true);
    expect(afterPretest[1].status).toBe("locked");

    // After M1 units + posttest completed: M2 unlocks for pretest
    const afterM1Complete = computeModulesStatus({
      modules,
      completedMaterialIds: new Set(["mat1"]),
      completedMissionIds: new Set(["mis1"]),
      testSessions: [
        { module_id: "m1", type: "pretest", status: "submitted" },
        { module_id: "m1", type: "posttest", status: "submitted" },
      ],
      manualUnlockedModuleIds: new Set(),
      accountType: "eksperimen",
    });
    expect(afterM1Complete[0].status).toBe("completed");
    expect(afterM1Complete[1].status).toBe("in_progress");
  });

  it("blocks learning access for control accounts", () => {
    const res = computeModulesStatus({
      modules: [
        {
          id: "m1",
          title: "M1",
          learning_objective: "Obj 1",
          order_no: 1,
          is_published: true,
          requiredMaterialIds: ["mat1"],
          requiredMissionIds: ["mis1"],
        },
      ],
      completedMaterialIds: new Set(),
      completedMissionIds: new Set(),
      testSessions: [],
      manualUnlockedModuleIds: new Set(),
      accountType: "kontrol",
    });
    expect(res[0].learning_unlocked).toBe(false);
  });
});
