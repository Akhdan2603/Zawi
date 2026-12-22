export interface ResearchCsvRow {
  anon_code: string;
  cohort_name: string;
  group_type: string;
  module_id: string;
  module_title: string;
  pre_form: string;
  post_form: string;
  pretest: number | string;
  posttest: number | string;
  n_gain: number | string;
  ls1_pct: number | string;
  ls2_pct: number | string;
  ls3_pct: number | string;
  xp_total: number;
  level: number;
  hints_used_total: number;
  used_site_outside_class: boolean | string;
  used_other_ai: boolean | string;
  study_minutes_outside: number | string;
  chat_messages_count: number;
}

export const RESEARCH_CSV_HEADERS: Array<keyof ResearchCsvRow> = [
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
];

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Menghasilkan berkas CSV penelitian teranonimkan sesuai Tabel 39 PDF.
 * Tidak pernah menyertakan nama asli siswa (`full_name`) atau email.
 */
export function buildResearchCsv(rows: ResearchCsvRow[]): string {
  const headerLine = RESEARCH_CSV_HEADERS.join(",");
  const dataLines = rows.map((row) =>
    RESEARCH_CSV_HEADERS.map((key) => escapeCsvCell(row[key])).join(",")
  );
  return [headerLine, ...dataLines].join("\r\n");
}
