export type UserRole = "student" | "teacher";
export type CohortGroupType = "treatment" | "control";
export type StudentAccountType = "eksperimen" | "kontrol" | "umum";

export type MaterialType = "text" | "video" | "simulation" | "flashcard";
export type QuestionPurpose = "test" | "practice" | "mission";
export type TestForm = "A" | "B";
export type AnswerType = "mcq" | "numeric";
export type TestType = "pretest" | "posttest";
export type TestStatus = "in_progress" | "submitted";
export type MissionStatus = "locked" | "in_progress" | "completed";
export type XpSourceType = "question" | "mission" | "material";
export type ChatProvider = "groq" | "gemini" | "hint_only";
export type AppEventLevel = "info" | "warn" | "error";

export interface Cohort {
  id: string;
  created_by: string;
  name: string;
  join_code: string;
  group_type: CohortGroupType;
  is_active: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  role: UserRole;
  cohort_id: string | null;
  full_name: string;
  anon_code: string;
  consent_at: string | null;
  consent_version: string | null;
  created_at: string;
}

export interface ModuleRecord {
  id: string;
  created_by: string | null;
  title: string;
  learning_objective: string;
  order_no: number;
  is_published: boolean;
  created_at: string;
}

export interface MaterialRecord {
  id: string;
  module_id: string;
  type: MaterialType;
  title: string;
  content: string;
  embed_url: string | null;
  is_required: boolean;
  is_visible: boolean;
  order_no: number;
  created_at: string;
}

export interface MissionRecord {
  id: string;
  module_id: string;
  title: string;
  scenario: string;
  xp_reward: number;
  is_required: boolean;
  order_no: number;
  created_at: string;
}

export interface ScienceIndicator {
  id: string;
  code: string;
  name: string;
  description: string;
  source_reference: string;
  created_at: string;
}

export interface QuestionStimulus {
  type: "table" | "text" | "chart_data";
  title?: string;
  headers?: string[];
  rows?: string[][];
  body?: string;
}

export interface QuestionRecord {
  id: string;
  module_id: string;
  mission_id: string | null;
  indicator_id: string;
  purpose: QuestionPurpose;
  form: TestForm | null;
  pair_key: string | null;
  stem: string;
  stimulus: QuestionStimulus | null;
  answer_type: AnswerType;
  numeric_answer: number | null;
  numeric_tolerance: number | null;
  explanation: string;
  base_xp: number;
  is_locked: boolean;
  created_at: string;
}

export interface QuestionOptionRecord {
  id: string;
  question_id: string;
  label: "A" | "B" | "C" | "D" | "E";
  option_text: string;
  is_correct: boolean;
  feedback: string;
}

export interface QuestionHintRecord {
  id: string;
  question_id: string;
  level: 1 | 2 | 3;
  hint_text: string;
}

export interface CohortTestWindow {
  id: string;
  cohort_id: string;
  module_id: string;
  type: TestType;
  opens_at: string;
  closes_at: string;
}

export interface TestSession {
  id: string;
  student_id: string;
  module_id: string;
  type: TestType;
  form: TestForm;
  status: TestStatus;
  score: number | null;
  started_at: string;
  submitted_at: string | null;
}

export interface TestSurvey {
  test_session_id: string;
  used_site_outside_class: boolean;
  used_other_ai: boolean;
  study_minutes_outside: number;
  notes: string | null;
}

export interface AttemptRecord {
  id: string;
  student_id: string;
  question_id: string;
  test_session_id: string | null;
  selected_option_id: string | null;
  answer_text: string | null;
  is_correct: boolean;
  hints_used: number;
  attempt_no: number;
  created_at: string;
}

export interface BadgeRecord {
  id: string;
  code: string;
  name: string;
  description: string;
  criteria: Record<string, unknown>;
}
