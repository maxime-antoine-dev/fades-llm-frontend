import { useCallback, useEffect, useMemo, useRef } from "react";
import Button from "../components/Button";
import AiLoader from "../components/AiLoader";
import TextArea from "../components/TextArea";
import Panel from "../components/Panel";
import type { AnalyzeState, JobType } from "../types/analyse";
import usePersistedState from "../hooks/userPersistedState";

const STORAGE_KEY = "fades.analyze.state.v3";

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
    }, 5200);
  });
}

function simulateRewriteCall(inputText: string): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => {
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
    }, 3100);
  });
}

export default function AnalyzePage() {
  const [state, setState] = usePersistedState<AnalyzeState>(STORAGE_KEY, initialState);
  const inFlightRef = useRef(false);

  const { status, layout, text, response, job } = state;

  const isBusy = status === "loading";
  const busyLabel = job === "rewrite" ? "Rewriting…" : "Analyzing…";

  const canEdit = status === "idle";
  const showSingle = layout === "single";
  const showSplit = layout === "split";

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

  const runFirstAnalyze = useCallback(() => startJob("analyze", false), [startJob]);
  const retryAnalyze = useCallback(() => startJob("analyze", true), [startJob]);
  const rewriteText = useCallback(() => startJob("rewrite", true), [startJob]);

  // Resume after refresh if mid-job
  useEffect(() => {
    if (status !== "loading") return;
    if (!text.trim()) {
      resetToNewAnalyze();
      return;
    }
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

          {/* ✅ Bordure “thinking” aussi lors de la première analyse */}
          <Panel
            title="Input"
            isThinking={isBusy}
            actions={
              !isBusy ? (
                <Button variant="primary" onClick={runFirstAnalyze} disabled={!text.trim()}>
                  Analyze
                </Button>
              ) : (
                <AiLoader label={busyLabel} />
              )
            }
          >
            <TextArea
              value={text}
              onChange={setText}
              disabled={!canEdit}
              placeholder="Paste or type text to analyze..."
              rows={10}
            />
          </Panel>
        </div>
      )}

      {showSplit && (
        <div className="analyze__split">
          <Panel
            title="Input"
            isThinking={isBusy}
            actions={
              <>
                {/* ✅ Primary: Rewrite */}
                <Button variant="primary" onClick={rewriteText} disabled={isBusy || !text.trim()}>
                  Rewrite
                </Button>

                {/* ✅ Secondary: others */}
                <Button variant="secondary" onClick={retryAnalyze} disabled={isBusy || !text.trim()}>
                  Retry
                </Button>

                <Button variant="secondary" onClick={resetToNewAnalyze} disabled={isBusy}>
                  New analyze
                </Button>
              </>
            }
          >
            <TextArea value={text} disabled rows={16} />
          </Panel>

          <Panel title="Result">
            {isBusy ? (
              <div className="panel__busy">
                <AiLoader label={busyLabel} />
              </div>
            ) : (
              <pre className="response">{response || "No response."}</pre>
            )}
          </Panel>
        </div>
      )}
    </section>
  );
}
