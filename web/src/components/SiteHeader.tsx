import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { API_MODE } from "../api/config";
import { useCartDetails, useStore } from "../store";
import { calm } from "../fx";
import { longDate, ordersClosed } from "../format";
import { deliveryPlaces, placesPhrase } from "../data";
import { SHOW_STAND_IN_CREDIT } from "../photos";
import { copy } from "../season";
import { christmasCountdown, XMAS } from "../xmas";
import { BagIcon, LockIcon, Wordmark, WordmarkStacked } from "./Brand";
import { ContactLines } from "./Contact";
import { ModeButton } from "./ModeButton";

export function DemoBanner() {
  if (API_MODE) return null; // the real shop takes real payments
  return (
    <div className="demo-banner">
      Demo preview: no real payments are taken. <Link to="/admin">See the shop owner's side</Link>
    </div>
  );
}

/** The current exhibition: season line and delivery line. Not sticky. */
export function SeasonBar() {
  const { delivery } = useStore();
  const places = deliveryPlaces(delivery);
  const closed = ordersClosed(delivery.deadline);
  let first: ReactNode = null;
  if (closed) first = <>Orders closed on <strong>{longDate(delivery.deadline!)}</strong></>;
  else if (copy.barPrefix !== null && delivery.deadline) first = <>{copy.barPrefix} <strong>{longDate(delivery.deadline)}</strong></>;
  const countdown = XMAS ? christmasCountdown() : null;
  return (
    <div className={"season" + (countdown ? " season--count" : "")}>
      <div className="wrap season__in">
        {first && <span>{first}</span>}
        {countdown && <span className="season__count"><StarIcon />{countdown}</span>}
        {places.length > 0 && <span>{places.length === 1 ? `Delivery across ${places[0]}` : `We deliver to ${placesPhrase(places)}`}</span>}
      </div>
    </div>
  );
}

/** A small four-pointed star for the countdown. */
function StarIcon() {
  return (
    <svg className="season__star" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M8 0.5C8.6 5.2 10.8 7.4 15.5 8C10.8 8.6 8.6 10.8 8 15.5C7.4 10.8 5.2 8.6 0.5 8C5.2 7.4 7.4 5.2 8 0.5Z" fill="currentColor" />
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
      className={"fab" + (shown ? " is-on" : "")}
      onClick={() => setCartOpen(true)}
      aria-label={`Open cart, ${count} items`}
      aria-hidden={!shown}
      tabIndex={shown ? 0 : -1}
    >
      <BagIcon />
      {count > 0 && <span className="count">{count}</span>}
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
    <div className={"toast" + (visible ? " is-on" : "")} role="status" aria-live="polite">
      {lastAdded && (
        <>
          <span>Added <strong>{lastAdded.text}</strong></span>
          <button tabIndex={visible ? 0 : -1} onClick={() => { setShown(false); setCartOpen(true); }}>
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
