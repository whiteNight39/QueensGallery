import { forwardRef } from "react";
import { Logomark } from "./Brand";

interface CardNoteProps {
  message: string;
  foot: string;
  className?: string; // on the .note
  msgClassName?: string; // on the .note__msg (e.g. "write")
  mark?: boolean; // show the logomark in the foot; default true
  style?: React.CSSProperties;
  "aria-hidden"?: boolean;
  children?: React.ReactNode; // decoration laid on the card (it turns with it)
}

/** The paper gift card: script message, small foot line, logomark. */
export const CardNote = forwardRef<HTMLDivElement, CardNoteProps>(function CardNote(
  { message, foot, className, msgClassName, mark = true, style, "aria-hidden": ariaHidden, children },
  ref,
) {
  const cls = ["note", message.length > 120 ? "note--long" : "", className].filter(Boolean).join(" ");
  return (
    <div ref={ref} className={cls} style={style} aria-hidden={ariaHidden}>
      <p className={["note__msg", msgClassName].filter(Boolean).join(" ")}>
        {message}
      </p>
      <div className="note__foot">
        <span>{foot}</span>
        {mark && <Logomark />}
      </div>
      {children}
    </div>
  );
});
