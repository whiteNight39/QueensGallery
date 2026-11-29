interface SkelProps {
  w?: string | number;
  h?: string | number;
  r?: string | number;
  className?: string;
  style?: React.CSSProperties;
}

/** A skeleton block: a grey shape where text or a number will be. */
export function Skel({ w, h, r, className, style }: SkelProps) {
  return (
    <span
      className={["skel", className].filter(Boolean).join(" ")}
      aria-hidden="true"
      style={{ width: w, height: h ?? "1em", borderRadius: r, ...style }}
    />
  );
}
