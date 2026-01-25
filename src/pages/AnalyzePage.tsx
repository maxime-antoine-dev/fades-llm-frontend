import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Button from "../components/Button";
import AiLoader from "../components/AiLoader";
import TextArea from "../components/TextArea";
import Panel from "../components/Panel";
import HighlightedText from "../components/HighlightedText";
import FallacyCard from "../components/FallacyCard";
import type {
  AnalyzeState,
  ApiError,
  JobType,
  FallacySpan,
  AnalysisResult,
} from "../types/analyse";
import usePersistedState from "../hooks/userPersistedState";
import { exportAnalysisToPdf } from "../utils/exportPdf";
import {
  DownloadIcon,
  PlusIcon,
  RefreshIcon,
  SparklesIcon,
} from "../components/icon";

const STORAGE_KEY = "fades.analyze.state.v6";

function normalizeApiBase(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return s;
  // remove trailing slashes
  const noTrail = s.replace(/\/+$/, "");
  // remove legacy endpoint if present
  return noTrail.replace(/\/(analyze|rewrite)$/i, "");
}

const API_BASE = normalizeApiBase(
  (import.meta as any)?.env?.VITE_FADES_API_URL?.toString?.() ??
    "https://maxime-antoine-dev-fades-api.hf.space"
);

const ANALYZE_URL = `${API_BASE}/analyze`;
const REWRITE_URL = `${API_BASE}/rewrite`;

// Default request params (match your example)
const DEFAULT_LIGHT = true;
const DEFAULT_MAX_NEW_TOKENS = 250;

const initialState: AnalyzeState = {
  status: "idle",
  layout: "single",
  job: null,
  draftText: "",
  analyzedText: "",
  rewrittenText: null,
  result: null,
  error: null,
  lastRequestMs: null,
  lastServerTotalS: null,
  lastUpdatedAt: null,
};

type ApiFallacy = {
  type: string;
  confidence: number;
  technical_confidence: number;
  evidence_quotes: string[];
  rationale: string;
};

type ApiAnalyzeResult = {
  has_fallacy: boolean;
  fallacies: ApiFallacy[];
  overall_explanation: string;
};

type ApiRewriteResult = {
  rewritten_text: string;
  old_quote: string;
  replacement_quote: string;
  why_this_fix?: string;
  occurrence?: number;
  span?: {
    old_start_char: number;
    old_end_char: number;
    new_start_char: number;
    new_end_char: number;
  };
};

type ApiResponse =
  | {
      ok: true;
      result: ApiAnalyzeResult;
      meta?: { timings_s?: { total?: number } };
    }
  | {
      ok: false;
      error?: string;
      detail?: any;
      raw?: string;
      meta?: any;
    };

type ApiRewriteResponse =
  | {
      ok: true;
      result: ApiRewriteResult;
      meta?: { timings_s?: { total?: number } };
    }
  | {
      ok: false;
      error?: string;
      detail?: any;
      raw?: string;
      meta?: any;
    };

function safeError(message: string, extra?: Partial<ApiError>): ApiError {
  return { message, ...extra };
}

function makeId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return Math.random().toString(16).slice(2) + Date.now().toString(16);
  }
}

function findAllSpans(text: string, quote: string): FallacySpan[] {
  const spans: FallacySpan[] = [];
  if (!quote) return spans;

  let from = 0;
  while (from < text.length) {
    const idx = text.indexOf(quote, from);
    if (idx === -1) break;
    spans.push({ quote, start_char: idx, end_char: idx + quote.length });
    from = idx + Math.max(1, quote.length);
  }
  return spans;
}

function enrichResult(inputText: string, api: ApiAnalyzeResult): AnalysisResult {
  const fallacies = (api.fallacies ?? []).map((f) => {
    const allSpans = (f.evidence_quotes ?? []).flatMap((q) =>
      findAllSpans(inputText, q)
    );

    return {
      id: makeId(),
      type: f.type,
      confidence: f.confidence,
      evidence_quotes: f.evidence_quotes ?? [],
      spans: allSpans,
      rationale: f.rationale,
    };
  });

  return {
    has_fallacy: Boolean(api.has_fallacy),
    fallacies,
    overall_explanation: api.overall_explanation ?? "",
  };
}

