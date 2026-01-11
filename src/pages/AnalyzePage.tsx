import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Button from "../components/Button";
import AiLoader from "../components/AiLoader";
import TextArea from "../components/TextArea";
import Panel from "../components/Panel";
import HighlightedText from "../components/HighlightedText";
import FallacyCard from "../components/FallacyCard";
import {
  getMockRewriteFromAnalysis,
  getRandomMockAnalysis,
} from "../mock/mockAnalysis";
import type { AnalyzeState, JobType } from "../types/analyse";
import usePersistedState from "../hooks/userPersistedState";
import { exportAnalysisToPdf } from "../utils/exportPdf";
import {
  CopyIcon,
  DownloadIcon,
  PenIcon,
  PlusIcon,
  RefreshIcon,
  SparklesIcon,
} from "../components/icon";

const STORAGE_KEY = "fades.analyze.state.v5";

const initialState: AnalyzeState = {
  status: "idle",
  layout: "single",
  job: null,
  draftText: "",
  analyzedText: "",
  rewrittenText: null,
  result: null,
  lastUpdatedAt: null,
};

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function simulateAnalyze(): Promise<{
  analyzedText: string;
  result: AnalyzeState["result"];
}> {
  await sleep(900 + Math.floor(Math.random() * 600));
  const { analyzedText, result } = getRandomMockAnalysis();
  return { analyzedText, result };
}

async function simulateRewrite(originalInput: string): Promise<string> {
  await sleep(700 + Math.floor(Math.random() * 500));
  return getMockRewriteFromAnalysis(originalInput);
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // fallback
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}

export default function AnalyzePage() {
  const [state, setState] = usePersistedState<AnalyzeState>(
    STORAGE_KEY,
    initialState
  );
  const inFlightRef = useRef(false);

  const [hoveredFallacyId, setHoveredFallacyId] = useState<string | null>(null);
  const [copyHint, setCopyHint] = useState<string | null>(null);

  const {
    status,
    layout,
    draftText,
    analyzedText,
    rewrittenText,
    result,
    job,
  } = state;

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
    setCopyHint(null);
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
      setCopyHint(null);

      setState((s) => ({
        ...s,
        status: "loading",
        job: jobType,
        layout: keepSplitLayout ? "split" : "single",
        lastUpdatedAt: Date.now(),
      }));

      try {
        if (jobType === "rewrite") {
          // IMPORTANT: rewrite should NOT change input or analysis
          const baseInput = state.analyzedText || state.draftText || "";
          const rewritten = await simulateRewrite(baseInput);

          setState((s) => ({
            ...s,
            status: "done",
            job: null,
            layout: "split",
            rewrittenText: rewritten, // only add rewritten text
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
          rewrittenText: null, // reset rewrite when re-analyzing
          lastUpdatedAt: Date.now(),
        }));
      } finally {
        inFlightRef.current = false;
      }
    },
    [setState, state.analyzedText, state.draftText]
  );

  const runFirstAnalyze = useCallback(
    () => startJob("analyze", false),
    [startJob]
  );
  const retryAnalyze = useCallback(() => startJob("analyze", true), [startJob]);
  const rewrite = useCallback(() => startJob("rewrite", true), [startJob]);

  // Resume after refresh if mid-job
  useEffect(() => {
    if (status !== "loading") return;
    if (inFlightRef.current) return;
    startJob(job ?? "analyze", true);
  }, [status, job, startJob]);

  const layoutClass = useMemo(() => {
    if (showSplit) return "analyze analyze--split";
    return "analyze";
  }, [showSplit]);

  const hasFallacy = Boolean(result?.has_fallacy);
  const fallacies = result?.fallacies ?? [];
  const leftText = analyzedText || draftText;

  const onCopyRewritten = useCallback(async () => {
    if (!rewrittenText) return;
    const ok = await copyToClipboard(rewrittenText);
    setCopyHint(ok ? "Copied rewritten text." : "Copy failed.");
    window.setTimeout(() => setCopyHint(null), 1200);
  }, [rewrittenText]);

  const onCopyJson = useCallback(async () => {
    if (!result) return;
    const payload = {
      input: leftText,
      rewritten: rewrittenText,
      result,
    };
    const ok = await copyToClipboard(JSON.stringify(payload, null, 2));
    setCopyHint(ok ? "Copied JSON." : "Copy failed.");
    window.setTimeout(() => setCopyHint(null), 1200);
  }, [result, leftText, rewrittenText]);

  const onDownloadPdf = useCallback(() => {
    if (!result) return;
    exportAnalysisToPdf({
      inputText: leftText,
      rewrittenText,
      result,
    });
  }, [result, leftText, rewrittenText]);

  return (
    <section className={layoutClass}>
      {showSingle && (
        <div className="analyze__single">
          <h1 className="title">Detect Fallacies</h1>

          <Panel
            isThinking={isBusy}
            actions={
              !isBusy ? (
                <Button
                  variant="primary"
                  onClick={runFirstAnalyze}
                  disabled={!draftText.trim()}
                  leftIcon={<SparklesIcon />}
                >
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
          <Panel isThinking={isBusy}>
            <HighlightedText
              text={leftText}
              fallacies={fallacies}
              activeFallacyId={hoveredFallacyId}
              onHoverFallacy={setHoveredFallacyId}
            />
          </Panel>

          <Panel
            actions={
              result && !isBusy ? (
                <>
                  <div>
                  {hasFallacy ? (
                    <Button
                      variant="primary"
                      onClick={rewrite}
                      disabled={isBusy}
                      leftIcon={<PenIcon />}
                    >
                      Rewrite
                    </Button>
                  ) : null}

                  <Button
                    variant="secondary"
                    onClick={onDownloadPdf}
                    leftIcon={<DownloadIcon />}
                  >
                    PDF
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={retryAnalyze}
                    disabled={isBusy}
                    leftIcon={<RefreshIcon />}
                  >
                    Retry
                  </Button>
                  </div>
                  <div>
                    <Button
                      variant="secondary"
                      onClick={resetToNewAnalyze}
                      disabled={isBusy}
                      leftIcon={<PlusIcon />}
                    >
                      New analysis
                    </Button>
                  </div>
                </>
              ) : null
            }
          >
            {isBusy ? (
              <div className="panel__busy">
                <AiLoader label={busyLabel} />
              </div>
            ) : (
              <div className="resultView">
                {rewrittenText ? (
                  <div className="rewriteBox">
                    <div className="rewriteBox__top">
                      <div>
                        <div className="rewriteBox__title">
                          Rewritten version
                        </div>
                      </div>

                      <div className="rewriteBox__actions">
                        <button
                          className="linkButton"
                          onClick={onCopyRewritten}
                          type="button"
                        >
                          <span className="linkButton__icon">
                            <CopyIcon size={16} />
                          </span>
                        </button>
                      </div>
                    </div>

                    <pre className="rewriteBox__text">{rewrittenText}</pre>

                    {copyHint ? (
                      <div className="rewriteBox__toast">{copyHint}</div>
                    ) : null}
                  </div>
                ) : null}

                <div className="resultView__overall">
                  {result?.overall_explanation ?? "No result."}
                </div>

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
                  <div className="resultView__noFallacy">
                    No fallacies detected.
                  </div>
                )}
              </div>
            )}
          </Panel>
        </div>
      )}
    </section>
  );
}
