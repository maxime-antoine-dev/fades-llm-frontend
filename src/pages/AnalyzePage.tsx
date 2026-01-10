import { useCallback, useEffect, useMemo, useRef } from "react";
import Button from "../components/Button";
import Loader from "../components/Loader";
import TextArea from "../components/TextArea";
import usePersistedState from "../hooks/userPersistedState";
import type { AnalyzeState, JobType } from "../types/analyse";

const STORAGE_KEY = "fades.analyze.state.v2";

const initialState: AnalyzeState = {
  status: "idle",
  layout: "single",
  job: null,
  text: "",
  response: "",
  lastUpdatedAt: null,
};

function simulateAnalyzeCall(inputText: string): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(
        [
          "✅ Analysis complete (placeholder).",
          "",
          "Detected fallacies (example):",
          "- Strawman (confidence: 0.71)",
          "- Hasty generalization (confidence: 0.63)",
          "",
          "Explanation:",
          "The text contains a broad conclusion based on limited evidence and misrepresents an opposing position.",
          "",
          "Original input length:",
          `${inputText.length} characters.`,
        ].join("\n")
      );
    }, 1200);
  });
}

function simulateRewriteCall(inputText: string): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Very simple placeholder rewrite: trim lines, normalize spaces, and add a header.
      const cleaned = inputText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .join(" ")
        .replace(/\s+/g, " ");

      resolve(
        [
          "✍️ Rewrite complete (placeholder).",
          "",
          "Rewritten version:",
          "",
          cleaned.length ? cleaned : "(empty)",
          "",
          "Notes:",
          "- This is a simulated rewrite result.",
          "- Later, this will call your API endpoint for rewriting.",
        ].join("\n")
      );
    }, 1100);
  });
}

export default function AnalyzePage() {
  const [state, setState] = usePersistedState<AnalyzeState>(
    STORAGE_KEY,
    initialState
  );
  const inFlightRef = useRef(false);

  const { status, layout, text, response, job } = state;

  const canEdit = status === "idle";
  const showSingle = layout === "single";
  const showSplit = layout === "split";

  const isBusy = status === "loading";
  const busyLabel = job === "rewrite" ? "Rewriting…" : "Analyzing…";

  const setText = useCallback(
    (nextText: string) => {
      setState((s) => ({
        ...s,
        text: nextText,
        lastUpdatedAt: Date.now(),
      }));
    },
    [setState]
  );

  const resetToNewAnalyze = useCallback(() => {
    setState({
      ...initialState,
      lastUpdatedAt: Date.now(),
    });
  }, [setState]);

  const startJob = useCallback(
    async (jobType: JobType, keepSplitLayout: boolean) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      if (inFlightRef.current) return;
      inFlightRef.current = true;

      setState((s) => ({
        ...s,
        status: "loading",
        job: jobType,
        response: "",
        layout: keepSplitLayout ? "split" : "single",
        lastUpdatedAt: Date.now(),
      }));

      try {
        const result =
          jobType === "rewrite"
            ? await simulateRewriteCall(trimmed)
            : await simulateAnalyzeCall(trimmed);

        setState((s) => ({
          ...s,
          status: "done",
          job: null,
          response: result,
          layout: "split",
          lastUpdatedAt: Date.now(),
        }));
      } finally {
        inFlightRef.current = false;
      }
    },
    [setState, text]
  );

  const runFirstAnalyze = useCallback(
    () => startJob("analyze", false),
    [startJob]
  );
  const retryAnalyze = useCallback(() => startJob("analyze", true), [startJob]);
  const rewriteText = useCallback(() => startJob("rewrite", true), [startJob]);

  // Resume after refresh if we were mid-job.
  useEffect(() => {
    if (status !== "loading") return;
    if (!text.trim()) {
      resetToNewAnalyze();
      return;
    }

    // Resume exactly the same job type once.
    if (!inFlightRef.current) {
      startJob(job ?? "analyze", true);
    }
  }, [status, text, job, startJob, resetToNewAnalyze]);

  const layoutClass = useMemo(() => {
    if (showSplit) return "analyze analyze--split";
    if (isBusy) return "analyze analyze--loading";
    return "analyze";
  }, [showSplit, isBusy]);

  return (
    <section className={layoutClass}>
      {showSingle && (
        <div className="analyze__single">
          <h1 className="title">Detect Fallacies</h1>

          <TextArea
            value={text}
            onChange={setText}
            disabled={!canEdit}
            placeholder="Paste or type text to analyze..."
            rows={10}
          />

          <div className="actions">
            {!isBusy && (
              <Button onClick={runFirstAnalyze} disabled={!text.trim()}>
                Analyze
              </Button>
            )}

            {isBusy && <Loader label={busyLabel} />}
          </div>
        </div>
      )}

      {showSplit && (
        <div className="analyze__split">
          <div className="panel">
            <div className="panel__header">
              <h2 className="panel__title">Input</h2>
            </div>

            <TextArea value={text} disabled rows={16} />

            {/* ✅ New buttons under the left text */}
            <div className="panel__actions">
              <Button
                className="button--secondary"
                onClick={rewriteText}
                disabled={isBusy || !text.trim()}
              >
                Rewrite
              </Button>

              <Button
                className="button--secondary"
                onClick={retryAnalyze}
                disabled={isBusy || !text.trim()}
              >
                Retry
              </Button>

              <Button onClick={resetToNewAnalyze} disabled={isBusy}>
                New analyze
              </Button>
            </div>
          </div>

          <div className="panel">
            <div className="panel__header">
              <h2 className="panel__title">Result</h2>
            </div>

            {isBusy ? (
              <div className="panel__busy">
                <Loader label={busyLabel} />
              </div>
            ) : (
              <pre className="response">{response || "No response."}</pre>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
