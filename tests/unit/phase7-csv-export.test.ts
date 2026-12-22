import { describe, expect, it } from "vitest";
import {
  buildResearchCsv,
  RESEARCH_CSV_HEADERS,
} from "@/lib/domain/csv-export";

describe("Phase 7 Anonymized CSV Research Export (PDF Table 39)", () => {
  it("contains all required Table 39 columns and zero PII headers", () => {
    expect(RESEARCH_CSV_HEADERS).toEqual([
      "anon_code",
      "cohort_name",
      "group_type",
      "module_id",
      "module_title",
      "pre_form",
      "post_form",
      "pretest",
      "posttest",
      "n_gain",
      "ls1_pct",
      "ls2_pct",
      "ls3_pct",
      "xp_total",
      "level",
      "hints_used_total",
      "used_site_outside_class",
      "used_other_ai",
      "study_minutes_outside",
      "chat_messages_count",
    ]);

    expect(RESEARCH_CSV_HEADERS).not.toContain("full_name");
    expect(RESEARCH_CSV_HEADERS).not.toContain("email");
  });

  it("formats RFC-4180 CSV rows accurately with escaping", () => {
    const csv = buildResearchCsv([
      {
        anon_code: "S-1234ABCD",
        cohort_name: "X-A, Eksperimen",
        group_type: "treatment",
        module_id: "mod-1",
        module_title: "M1: Usaha oleh Gaya",
        pre_form: "A",
        post_form: "B",
        pretest: 40,
        posttest: 70,
        n_gain: 0.5,
        ls1_pct: 75,
        ls2_pct: 100,
        ls3_pct: 66.7,
        xp_total: 240,
        level: 3,
        hints_used_total: 2,
        used_site_outside_class: false,
        used_other_ai: false,
        study_minutes_outside: 30,
        chat_messages_count: 4,
      },
    ]);

    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("anon_code,cohort_name,group_type");
    expect(lines[1]).toContain('S-1234ABCD,"X-A, Eksperimen",treatment');
    expect(lines[1]).toContain(",40,70,0.5,");
  });
});
