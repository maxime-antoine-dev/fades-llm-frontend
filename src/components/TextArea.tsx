interface TextAreaProps {
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  rows?: number;
  className?: string;
}

export default function TextArea({
  value,
  onChange,
  placeholder,
  disabled,
  rows = 10,
  className = "",
}: TextAreaProps) {
  return (
    <textarea
      className={`textarea ${className}`.trim()}
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      rows={rows}
      onChange={(e) => onChange?.(e.target.value)}
    />
  );
}
