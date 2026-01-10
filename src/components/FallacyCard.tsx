import type { Fallacy } from "../types/analyse";
import ConfidenceRing from "./ConfidenceRing";

interface FallacyCardProps {
  fallacy: Fallacy;
  active: boolean;
  onHover: (id: string | null) => void;
}

export default function FallacyCard({ fallacy, active, onHover }: FallacyCardProps) {
  return (
    <div
      className={`fallacyCard ${active ? "fallacyCard--active" : ""}`.trim()}
      onMouseEnter={() => onHover(fallacy.id)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="fallacyCard__top">
        <div>
          <div className="fallacyCard__title">{fallacy.type}</div>
          <div className="fallacyCard__subtitle">Rationale</div>
        </div>
        <ConfidenceRing value={fallacy.confidence} />
      </div>

      <div className="fallacyCard__body">{fallacy.rationale}</div>
    </div>
  );
}
