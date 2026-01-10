import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Button from "../components/Button";
import AiLoader from "../components/AiLoader";
import TextArea from "../components/TextArea";
import Panel from "../components/Panel";
import HighlightedText from "../components/HighlightedText";
import FallacyCard from "../components/FallacyCard";
import { getMockRewriteFromAnalysis, getRandomMockAnalysis } from "../mock/mockAnalysis";
import type { AnalyzeState, JobType } from "../types/analyse";
import usePersistedState from "../hooks/userPersistedState";

const STORAGE_KEY = "fades.analyze.state.v4";

const initialState: AnalyzeState = {
  status: "idle",
  layout: "single",
  job: null,
  draftText: "",
  analyzedText: "",
  result: null,
  lastUpdatedAt: null,
};

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function simulateAnalyze(): Promise<{ analyzedText: string; result: AnalyzeState["result"] }> {
  await sleep(900 + Math.floor(Math.random() * 600));
  const { analyzedText, result } = getRandomMockAnalysis();
  return { analyzedText, result };
}

async function simulateRewrite(analyzedText: string): Promise<{ analyzedText: string; result: AnalyzeState["result"] }> {
  await sleep(700 + Math.floor(Math.random() * 500));
  const { analyzedText: rewritten, result } = getMockRewriteFromAnalysis(analyzedText);
  return { analyzedText: rewritten, result };
}

export default function AnalyzePage() {
  const [state, setState] = usePersistedState<AnalyzeState>(STORAGE_KEY, initialState);
  const inFlightRef = useRef(false);

  const [hoveredFallacyId, setHoveredFallacyId] = useState<string | null>(null);

  const { status, layout, draftText, analyzedText, result, job } = state;

  const isBusy = status === "loading";
  const busyLabel = job === "rewrite" ? "Rewriting…" : "Analyzing…";

  const showSingle = layout === "single";
  const showSplit = layout === "split";

  const canEdit = status === "idle";

  const setDraftText = useCallback(
    (nextText: string) => {
      setState((s) => ({
        ...s,
        draftText: nextText,
        lastUpdatedAt: Date.now(),
      }));
    },
    [setState]
  );

  const resetToNewAnalyze = useCallback(() => {
    setHoveredFallacyId(null);
    setState({
      ...initialState,
      lastUpdatedAt: Date.now(),
    });
  }, [setState]);

  const startJob = useCallback(
    async (jobType: JobType, keepSplitLayout: boolean) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;

      setHoveredFallacyId(null);

      setState((s) => ({
        ...s,
        status: "loading",
        job: jobType,
        layout: keepSplitLayout ? "split" : "single",
        lastUpdatedAt: Date.now(),
      }));

      try {
        if (jobType === "rewrite") {
          const baseText = state.analyzedText || state.draftText || "";
          const res = await simulateRewrite(baseText);

          setState((s) => ({
            ...s,
            status: "done",
            job: null,
            layout: "split",
            analyzedText: res.analyzedText,
            result: res.result,
            lastUpdatedAt: Date.now(),
          }));
          return;
        }

        // analyze
        const res = await simulateAnalyze();

        setState((s) => ({
          ...s,
          status: "done",
          job: null,
          layout: "split",
          analyzedText: res.analyzedText,
          result: res.result,
          lastUpdatedAt: Date.now(),
        }));
      } finally {
        inFlightRef.current = false;
      }
    },
    [setState, state.analyzedText, state.draftText]
  );

  const runFirstAnalyze = useCallback(() => startJob("analyze", false), [startJob]);
  const retryAnalyze = useCallback(() => startJob("analyze", true), [startJob]);
  const rewrite = useCallback(() => startJob("rewrite", true), [startJob]);

  // Resume after refresh if mid-job
  useEffect(() => {
    if (status !== "loading") return;
    if (inFlightRef.current) return;

    // If we were loading after refresh, just redo the last job (demo behavior)
    startJob(job ?? "analyze", true);
  }, [status, job, startJob]);

  const layoutClass = useMemo(() => {
    if (showSplit) return "analyze analyze--split";
    return "analyze";
  }, [showSplit]);

  const hasFallacy = Boolean(result?.has_fallacy);
  const fallacies = result?.fallacies ?? [];

  return (
    <section className={layoutClass}>
      {showSingle && (
        <div className="analyze__single">
          <h1 className="title">Detect Fallacies</h1>

          <Panel
            title="Input"
            isThinking={isBusy}
            actions={
              !isBusy ? (
                <Button variant="primary" onClick={runFirstAnalyze} disabled={!draftText.trim()}>
                  Analyze
                </Button>
              ) : (
                <AiLoader label={busyLabel} />
              )
            }
          >
            <TextArea
              value={draftText}
              onChange={setDraftText}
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
                {/* ✅ Rewrite only when has_fallacy = true */}
                {hasFallacy ? (
                  <Button variant="primary" onClick={rewrite} disabled={isBusy}>
                    Rewrite
                  </Button>
                ) : null}

                <Button variant="secondary" onClick={retryAnalyze} disabled={isBusy}>
                  Retry
                </Button>

                <Button variant="secondary" onClick={resetToNewAnalyze} disabled={isBusy}>
                  New analyze
                </Button>
              </>
            }
          >
            {/* ✅ Highlighted text (not textarea) */}
            <HighlightedText
              text={analyzedText || draftText}
              fallacies={fallacies}
              activeFallacyId={hoveredFallacyId}
              onHoverFallacy={setHoveredFallacyId}
            />
          </Panel>

          <Panel title="Result">
            {isBusy ? (
              <div className="panel__busy">
                <AiLoader label={busyLabel} />
              </div>
            ) : (
              <div className="resultView">
                <div className="resultView__overall">{result?.overall_explanation ?? "No result."}</div>

                {fallacies.length > 0 ? (
                  <div className="fallacyList">
                    {fallacies.map((f) => (
                      <FallacyCard
                        key={f.id}
                        fallacy={f}
                        active={hoveredFallacyId === f.id}
                        onHover={setHoveredFallacyId}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="resultView__noFallacy">No fallacies detected.</div>
                )}
              </div>
            )}
          </Panel>
        </div>
      )}
    </section>
  );
}
