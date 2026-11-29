import wordmarkSvg from "../assets/brand/wordmark.svg?raw";
import stackedSvg from "../assets/brand/wordmark-stacked.svg?raw";
import logomarkSvg from "../assets/brand/logomark.svg?raw";

interface BrandProps {
  className?: string;
  title?: string;
}

function Svg({ svg, className, title }: BrandProps & { svg: string }) {
  const a11y = title ? { role: "img", "aria-label": title } : { "aria-hidden": true as const };
  return (
    <span
      className={["brand-svg", className].filter(Boolean).join(" ")}
      {...a11y}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export const Wordmark = (p: BrandProps) => <Svg svg={wordmarkSvg} {...p} />;
export const WordmarkStacked = (p: BrandProps) => <Svg svg={stackedSvg} {...p} />;
export const Logomark = (p: BrandProps) => <Svg svg={logomarkSvg} {...p} />;

interface IconProps {
  className?: string;
}
const icoClass = (c?: string) => ["ico", c].filter(Boolean).join(" ");

export function Tick({ className }: IconProps) {
  return (
    <svg className={icoClass(className)} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function BagIcon({ className }: IconProps) {
  return (
    <svg className={icoClass(className)} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 8h12l-1.1 11a2 2 0 0 1-2 1.8H9.1a2 2 0 0 1-2-1.8L6 8Z" />
      <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
    </svg>
  );
}

export function LockIcon({ className }: IconProps) {
  return (
    <svg className={icoClass(className)} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M7 10V7a5 5 0 0 1 10 0v3M5 10h14v10H5z" />
    </svg>
  );
}

export function WhatsAppIcon({ className }: IconProps) {
  return (
    <svg className={icoClass(className)} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round">
      <path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.6-1.2A9 9 0 1 0 12 3Z" />
      <path d="M9 8.5c0 3.5 3 6.5 6.5 6.5" strokeLinecap="round" />
    </svg>
  );
}
