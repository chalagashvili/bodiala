export function BodialaLogo({
  variant = "dark",
  compact,
  className = "",
}: {
  variant?: "dark" | "light";
  compact?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`brand ${className}`}
      style={{ color: variant === "light" ? "white" : "var(--color-ink)" }}
      aria-label="Bodiala Travel"
    >
      <svg width="35" height="42" viewBox="0 0 38 44" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M2 43V16C2 7 9 1 18 1c7 0 12 4 14 9l5 2-6 5-5 1C24 14 22 9 17 9c-5 0-8 4-8 9v17h6c6 0 10-3 10-8 0-3-2-5-5-5-3 0-6 3-7 7-2-9 3-15 10-15 7 0 11 6 11 13 0 9-7 16-18 16H2Zm19-35a1.9 1.9 0 1 0 3.8 0A1.9 1.9 0 1 0 21 8Z"
        />
      </svg>
      {!compact && (
        <span>
          BODIALA<small>TRAVEL</small>
        </span>
      )}
    </span>
  );
}
