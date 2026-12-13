import { ReactionIcon } from './ReactionIcon';
import { ReactionCode, REACTIONS } from '../../serviceReactions';

interface ReactionSelectorProps {
  availableCodes?: ReactionCode[];
  selectedCode?: string | null;
  selectedCodes?: ReactionCode[];
  multiSelect?: boolean;
  onSelect: (code: ReactionCode) => void;
  disabled?: boolean;
}

export function ReactionSelector({
  availableCodes,
  selectedCode,
  selectedCodes,
  multiSelect = false,
  onSelect,
  disabled = false,
}: ReactionSelectorProps) {
  // If no reaction codes are available for this service, do NOT show reaction selector
  if (!availableCodes || availableCodes.length === 0) {
    return null;
  }

  const codesToShow = availableCodes;
  const activeCodes: ReactionCode[] = multiSelect
    ? (selectedCodes ?? (selectedCode ? [selectedCode as ReactionCode] : []))
    : (selectedCode ? [selectedCode as ReactionCode] : []);
  return (
    <div className="smm-reactions-section">
      <label className="smm-form-label">
        {multiSelect
          ? 'Chọn loại cảm xúc (có thể chọn nhiều loại cùng lúc):'
          : 'Chọn loại cảm xúc:'}
      </label>
      <div
        className="smm-reaction-row"
        role={multiSelect ? 'group' : 'radiogroup'}
        aria-label="Chọn loại cảm xúc"
      >
        {codesToShow.map((code) => {
          const isSelected = activeCodes.includes(code);
          const reaction = REACTIONS.find((item) => item.code === code);
          return (
            <button
              type="button"
              key={code}
              disabled={disabled}
              className={`smm-reaction-item ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelect(code)}
              aria-checked={isSelected}
              aria-label={reaction?.label}
              title={reaction?.label}
              role={multiSelect ? 'checkbox' : 'radio'}
            >
              <div className="smm-reaction-icon-wrap">
                {code === 'telegram-positive' || code === 'telegram-negative'
                  ? <span className="smm-reaction-emoji">{reaction?.emoji}</span>
                  : <ReactionIcon code={code} />}
              </div>
              <div className={`smm-reaction-checkbox ${isSelected ? 'checked' : ''}`}>
                {isSelected && (
                  <svg viewBox="0 0 16 16" width="12" height="12" fill="none">
                    <path
                      d="M3.5 8.5L6.5 11.5L12.5 4.5"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
