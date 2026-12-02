import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { API_MODE } from "../api/config";
import { isApiError, messageOf } from "../api/http";
import { clearDraft, pendingContact } from "../checkoutMemory";
import { Logomark, Tick } from "../components/Brand";
import { CardNote } from "../components/CardNote";
import { WhatsAppUs } from "../components/Contact";
import { Frame } from "../components/Frame";
import { Skel } from "../components/Skel";
import type { Order } from "../data";
import { longDate, naira } from "../format";
import { mapsLink } from "../geo";
import { useReady } from "../loading";
import { displayPhone } from "../phone";
import { useStore } from "../store";

/** The lamp-lit room at the top, shared by the loading and the real page. */
function ThanksRoom({ children }: { children: ReactNode }) {
  return (
    <section className="room thanks">
      <div className="room__wall" aria-hidden="true" />
      <div className="lamp" aria-hidden="true"><i className="lamp__glow" /></div>
      <div className="room__vig" aria-hidden="true" />
      <div className="wrap thanks__in">{children}</div>
    </section>
  );
}

function ConfirmationSkeleton() {
  return (
    <main aria-busy="true">
      <ThanksRoom>
        <div>
          <p className="script hero__script">Paid and confirmed</p>
          <Skel w="70%" style={{ height: "var(--sk-h1)", marginTop: "0.6rem" }} />
          <Skel w="55%" style={{ height: "var(--sk-lead)", marginTop: "1.2rem" }} />
        </div>
        <div className="seal-hold" aria-hidden="true" />
      </ThanksRoom>
      <div className="wrap receipt">
        <section className="ticket ticket--skel">
          <div className="ticket__ref"><span className="muted">Order number</span><Skel w={130} h="1.9rem" /></div>
          <Skel h={48} />
          <Skel h="1.2em" />
          <Skel h="1.2em" />
        </section>
      </div>
    </main>
  );
}

function OrderNotFound({ children }: { children?: ReactNode }) {
  return (
    <main className="wrap page page--under">
      <h1>Order not found</h1>
      {children}
      <Link className="btn btn--primary" to="/">Back to the shop</Link>
    </main>
  );
}

