import type { CSSProperties } from "react";

interface ConfidenceRingProps {
  value: number; // 0..1
  size?: number;
}

export default function ConfidenceRing({ value, size = 38 }: ConfidenceRingProps) {
  const v = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  const pct = Math.round(v * 100);

  const style = {
    ["--p" as any]: v,
    width: size,
    height: size,
  } as CSSProperties;

  return (
    <div className="confidenceRing" style={style} title={`Confidence: ${pct}%`}>
      <span className="confidenceRing__text">{pct}</span>
    </div>
  );
}
