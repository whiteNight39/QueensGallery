import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useCartDetails, useStore } from "../store";
import { calm } from "../fx";
import { longDate, ordersClosed } from "../format";
import { SHOW_STAND_IN_CREDIT } from "../photos";
import { copy } from "../season";
import { BagIcon, LockIcon, Wordmark, WordmarkStacked } from "./Brand";
import { ContactLines } from "./Contact";
import { ModeButton } from "./ModeButton";

export function DemoBanner() {
  return (
    <div className="demo-banner">
      Demo preview: no real payments are taken. <Link to="/admin">See the shop owner's side</Link>
    </div>
  );
}

/** The current exhibition: season line and delivery line. Not sticky. */
export function SeasonBar() {
  const { delivery } = useStore();
  const closed = ordersClosed(delivery.deadline);
  let first: ReactNode = null;
  if (closed) first = <>Orders closed on <strong>{longDate(delivery.deadline!)}</strong></>;
  else if (copy.barPrefix !== null && delivery.deadline) first = <>{copy.barPrefix} <strong>{longDate(delivery.deadline)}</strong></>;
  return (
    <div className="season">
      <div className="wrap season__in">
        {first && <span>{first}</span>}
        <span>Delivery across Ile-Ife, or free pickup</span>
      </div>
    </div>
  );
}

function CartIcon({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M6 7h12l-1.2 11.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8L6 7Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 9V6a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
}

export function SiteHeader() {
  const { setCartOpen, products } = useStore();
  const { count } = useCartDetails();
  const { pathname } = useLocation();
  const route = pathname === "/checkout" ? "checkout" : pathname.startsWith("/order") ? "order" : "shop";
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const visible = products.filter((p) => p.visible);
  const hasCakes = visible.some((p) => p.category === "Cakes");
  const hasHampers = visible.some((p) => p.category !== "Cakes");

  return (
    <>
      <div ref={sentinel} aria-hidden="true" />
      <header className={"head " + (route === "checkout" ? "head--solid" : "head--over") + (stuck ? " is-stuck" : "")}>
        <div className="wrap head__in">
          <Link to="/" className="head__logo"><Wordmark title="Queens Gallery, home" /></Link>
          <nav className="head__nav">
            {route === "shop" && (
              <>
                {hasCakes && <button type="button" className="head__link" onClick={() => scrollToId("Cakes")}>Cakes</button>}
                {hasHampers && <button type="button" className="head__link" onClick={() => scrollToId("Hampers")}>Hampers</button>}
                <button type="button" className="head__link" onClick={() => scrollToId("find")}>Find us</button>
              </>
            )}
            {route === "checkout" && <span className="trust"><LockIcon />Secure checkout</span>}
            <ModeButton />
            <button className="cart-btn" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} items`}>
              <BagIcon />
              <span className="cart-btn__word">Cart</span>
              {count > 0 && <span className="count">{count}</span>}
            </button>
          </nav>
        </div>
      </header>
    </>
  );
}

// Floating cart at the bottom right, so shoppers never have to scroll up. Shown once the cart has something in it.
export function CartFab() {
  const { cartOpen, setCartOpen } = useStore();
  const { count } = useCartDetails();
  const { pathname } = useLocation();
  const shown = count > 0 && !cartOpen && pathname !== "/checkout";
  return (
    <button
      className={"cart-fab" + (shown ? " is-shown" : "")}
      onClick={() => setCartOpen(true)}
      aria-label={`Open cart, ${count} items`}
      aria-hidden={!shown}
      tabIndex={shown ? 0 : -1}
    >
      <CartIcon size={26} />
      {count > 0 && <span className="cart-fab__count">{count}</span>}
    </button>
  );
}

export function AddedToast() {
  const { lastAdded, cartOpen, setCartOpen } = useStore();
  const { pathname } = useLocation();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!lastAdded) return;
    setShown(true);
    const t = setTimeout(() => setShown(false), 3200);
    return () => clearTimeout(t);
  }, [lastAdded?.n]);

  const visible = shown && !cartOpen && pathname !== "/checkout";
  return (
    <div className={"toast" + (visible ? " is-shown" : "")} role="status" aria-live="polite">
      {lastAdded && (
        <>
          <span className="toast__tick" aria-hidden="true">✓</span>
          <span className="toast__text">Added <strong>{lastAdded.text}</strong></span>
          <button className="toast__btn" tabIndex={visible ? 0 : -1} onClick={() => { setShown(false); setCartOpen(true); }}>
            View cart
          </button>
        </>
      )}
    </div>
  );
}

export function SiteFooter() {
  const { pathname } = useLocation();
  const showContact = pathname === "/checkout" || pathname.startsWith("/order");
  return (
    <footer className="foot pat">
      <div className="wrap foot__in">
        <div className="foot__mark"><WordmarkStacked /></div>
        <p className="foot__script">An edible masterpiece.</p>
        {showContact && <ContactLines />}
        <div className="foot__base">
          <span>Queens Gallery, Ile-Ife. Baked to order.</span>
          {SHOW_STAND_IN_CREDIT && <span>Photos are stand-ins from Unsplash until yours are in.</span>}
        </div>
      </div>
    </footer>
  );
}
