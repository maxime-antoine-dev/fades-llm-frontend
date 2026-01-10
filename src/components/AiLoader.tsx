interface AiLoaderProps {
  label?: string;
}

export default function AiLoader({ label = "Thinking…" }: AiLoaderProps) {
  return (
    <div className="aiLoader" aria-live="polite" aria-busy="true">
      <span className="aiLoader__orb" />
      <span className="aiLoader__bars" aria-hidden="true">
        <span className="aiLoader__bar" />
        <span className="aiLoader__bar" />
        <span className="aiLoader__bar" />
        <span className="aiLoader__bar" />
      </span>
      <span className="aiLoader__label">{label}</span>
    </div>
  );
}