/** A paid order: the thank-you room and the receipt. */
function Receipt({ order }: { order: Order }) {
  const { delivery, products } = useStore();
  const ringId = useId();
  const isPickup = order.fulfilment === "pickup";
  const first = order.customer.name.split(" ")[0];

  return (
    <main>
      <ThanksRoom>
        <div>
          <p className="script hero__script">Paid and confirmed</p>
          <h1>Thank you, {first}.</h1>
          <p>
            Your order <strong>{order.ref}</strong> is paid and confirmed. A receipt is on its way to {order.customer.email}, and we'll call or WhatsApp you on {displayPhone(order.customer.phone)}.
          </p>
        </div>
        <div className="seal" aria-hidden="true">
          <svg className="ring" viewBox="0 0 100 100">
            <defs><path id={ringId} d="M50 50m-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0" /></defs>
            <text><textPath href={"#" + ringId} textLength="250" lengthAdjust="spacing">PAID · QUEENS GALLERY · ILE-IFE · PAID · BAKED TO ORDER ·</textPath></text>
          </svg>
          <Logomark />
        </div>
      </ThanksRoom>

      <div className="wrap receipt">
        <section className="ticket">
          <div className="ticket__ref"><span className="muted">Order number</span><b className="num">{order.ref}</b></div>
          <div className="ticket__sum">
            <ul className="ticket__lines">
              {order.items.map((i, n) => (
                <li key={n}>
                  <Frame product={products.find((p) => p.id === i.productId)} shape="thumb" alt="" />
                  <span>{i.qty} &times; {i.name}{i.optionLabel !== "Hamper" ? `, ${i.optionLabel}` : ""}</span>
                  <span className="num">{naira(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="rule" />
            <div className="row">
              <span>{isPickup ? "Pickup" : order.deliveryZone && order.deliveryZone !== "Ile-Ife" ? `Delivery to ${order.deliveryZone}` : order.distanceKm !== undefined ? `Delivery (${order.distanceKm} km)` : "Delivery"}</span>
              <span className="num">{order.deliveryFee ? naira(order.deliveryFee) : "Free"}</span>
            </div>
            <div className="row row--total"><span>Paid</span><span className="num">{naira(order.total)}</span></div>
          </div>
          <dl className="facts">
            <dt>{isPickup ? "Pickup" : "Delivery"}</dt>
            <dd>
              {longDate(order.date)}{order.address ? `, ${order.address}` : ""}{order.deliveryZone ? `, ${order.deliveryZone}` : ""}
              {isPickup && (
                <>
                  <br />{delivery.pickupAddress}
                  <br /><a href={mapsLink(delivery.shop)} target="_blank" rel="noreferrer">Directions in Google Maps</a>
                </>
              )}
            </dd>
            {order.isGift && order.recipient && (<><dt>Gift for</dt><dd>{order.recipient.name}</dd></>)}
          </dl>
          <div className="btnrow">
            <Link className="btn btn--primary" to="/">Back to the shop</Link>
            <WhatsAppUs className="btn btn--ghost" text={`Hello, it's about my order ${order.ref}.`}>WhatsApp us about this order</WhatsAppUs>
          </div>
        </section>

        <div className="side">
          {order.cardMessage && <CardNote message={order.cardMessage} foot="The card in the box" />}
          <section className="panel">
            <h3>What happens next</h3>
            <ol className="next">
              <li className="is-done"><i><Tick /></i><p><b>Paid</b><span>We have your order.</span></p></li>
              <li><i>2</i><p><b>We bake and pack it fresh</b><span>We bake and pack your order fresh.</span></p></li>
              <li>
                <i>3</i>
                <p>
                  <b>{isPickup ? "Ready to collect" : "Out for delivery"}</b>
                  <span>
                    {isPickup
                      ? "We call you when it's ready to collect."
                      : `We call ${order.isGift && order.recipient && !order.surprise ? order.recipient.name : "you"} on the day to arrange delivery.`}
                  </span>
                </p>
              </li>
            </ol>
          </section>
        </div>
      </div>
    </main>
  );
}

/** The demo: the order was recorded in this browser as paid. */
function DemoConfirmation() {
  const { ref } = useParams();
  const { orders } = useStore();
  const ready = useReady();
  const order = orders.find((o) => o.ref === ref);
  if (!ready) return <ConfirmationSkeleton />;
  if (!order) return <OrderNotFound />;
  return <Receipt order={order} />;
}

type Lookup =
  | { kind: "loading" }
  | { kind: "found"; order: Order; message: string }
  | { kind: "error"; message: string; network: boolean };

/**
 * GET order/{ref} needs the email or phone the order was placed with. The tab that placed it knows it; a link opened
 * elsewhere (another phone, a later visit) asks for it here. Kept minimal: no designed look exists for this yet.
 */
function FindOrder({ message, onFind }: { message: string; onFind: (contact: string) => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return setError("Enter the email or phone number you ordered with.");
    setError("");
    onFind(value.trim());
  };
  return (
    <main className="wrap page page--under">
      <h1>Find your order</h1>
      <p className="muted">{message}</p>
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="find-contact">Email or phone number you ordered with</label>
          <input
            id="find-contact" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="email"
            aria-invalid={error ? true : undefined} aria-describedby={error ? "find-contact-err" : undefined}
          />
          {error && <small className="field-error" id="find-contact-err">{error}</small>}
        </div>
        <div className="btnrow">
          <button className="btn btn--primary" type="submit">Find my order</button>
          <Link className="btn btn--ghost" to="/">Back to the shop</Link>
        </div>
      </form>
    </main>
  );
}

const POLLS = 4; // Paystack's webhook may confirm a moment after the buyer lands: ask again this many times
const POLL_MS = 3000;

/**
 * With the API. Paystack sends the buyer back to /#/order/{ref} with ?trxref=…&reference=… added: either inside the
 * hash (read by the router) or before it (window.location.search), depending on how it joins them; both are read.
 * With a reference the page asks the API to verify the payment (POST order/verify), which marks the order PAID if the
 * money arrived, and asks again a few times while the webhook may still be on its way. Without one (a reload, or the
 * link opened later) it reads the order (GET order/{ref}?contact=) with the contact from the link, or the email this
 * tab placed it with, or the owner's token; failing those it asks the buyer for their email or phone (FindOrder).
 */
function ApiConfirmation() {
  const { ref = "" } = useParams();
  const [search] = useSearchParams();
  const ready = useReady();
  const { findOrder, payAgain, clearCart } = useStore();
  const outer = new URLSearchParams(window.location.search);
  const paystackRef = search.get("reference") || search.get("trxref") || outer.get("reference") || outer.get("trxref") || undefined;
  // The email or phone GET order/{ref} needs: from the link (?contact=), else the one this tab placed the order with,
  // else what the buyer types into FindOrder.
  const [contact, setContact] = useState(() => search.get("contact") || pendingContact(ref) || "");
  // Paystack's reference goes first (it verifies the payment); once the buyer types a contact, the lookup uses that.
  const [useReference, setUseReference] = useState(true);
  const reference = useReference ? paystackRef : undefined;

  const [lookup, setLookup] = useState<Lookup>({ kind: "loading" });
  const [checking, setChecking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const find = useRef(findOrder);
  find.current = findOrder;

  useEffect(() => {
    // Wait for the catalogue first, so each line of the order finds its product (and photo) when it is mapped.
    if (!ready) return;
    let live = true;
    let timer: number | undefined;
    let polls = 0;
    const look = async () => {
      setChecking(true);
      try {
        const found = await find.current(ref, { reference, contact: contact || undefined });
        if (!live) return;
        setLookup({ kind: "found", ...found });
        if (found.order.status === "Awaiting payment" && reference && polls < POLLS) {
          polls += 1;
          timer = window.setTimeout(look, POLL_MS);
          return;
        }
      } catch (e) {
        if (!live) return;
        setLookup((now) => (now.kind === "found" ? now : { kind: "error", message: messageOf(e), network: isApiError(e) && e.isNetwork }));
      }
      setChecking(false);
    };
    void look();
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [ready, ref, reference, contact, attempt]);

  const findByContact = (typed: string) => {
    setLookup({ kind: "loading" });
    setUseReference(false);
    setContact(typed);
    setAttempt((n) => n + 1); // the same contact typed again still looks again
  };

  // Paid: the cart and the checkout form are done with, if this is the order they placed (back from Paystack, or
  // placed in this tab). An old order's link opened later leaves a new cart alone.
  const paid = lookup.kind === "found" && lookup.order.status !== "Awaiting payment" && lookup.order.status !== "Cancelled";
  const placedHere = !!paystackRef || pendingContact(ref) !== undefined;
  useEffect(() => {
    if (!paid || !placedHere) return;
    clearCart();
    clearDraft();
  }, [paid]); // not clearCart: it is a new function each render, and once per paid page is enough

  const tryPayingAgain = async () => {
    if (paying) return;
    setPaying(true);
    setPayError("");
    // order/pay needs the order's email or phone: the email of the order this page found (it was found with the
    // contact, Paystack's reference or the owner's token), else the contact it was looked up with.
    const orderEmail = lookup.kind === "found" ? lookup.order.customer.email : "";
    try {
      window.location.assign(await payAgain(ref, orderEmail || contact || undefined)); // stays busy while the browser leaves for Paystack
    } catch (e) {
      setPayError(messageOf(e));
      setPaying(false);
      if (isApiError(e) && e.code === "106") setAttempt((n) => n + 1); // already paid or cancelled: show what it is now
    }
  };

  if (!ready || lookup.kind === "loading") return <ConfirmationSkeleton />;

  if (lookup.kind === "error") {
    // Not found: the ref is wrong, or the contact is missing or doesn't match (the API answers both the same way).
    if (!lookup.network) return <FindOrder message={lookup.message} onFind={findByContact} />;
    return (
      <main className="wrap page page--under">
        <h1>We couldn't load your order</h1>
        <p className="muted">{lookup.message}</p>
        <div className="btnrow">
          <button className="btn btn--primary" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
          <WhatsAppUs className="btn btn--ghost" text={`Hello, it's about my order ${ref}.`}>WhatsApp us</WhatsAppUs>
        </div>
      </main>
    );
  }

  const { order } = lookup;

  // Kept minimal (no designed look exists for these yet): the page's plain layout, the site's own buttons.
  if (order.status === "Awaiting payment") {
    return (
      <main className="wrap page page--under" aria-busy={checking}>
        <h1>Waiting for your payment</h1>
        <p>
          Your order <strong>{order.ref}</strong> for {naira(order.total)} is placed, but its payment hasn't reached us yet.
          {checking ? " Checking with Paystack…" : " If you were debited, don't pay again: WhatsApp us and we'll sort it out."}
        </p>
        {payError && <p className="field-error" role="alert">{payError}</p>}
        <div className="btnrow">
          <button className={"btn btn--primary" + (paying ? " is-busy" : "")} disabled={paying} onClick={tryPayingAgain}>
            <span className="btn__rest">Try paying again</span>
            {paying && <span className="btn__busy"><i className="spin" />Opening Paystack…</span>}
          </button>
          <button className="btn btn--ghost" disabled={checking} onClick={() => setAttempt((n) => n + 1)}>Check again</button>
          <WhatsAppUs className="btn btn--ghost" text={`Hello, I paid for order ${order.ref} but it says the payment hasn't arrived.`}>WhatsApp us</WhatsAppUs>
        </div>
      </main>
    );
  }

  if (order.status === "Cancelled") {
    return (
      <main className="wrap page page--under">
        <h1>This order was cancelled</h1>
        <p>Order <strong>{order.ref}</strong> was cancelled. If you paid for it, WhatsApp us and we'll refund you.</p>
        <div className="btnrow">
          <Link className="btn btn--primary" to="/">Back to the shop</Link>
          <WhatsAppUs className="btn btn--ghost" text={`Hello, it's about my cancelled order ${order.ref}.`}>WhatsApp us</WhatsAppUs>
        </div>
      </main>
    );
  }

  return <Receipt order={order} />;
}

export function Confirmation() {
  return API_MODE ? <ApiConfirmation /> : <DemoConfirmation />;
}
