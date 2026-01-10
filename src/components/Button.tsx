import type { ReactNode } from "react";

type ButtonVariant = "primary" | "secondary";

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
  variant?: ButtonVariant;
}

export default function Button({
  children,
  onClick,
  disabled,
  type = "button",
  className = "",
  variant = "secondary",
}: ButtonProps) {
  const variantClass = variant === "primary" ? "button--primary" : "button--secondary";

  return (
    <button
      type={type}
      className={`button ${variantClass} ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
