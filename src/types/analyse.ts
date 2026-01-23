export type AnalyzeStatus = "idle" | "loading" | "done";
export type JobType = "analyze" | "rewrite";

export interface ApiError {
  message: string;
  code?: string;
  status?: number;
}

export interface FallacySpan {
  quote: string;
  start_char: number;
  end_char: number;
}

export interface Fallacy {
  id: string; // for UI mapping (hover)
  type: string;
  confidence: number; // 0..1
  evidence_quotes: string[];
  spans: FallacySpan[];
  rationale: string;
}

export interface AnalysisResult {
  has_fallacy: boolean;
  fallacies: Fallacy[];
  overall_explanation: string;
}

export interface AnalyzeState {
  status: AnalyzeStatus;
  layout: "single" | "split";
  job: JobType | null;

  draftText: string; // what the user typed initially
  analyzedText: string; // what we highlight (input reference)
  rewrittenText: string | null; // shown above analysis when rewrite is requested

  result: AnalysisResult | null;

  error: ApiError | null;
  lastRequestMs: number | null; // client-side measured duration
  lastServerTotalS: number | null; // from API meta.timings_s.total if provided

  lastUpdatedAt: number | null;
}
