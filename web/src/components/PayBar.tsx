import { useEffect, useState } from "react";
import { Price } from "./Price";

interface PayBarProps {
  total: number;
  formId: string; // the form the Pay button submits
  watchId: string; // the real Pay button: the bar shows only while that is off screen
}

/** Phones only (CSS hides it from 900px up): the total and Pay, while the real Pay button is out of sight. */
export function PayBar({ total, formId, watchId }: PayBarProps) {
  const [watchedVisible, setWatchedVisible] = useState(true);
  const [keyboard, setKeyboard] = useState(false);

  useEffect(() => {
    const el = document.getElementById(watchId);
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => setWatchedVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [watchId]);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    // Focus is no use here: on Android a field keeps focus after the keyboard is dismissed.
    const check = () => setKeyboard(vv.height < window.innerHeight - 120);
    check();
    vv.addEventListener("resize", check);
    return () => vv.removeEventListener("resize", check);
  }, []);

  const on = !watchedVisible && !keyboard;
  return (
    <div className={"paybar" + (on ? " is-on" : "")}>
      <div>
        <small>Total</small>
        <b><Price amount={total} /></b>
      </div>
      <button type="submit" form={formId} className="btn btn--primary">Pay</button>
    </div>
  );
}
