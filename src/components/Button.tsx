import type { ReactNode } from "react";

type ButtonVariant = "primary" | "secondary";

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
  variant?: ButtonVariant;
  leftIcon?: ReactNode;
}

export default function Button({
  children,
  onClick,
  disabled,
  type = "button",
  className = "",
  variant = "secondary",
  leftIcon,
}: ButtonProps) {
  const variantClass =
    variant === "primary" ? "button--primary" : "button--secondary";

  return (
    <button
      type={type}
      className={`button ${variantClass} ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="button__content">
        {leftIcon ? <span className="button__icon">{leftIcon}</span> : null}
        <span className="button__label">{children}</span>
      </span>
    </button>
  );
}
