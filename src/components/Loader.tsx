interface LoaderProps {
  label?: string;
}

export default function Loader({ label = "Loading…" }: LoaderProps) {
  return (
    <div className="loaderRow" aria-live="polite" aria-busy="true">
      <span className="loader" />
      <span className="muted">{label}</span>
    </div>
  );
}
