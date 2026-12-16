interface BodialaLogoProps {
  variant?: "dark" | "light";
  compact?: boolean;
  className?: string;
}

/**
 * Scalable vector reproduction of Bodiala Travel's signature bird-shaped "B" mark
 * and editorial wordmark.
 */
export function BodialaLogo({
  variant = "dark",
  compact = false,
  className = "",
}: BodialaLogoProps) {
  const ink = variant === "dark" ? "#1A1816" : "#F6F2EB";
  const subInk = variant === "dark" ? "#6B6258" : "rgba(246, 242, 235, 0.72)";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="30"
        height="34"
        viewBox="0 0 64 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer stylized B / bird crest and beak */}
        <path
          d="M15 8H33C42.5 8 49.5 14 51.5 22.2L57 22.2C54.6 26.8 50.8 29.8 45.8 30.8C51.6 34.4 54.5 40.6 54.5 47.4C54.5 58.2 45.4 64 33.4 64H11V57H16V14.5L11.8 8H15ZM23.5 15.2V45.8C23.5 51.2 26.2 56 33.2 56C40.4 56 46 52.2 46 45.2C46 39.2 41.8 35.6 35.8 35.6C31.2 35.6 28.4 38.4 27.6 42.2C26.7 39.6 27.2 35.8 29.6 33.2C32.4 30.2 36.8 29.5 41.2 30.2C42.8 29.6 43.8 26.2 43.2 23.4C41.8 17.8 37.2 15.2 31 15.2H23.5Z"
          fill={ink}
        />
        {/* Bird eye */}
        <circle cx="35.5" cy="23" r="3.4" fill={ink} />
        {/* Inner wing curl */}
        <path
          d="M22.5 39.5C27.2 40.2 30.4 37.6 31.8 34.5C33.4 31 37.5 30.2 41.5 32.8C45.2 35.2 46.8 40.4 45.2 46C43.2 52.6 36.8 56 29.5 55.2L22.5 54V39.5Z"
          fill="none"
        />
      </svg>

      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            style={{ color: ink }}
            className="font-sans text-[15px] font-extrabold tracking-[0.14em] uppercase"
          >
            BODIALA
          </span>
          <span
            style={{ color: subInk }}
            className="mt-0.5 font-sans text-[9px] font-semibold tracking-[0.34em] uppercase"
          >
            TRAVEL
          </span>
        </span>
      )}
    </span>
  );
}
