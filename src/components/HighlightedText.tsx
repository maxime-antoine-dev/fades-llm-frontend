import type { Fallacy } from "../types/analyse";

type SpanWithId = {
  fallacyId: string;
  start: number;
  end: number;
  quote: string;
};

interface HighlightedTextProps {
  text: string;
  fallacies: Fallacy[];
  activeFallacyId: string | null;
  onHoverFallacy: (id: string | null) => void;
}

export default function HighlightedText({
  text,
  fallacies,
  activeFallacyId,
  onHoverFallacy,
}: HighlightedTextProps) {
  const spans: SpanWithId[] = fallacies
    .flatMap((f) =>
      f.spans.map((s) => ({
        fallacyId: f.id,
        start: s.start_char,
        end: s.end_char,
        quote: s.quote,
      }))
    )
    .filter((s) => s.start >= 0 && s.end > s.start && s.end <= text.length)
    .sort((a, b) => a.start - b.start);

  // Build non-overlapping segments (simple & robust)
  const parts: Array<
    | { kind: "text"; value: string }
    | { kind: "hl"; value: string; fallacyId: string }
  > = [];

  let i = 0;
  for (const s of spans) {
    if (s.start < i) continue; // skip overlaps
    if (s.start > i) parts.push({ kind: "text", value: text.slice(i, s.start) });
    parts.push({ kind: "hl", value: text.slice(s.start, s.end), fallacyId: s.fallacyId });
    i = s.end;
  }
  if (i < text.length) parts.push({ kind: "text", value: text.slice(i) });

  return (
    <div className="highlightedText">
      {parts.map((p, idx) => {
        if (p.kind === "text") return <span key={idx}>{p.value}</span>;

        const isActive = activeFallacyId === p.fallacyId;
        return (
          <span
            key={idx}
            className={`hl ${isActive ? "hl--active" : ""}`.trim()}
            onMouseEnter={() => onHoverFallacy(p.fallacyId)}
            onMouseLeave={() => onHoverFallacy(null)}
          >
            {p.value}
          </span>
        );
      })}
    </div>
  );
}
