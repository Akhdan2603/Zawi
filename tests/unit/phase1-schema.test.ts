import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";

const EXPECTED_22_TABLES = [
  "cohorts",
  "profiles",
  "modules",
  "materials",
  "missions",
  "science_indicators",
  "questions",
  "question_options",
  "question_hints",
  "cohort_test_windows",
  "test_sessions",
  "test_surveys",
  "attempts",
  "material_progress",
  "mission_progress",
  "xp_transactions",
  "badges",
  "student_badges",
  "chat_sessions",
  "chat_messages",
  "ai_usage_daily",
  "app_events",
];

describe("Phase 1 SQL Schema Compliance (Section 17 PDF)", () => {
  it("defines all 22 required tables in 0001_initial_schema.sql", () => {
    const sql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/0001_initial_schema.sql"),
      "utf8"
    );

    const createdTables = [...sql.matchAll(/create table if not exists public\.([a-z_]+)/g)].map(
      (m) => m[1]
    );

    expect(createdTables).toHaveLength(22);
    for (const table of EXPECTED_22_TABLES) {
      expect(createdTables).toContain(table);
    }
  });

  it("enables RLS on all 22 tables in 0003_rls_policies.sql", () => {
    const rls = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/0003_rls_policies.sql"),
      "utf8"
    );
    for (const table of EXPECTED_22_TABLES) {
      expect(rls).toContain(`alter table public.${table} enable row level security;`);
    }
  });
});