async function postAnalyze(
  text: string
): Promise<{ api: ApiResponse; ms: number }> {
  const t0 = performance.now();
  const res = await fetch(ANALYZE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      light: DEFAULT_LIGHT,
      max_new_tokens: DEFAULT_MAX_NEW_TOKENS,
    }),
  });
  const ms = performance.now() - t0;

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    // ignore, handled below
  }

  if (!res.ok) {
    const msg =
      (json && (json.error || json.message)) ||
      `HTTP ${res.status} ${res.statusText || ""}`.trim();
    return {
      api: { ok: false, error: msg, detail: json, meta: { status: res.status } },
      ms,
    };
  }

  return {
    api: (json as ApiResponse) ?? { ok: false, error: "invalid_json" },
    ms,
  };
}

function occurrenceFromStart(text: string, quote: string, startChar: number): number {
  if (!quote) return 0;
  if (startChar < 0) return 0;
  let occ = 0;
  let from = 0;
  while (from < text.length) {
    const idx = text.indexOf(quote, from);
    if (idx === -1) break;
    if (idx === startChar) return occ;
    occ += 1;
    from = idx + Math.max(1, quote.length);
  }
  return 0;
}

async function postRewrite(args: {
  text: string;
  quote: string;
  fallacy_type: string;
  rationale: string;
  occurrence?: number;
}): Promise<{ api: ApiRewriteResponse; ms: number }> {
  const t0 = performance.now();
  const res = await fetch(REWRITE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: args.text,
      quote: args.quote,
      fallacy_type: args.fallacy_type,
      rationale: args.rationale,
      occurrence: typeof args.occurrence === "number" ? args.occurrence : 0,
      light: DEFAULT_LIGHT,
      // rewrite usually needs a bit more budget; keep it aligned with your UI defaults
      max_new_tokens: Math.max(DEFAULT_MAX_NEW_TOKENS, 120),
    }),
  });
  const ms = performance.now() - t0;

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    // ignore, handled below
  }

  if (!res.ok) {
    const msg =
      (json && (json.error || json.message)) ||
      `HTTP ${res.status} ${res.statusText || ""}`.trim();
    return {
      api: { ok: false, error: msg, detail: json, meta: { status: res.status } },
      ms,
    };
  }

  return {
    api: (json as ApiRewriteResponse) ?? { ok: false, error: "invalid_json" },
    ms,
  };
}

