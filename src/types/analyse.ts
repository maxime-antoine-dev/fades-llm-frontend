export type AnalyzeStatus = "idle" | "loading" | "done";
export type JobType = "analyze" | "rewrite";

export interface FallacySpan {
  quote: string;
  start_char: number;
  end_char: number;
}

export interface Fallacy {
  id: string; // added for UI mapping (hover)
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

  /** What the user types before the first analyze */
  draftText: string;

  /** What we render on the left once analyzed (demo: chosen randomly) */
  analyzedText: string;

  /** Structured response */
  result: AnalysisResult | null;

  lastUpdatedAt: number | null;
}
