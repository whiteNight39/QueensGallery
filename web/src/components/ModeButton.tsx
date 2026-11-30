import { setMode, useMode } from "../mode";

/** The lamp button: switches between the night and the day look. */
export function ModeButton({ className }: { className?: string }) {
  const mode = useMode();
  const label = mode === "night" ? "Switch to the day look" : "Switch to the night look";
  return (
    <button
      type="button"
      className={["mode", className].filter(Boolean).join(" ")}
      aria-label={label}
      title={label}
      onClick={(e) => setMode(mode === "night" ? "day" : "night", e.currentTarget)}
    >
      <svg className="moon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.500 10.500Z" />
      </svg>
      <svg className="sun" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400" />
      </svg>
    </button>
  );
}