export default function AnalyzePage() {
  const [state, setState] = usePersistedState<AnalyzeState>(
    STORAGE_KEY,
    initialState
  );
  const inFlightRef = useRef(false);

  const [hoveredFallacyId, setHoveredFallacyId] = useState<string | null>(null);

  const {
    status,
    layout,
    draftText,
    analyzedText,
    result,
    job,
    error,
    lastRequestMs,
    lastServerTotalS,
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
    setState({
      ...initialState,
      lastUpdatedAt: Date.now(),
    });
  }, [setState]);

  const startAnalyze = useCallback(
    async (keepSplitLayout: boolean) => {
      if (inFlightRef.current) return;

      const inputText = (state.analyzedText || state.draftText || "").trim();
      if (!inputText) return;

      inFlightRef.current = true;
      setHoveredFallacyId(null);

      setState((s) => ({
        ...s,
        status: "loading",
        job: "analyze" as JobType,
        layout: keepSplitLayout ? "split" : "single",
        error: null,
        lastRequestMs: null,
        lastServerTotalS: null,
        analyzedText: inputText,
        rewrittenText: null,
        lastUpdatedAt: Date.now(),
      }));

      try {
        const { api, ms } = await postAnalyze(inputText);

        if (!api || api.ok !== true) {
          const msg =
            (api as any)?.error ||
            "Request failed (no error message returned by the API).";
          const statusCode = (api as any)?.meta?.status;

          setState((s) => ({
            ...s,
            status: "idle",
            job: null,
            layout: "split",
            result: null,
            rewrittenText: null,
            error: safeError(msg, { code: (api as any)?.error, status: statusCode }),
            lastRequestMs: Math.round(ms),
            lastServerTotalS: null,
            lastUpdatedAt: Date.now(),
          }));
          return;
        }

        const enriched = enrichResult(inputText, api.result);

        setState((s) => ({
          ...s,
          status: "done",
          job: null,
          layout: "split",
          result: enriched,
          rewrittenText: null,
          error: null,
          lastRequestMs: Math.round(ms),
          lastServerTotalS:
            typeof api.meta?.timings_s?.total === "number"
              ? api.meta!.timings_s!.total!
              : null,
          lastUpdatedAt: Date.now(),
        }));
      } catch (e: any) {
        const msg =
          typeof e?.message === "string"
            ? e.message
            : "Network error while calling /analyze.";
        setState((s) => ({
          ...s,
          status: "idle",
          job: null,
          layout: "split",
          result: null,
          rewrittenText: null,
          error: safeError(msg),
          lastRequestMs: null,
          lastServerTotalS: null,
          lastUpdatedAt: Date.now(),
        }));
      } finally {
        inFlightRef.current = false;
      }
    },
    [setState, state.analyzedText, state.draftText]
  );

  const runFirstAnalyze = useCallback(() => startAnalyze(false), [startAnalyze]);
  const retryAnalyze = useCallback(() => startAnalyze(true), [startAnalyze]);

  const copyRewrittenText = useCallback(async () => {
    if (!state.rewrittenText) return;
    try {
      await navigator.clipboard.writeText(state.rewrittenText);
    } catch {
      // ignore (permissions / non-HTTPS)
    }
  }, [state.rewrittenText]);

  const clearRewrite = useCallback(() => {
    setState((s) => ({ ...s, rewrittenText: null, lastUpdatedAt: Date.now() }));
  }, [setState]);

  const useRewriteAsInput = useCallback(() => {
    const next = (state.rewrittenText || "").trim();
    if (!next) return;
    setHoveredFallacyId(null);
    setState((s) => ({
      ...s,
      status: "idle",
      job: null,
      layout: "single",
      draftText: next,
      analyzedText: "",
      rewrittenText: null,
      result: null,
      error: null,
      lastRequestMs: null,
      lastServerTotalS: null,
      lastUpdatedAt: Date.now(),
    }));
  }, [setState, state.rewrittenText]);

  const startRewrite = useCallback(
    async (fallacyId: string) => {
      if (inFlightRef.current) return;
      if (!state.analyzedText?.trim()) return;
      if (!state.result) return;

      const fallacy = state.result.fallacies.find((f) => f.id === fallacyId);
      if (!fallacy) return;

      // Prefer the first evidence quote; fall back to the first span quote.
      const quote = (fallacy.evidence_quotes?.[0] || fallacy.spans?.[0]?.quote || "").trim();
      if (!quote) return;

      // If we have a span for this quote, compute the exact occurrence so /rewrite targets the right one.
      const matchingSpan = fallacy.spans.find((sp) => sp.quote === quote) || fallacy.spans[0];
      const occurrence = matchingSpan
        ? occurrenceFromStart(state.analyzedText, quote, matchingSpan.start_char)
        : 0;

      inFlightRef.current = true;
      setState((s) => ({
        ...s,
        status: "loading",
        job: "rewrite" as JobType,
        layout: "split",
        error: null,
        lastRequestMs: null,
        lastServerTotalS: null,
        lastUpdatedAt: Date.now(),
      }));

      try {
        const { api, ms } = await postRewrite({
          text: state.analyzedText,
          quote,
          fallacy_type: fallacy.type,
          rationale: fallacy.rationale,
          occurrence,
        });

        if (!api || api.ok !== true) {
          const msg =
            (api as any)?.error ||
            "Rewrite failed (no error message returned by the API).";
          const statusCode = (api as any)?.meta?.status;

          setState((s) => ({
            ...s,
            status: "done",
            job: null,
            layout: "split",
            error: safeError(msg, { code: (api as any)?.error, status: statusCode }),
            lastRequestMs: Math.round(ms),
            lastServerTotalS: null,
            lastUpdatedAt: Date.now(),
          }));
          return;
        }

        setState((s) => ({
          ...s,
          status: "done",
          job: null,
          layout: "split",
          rewrittenText: api.result?.rewritten_text ?? null,
          error: null,
          lastRequestMs: Math.round(ms),
          lastServerTotalS:
            typeof api.meta?.timings_s?.total === "number" ? api.meta.timings_s.total : null,
          lastUpdatedAt: Date.now(),
        }));
      } catch (e: any) {
        const msg =
          typeof e?.message === "string"
            ? e.message
            : "Network error while calling /rewrite.";
        setState((s) => ({
          ...s,
          status: "done",
          job: null,
          layout: "split",
          error: safeError(msg),
          lastRequestMs: null,
          lastServerTotalS: null,
          lastUpdatedAt: Date.now(),
        }));
      } finally {
        inFlightRef.current = false;
      }
    },
    [setState, state.analyzedText, state.result]
  );

  // If user refreshes mid-request, we can't resume a POST safely: reset gracefully
  useEffect(() => {
    if (status !== "loading") return;
    if (inFlightRef.current) return;

    setState((s) => ({
      ...s,
      status: "idle",
      job: null,
      layout: s.analyzedText ? "split" : "single",
      error: safeError("Request was interrupted (page reload)."),
      lastUpdatedAt: Date.now(),
    }));
  }, [status, setState]);

  const layoutClass = useMemo(() => {
    if (showSplit) return "analyze analyze--split";
    return "analyze";
  }, [showSplit]);

  const fallacies = result?.fallacies ?? [];
  const leftText = analyzedText || draftText;

  const onDownloadPdf = useCallback(() => {
    if (!result) return;
    exportAnalysisToPdf({
      inputText: leftText,
      rewrittenText: state.rewrittenText,
      result,
    });
  }, [result, leftText, state.rewrittenText]);

  const timingLine = useMemo(() => {
    const parts: string[] = [];
    if (typeof lastRequestMs === "number")
      parts.push(`Request: ${(lastRequestMs / 1000).toFixed(2)}s`);
    if (typeof lastServerTotalS === "number")
      parts.push(`Server: ${lastServerTotalS.toFixed(3)}s`);
    if (parts.length === 0) return null;
    return parts.join(" · ");
  }, [lastRequestMs, lastServerTotalS]);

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

            {error ? (
              <div className="resultView__error">
                <div className="resultView__errorTitle">Error</div>
                <div className="resultView__errorText">{error.message}</div>
              </div>
            ) : null}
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
              !isBusy ? (
                <>
                  <div>
                    <Button
                      variant="secondary"
                      onClick={onDownloadPdf}
                      leftIcon={<DownloadIcon />}
                      disabled={!result}
                    >
                      PDF
                    </Button>

                    <Button
                      variant="secondary"
                      onClick={retryAnalyze}
                      leftIcon={<RefreshIcon />}
                      disabled={!leftText.trim()}
                    >
                      Retry
                    </Button>
                  </div>

                  <div>
                    <Button
                      variant="secondary"
                      onClick={resetToNewAnalyze}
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
                {timingLine ? (
                  <div className="resultView__timing">{timingLine}</div>
                ) : null}

                {error ? (
                  <div className="resultView__error">
                    <div className="resultView__errorTitle">Error</div>
                    <div className="resultView__errorText">{error.message}</div>
                  </div>
                ) : null}

                {state.rewrittenText ? (
                  <div className="resultView__rewrite">
                    <div className="resultView__rewriteTitle">Rewrite suggestion</div>
                    <TextArea
                      value={state.rewrittenText}
                      onChange={() => {
                        // read-only
                      }}
                      disabled
                      rows={6}
                    />
                    <div className="resultView__rewriteActions">
                      <Button variant="secondary" onClick={copyRewrittenText}>
                        Copy
                      </Button>
                      <Button variant="secondary" onClick={useRewriteAsInput}>
                        Use as input
                      </Button>
                      <Button variant="secondary" onClick={clearRewrite}>
                        Clear
                      </Button>
                    </div>
                  </div>
                ) : null}

                <div className="resultView__overall">
                  {result?.overall_explanation ?? "No result."}
                </div>

                {fallacies.length > 0 ? (
                  <div className="fallacyList">
                    {fallacies.map((f) => (
                      <div key={f.id} className="fallacyList__item">
                        <FallacyCard
                          fallacy={f}
                          active={hoveredFallacyId === f.id}
                          onHover={setHoveredFallacyId}
                        />
                        <div className="fallacyList__itemActions">
                          <Button
                            variant="secondary"
                            onClick={() => startRewrite(f.id)}
                            disabled={!analyzedText.trim()}
                          >
                            Rewrite
                          </Button>
                        </div>
                      </div>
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
