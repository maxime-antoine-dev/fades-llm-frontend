import type { ReactNode } from "react";

interface PanelProps {
  title?: string;
  headerRight?: ReactNode;
  isThinking?: boolean;
  className?: string;
  children: ReactNode;
  actions?: ReactNode;
}

export default function Panel({
  title,
  headerRight,
  isThinking = false,
  className = "",
  children,
  actions,
}: PanelProps) {
  return (
    <div className={`panel ${isThinking ? "panel--thinking" : ""} ${className}`.trim()}>
      {title ? (
        <div className="panel__header">
          <h2 className="panel__title">{title}</h2>
          {headerRight}
        </div>
      ) : null}

      {children}

      {actions ? <div className="panel__actions">{actions}</div> : null}
    </div>
  );
}
