import { useEffect, useState, type CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { feeRange, naira } from "../format";
import { cheapestFlatFee } from "../data";
import { useCartDetails, useStore } from "../store";
import { Logomark } from "./Brand";
import { Frame } from "./Frame";

export function QtyStepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="qty" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label="Decrease">&minus;</button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} aria-label="Increase">+</button>
    </div>
  );
}

export function CartDrawer() {
  const { cartOpen, setCartOpen, setQty, delivery } = useStore();
  const { lines, subtotal } = useCartDetails();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Any page change (back button included) closes the drawer.
  useEffect(() => {
    setCartOpen(false);
  }, [pathname, setCartOpen]);

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cartOpen, setCartOpen]);

  // The lines rise in for 700ms each time the drawer opens, but not when a quantity changes.
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (!cartOpen) return;
    setFresh(true);
    const t = setTimeout(() => setFresh(false), 700);
    return () => { clearTimeout(t); setFresh(false); };
  }, [cartOpen]);

  return (
    <>
      <div className={"scrim" + (cartOpen ? " is-on" : "")} onClick={() => setCartOpen(false)} />
      <aside className={"drawer" + (cartOpen ? " is-on" : "") + (fresh ? " is-fresh" : "")} aria-hidden={!cartOpen} aria-label="Cart">
        <div className="drawer__head pat">
          <h3>Your cart</h3>
          <button className="x" onClick={() => setCartOpen(false)} aria-label="Close cart">&times;</button>
        </div>
        {lines.length === 0 ? (
          <div className="drawer__empty">
            <Logomark />
            <p>Your cart is empty.</p>
            <button className="btn btn--ghost" onClick={() => setCartOpen(false)}>Keep browsing</button>
          </div>
        ) : (
          <>
            <ul className="drawer__lines">
              {lines.map((l, i) => (
                <li key={l.productId + l.optionId} className="line" style={{ "--i": i } as CSSProperties}>
                  <Frame product={l.product} option={l.option} shape="thumb" alt="" />
                  <div>
                    <p className="line__name">{l.product.name}</p>
                    {l.product.options.length > 1 && <p className="muted small">{l.option.label}</p>}
                    <div className="line__row">
                      <QtyStepper value={l.qty} label={`Quantity of ${l.product.name}`} onChange={(n) => setQty(l.productId, l.optionId, n)} />
                      <b className="num">{naira(l.lineTotal)}</b>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="drawer__foot">
              <div className="row"><span>Subtotal</span><b className="num">{naira(subtotal)}</b></div>
              <p className="muted small">
                Delivery is added at checkout: {feeRange(delivery.bands.map((b) => b.fee))} by distance in Ile-Ife
                {cheapestFlatFee(delivery) !== undefined ? `, from ${naira(cheapestFlatFee(delivery)!)} to other cities and states` : ""}.
              </p>
              <button
                className="btn btn--primary btn--block"
                onClick={() => { setCartOpen(false); navigate("/checkout"); }}
              >
                Checkout
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
