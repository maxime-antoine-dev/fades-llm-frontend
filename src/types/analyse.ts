export type AnalyzeStatus = "idle" | "loading" | "done";
export type JobType = "analyze" | "rewrite";

export interface AnalyzeState {
  status: AnalyzeStatus;

  /**
   * Layout is persisted so we can keep split layout during retry/rewrite,
   * and restore properly after refresh.
   */
  layout: "single" | "split";

  /**
   * Which job is currently running (only meaningful when status === "loading").
   * Used to resume after refresh.
   */
  job: JobType | null;

  text: string;
  response: string;
  lastUpdatedAt: number | null;
}
