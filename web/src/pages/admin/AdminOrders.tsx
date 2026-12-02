import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { API_MODE } from "../../api/config";
import { messageOf } from "../../api/http";
import type { Order, OrderStatus } from "../../data";
import { dateTime, longDate, naira, paystackFee } from "../../format";
import { mapsLink } from "../../geo";
import { displayPhone, waLink, waShare } from "../../phone";
import { useStore } from "../../store";
import { useReady } from "../../loading";
import { Skel } from "../../components/Skel";
import { Price } from "../../components/Price";
import { CardNote } from "../../components/CardNote";

// With the API, orders placed but not yet paid exist too: they get the last tab and the muted pill, and are left out of the takings.
const FILTERS: (OrderStatus | "All")[] = [
  "All", "Paid", "Out for delivery", "Ready for pickup", "Delivered", "Collected", "Cancelled",
  ...(API_MODE ? (["Awaiting payment"] as const) : []),
];
const OPEN: OrderStatus[] = ["Paid", "Out for delivery", "Ready for pickup"];
const PILLS: Record<OrderStatus, string> = {
  "Awaiting payment": "pill pill--off",
  Paid: "pill pill--paid",
  "Out for delivery": "pill pill--out",
  "Ready for pickup": "pill pill--ready",
  Delivered: "pill pill--done",
  Collected: "pill pill--done",
  Cancelled: "pill pill--off",
};
const statusClass = (s: OrderStatus) => PILLS[s];
const where = (o: { fulfilment: string; distanceKm?: number; deliveryZone?: string }) =>
  o.fulfilment === "delivery" ? `Delivery${o.deliveryZone ? ` to ${o.deliveryZone}` : ""}, ${o.distanceKm ?? "?"} km` : "Pickup";
const itemSummary =(items: { name: string; optionLabel: string; qty: number }[]) =>
  items.map((i) => `${i.qty} × ${i.name}${i.optionLabel !== "Hamper" ? ` (${i.optionLabel})` : ""}`).join(", ");

const SKEL_WIDTHS = [
  ["70%", "60%", "90%", "75%", "55%", "80%"],
  ["85%", "70%", "65%", "60%", "70%", "90%"],
  ["60%", "80%", "75%", "85%", "60%", "70%"],
];
const STAT_LABELS = ["Orders", "Still to do", "Takings", "After Paystack fees (est.)"];

export function AdminOrders() {
  const { orders, refreshOrders } = useStore();
  const navigate = useNavigate();
  const ready = useReady("admin");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");

  // With the API: fetch the list again when she opens the page or comes back to it (new orders during the rush).
  useEffect(() => {
    refreshOrders();
    const back = () => document.visibilityState === "visible" && refreshOrders();
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []); // not refreshOrders: it is a new function each render, and once on arrival is what's wanted

  const live = orders.filter((o) => o.status !== "Cancelled" && o.status !== "Awaiting payment");
  const takings = live.reduce((s, o) => s + o.total, 0);
  const fees = live.reduce((s, o) => s + paystackFee(o.total), 0);
  const shown = filter === "All" ? orders : orders.filter((o) => o.status === filter);

  if (!ready) {
    return (
      <div aria-busy="true">
        <div className="page__head"><h1>Orders</h1></div>
        <div className="stats">
          {STAT_LABELS.map((l) => (
            <div className="stat" key={l}><span>{l}</span><Skel w={70} h="var(--stat-h)" /></div>
          ))}
        </div>
        <div className="tabs">
          {FILTERS.map((s) => (
            <button key={s} className="tab" disabled>{s}</button>
          ))}
        </div>
        <div className="tablewrap" aria-hidden="true">
          <table>
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Items</th><th>For</th><th className="r">Total</th><th>Status</th></tr>
            </thead>
            <tbody>
              {SKEL_WIDTHS.map((row, n) => (
                <tr key={n} className="is-skel">
                  {row.map((w, c) => (
                    <td key={c} className={c === 4 ? "r" : undefined}><Skel w={w} h="0.9rem" style={c === 4 ? { marginLeft: "auto" } : undefined} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="ocards" aria-hidden="true">
          {[0, 1, 2].map((n) => (
            <li key={n} className="ocard"><Skel w="40%" h="0.9rem" /><Skel w="85%" h="0.9rem" /><Skel w="65%" h="0.9rem" /></li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <>
      <div className="page__head"><h1>Orders</h1></div>

      <div className="stats">
        <div className="stat"><span>Orders</span><b className="num">{live.length}</b></div>
        <div className="stat"><span>Still to do</span><b className="num">{orders.filter((o) => OPEN.includes(o.status)).length}</b></div>
        <div className="stat"><span>Takings</span><b><Price amount={takings} /></b></div>
        <div className="stat"><span>After Paystack fees (est.)</span><b><Price amount={takings - fees} /></b></div>
      </div>

      <div className="tabs" role="tablist">
        {FILTERS.map((s) => (
          <button key={s} role="tab" aria-selected={filter === s} className={"tab" + (filter === s ? " is-on" : "")} onClick={() => setFilter(s)}>
            {s} <i>{s === "All" ? orders.length : orders.filter((o) => o.status === s).length}</i>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="muted panel">No orders here.</p>
      ) : (
        <div className="tablewrap">
          <table>
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Items</th><th>For</th><th className="r num">Total</th><th>Status</th></tr>
            </thead>
            <tbody>
              {shown.map((o) => (
                <tr key={o.ref} onClick={() => navigate(`/admin/orders/${o.ref}`)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && navigate(`/admin/orders/${o.ref}`)}>
                  <td><b>{o.ref}</b><span className="muted">{dateTime(o.createdAt)}</span></td>
                  <td>{o.customer.name}<span className="muted num">{displayPhone(o.customer.phone)}</span></td>
                  <td>{itemSummary(o.items)}</td>
                  <td>{longDate(o.date)}<span className="muted">{where(o)}</span></td>
                  <td className="r num">{naira(o.total)}</td>
                  <td><span className={statusClass(o.status)}>{o.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Phones get cards instead of the table. */}
      <ul className="ocards">
        {shown.map((o) => (
          <li key={o.ref}>
            <Link to={`/admin/orders/${o.ref}`} className="ocard">
              <div className="row">
                <b>{o.ref}</b>
                <span className={statusClass(o.status)}>{o.status}</span>
              </div>
              <p>{itemSummary(o.items)}</p>
              <div className="row">
                <span>{o.customer.name}<span className="muted small" style={{ display: "block" }}>{longDate(o.date)}, {where(o).toLowerCase()}</span></span>
                <b className="num">{naira(o.total)}</b>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

// The next step depends on how the order leaves the shop.
const nextStep = (o: Order): { label: string; to: OrderStatus } | undefined => {
  if (o.fulfilment === "pickup") {
    if (o.status === "Paid") return { label: "Mark ready for pickup", to: "Ready for pickup" };
    if (o.status === "Ready for pickup") return { label: "Mark collected", to: "Collected" };
    return undefined;
  }
  if (o.status === "Paid") return { label: "Mark out for delivery", to: "Out for delivery" };
  if (o.status === "Out for delivery") return { label: "Mark delivered", to: "Delivered" };
  return undefined;
};

// Everything the rider needs, in one WhatsApp message the owner forwards.
const riderMessage = (o: Order) =>
  [
    `Delivery ${o.ref}, ${longDate(o.date)}`,
    `To: ${o.isGift && o.recipient ? `${o.recipient.name}, ${displayPhone(o.recipient.phone)}` : `${o.customer.name}, ${displayPhone(o.customer.phone)}`}`,
    o.surprise ? `Surprise: call ${o.customer.name} on ${displayPhone(o.customer.phone)} first, not the recipient` : "",
    `Address: ${[o.address, o.deliveryZone].filter(Boolean).join(", ")}`,
    o.notes ? `Note: ${o.notes}` : "",
    o.location ? `Pin: ${mapsLink(o.location)}` : "",
    `Items: ${itemSummary(o.items)}`,
    o.cardMessage ? `Card: "${o.cardMessage}"` : "",
  ].filter(Boolean).join("\n");

export function AdminOrderDetail() {
  const { ref } = useParams();
  const { orders, setOrderStatus } = useStore();
  const ready = useReady("admin");
  const o = orders.find((x) => x.ref === ref);
  // With the API a status change is a round trip: one at a time, and its refusal shown (e.g. the order changed meanwhile).
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState("");
  const move = async (to: OrderStatus) => {
    if (!o || moving) return;
    setMoving(true);
    setMoveError("");
    try {
      await setOrderStatus(o.ref, to);
    } catch (e) {
      setMoveError(messageOf(e));
    }
    setMoving(false);
  };

  if (!ready) {
    return (
      <div aria-busy="true">
        <Link to="/admin/orders" className="link small">All orders</Link>
        <div className="dhead dhead--skel"><Skel w={220} h="2.4rem" /></div>
        <div className="detail">
          {[0, 1, 2].map((n) => (
            <section key={n} className="panel panel--skel" aria-hidden="true">
              <Skel h="1em" /><Skel h="1em" /><Skel h="1em" /><Skel h="1em" />
            </section>
          ))}
        </div>
      </div>
    );
  }

  if (!o) {
    return (
      <div className="panel admin-empty">
        <h1>Order not found</h1>
        <Link className="btn btn--primary" to="/admin/orders">Back to orders</Link>
      </div>
    );
  }
  const next = nextStep(o);
  const waCustomer = waLink(o.customer.phone, `Hello ${o.customer.name.split(" ")[0]}, it's Queensgallery about your order ${o.ref}.`);
  const waRecipient = o.recipient ? waLink(o.recipient.phone, `Hello ${o.recipient.name.split(" ")[0]}, it's Queensgallery. We have a delivery for you.`) : null;
  const fee = paystackFee(o.total);

  return (
    <>
      <Link to="/admin/orders" className="link small">All orders</Link>
      <div className="dhead">
        <h1>{o.ref} <span className={statusClass(o.status)}>{o.status}</span></h1>
        <div className="btnrow">
          {o.status === "Paid" && (
            <button className="btn btn--ghost btn--sm" disabled={moving} onClick={() => confirm("Cancel this order? Refund the customer from Paystack.") && move("Cancelled")}>Cancel order</button>
          )}
          {o.status === "Awaiting payment" && (
            <button className="btn btn--ghost btn--sm" disabled={moving} onClick={() => confirm("Cancel this unpaid order? If a payment for it arrives later, refund it from Paystack.") && move("Cancelled")}>Cancel order</button>
          )}
          {next && <button className="btn btn--primary btn--sm" disabled={moving} aria-busy={moving || undefined} onClick={() => move(next.to)}>{next.label}</button>}
        </div>
      </div>
      {moveError && <p className="panel settings-error" role="alert">{moveError}</p>}

      <div className="detail">
        <section className="panel">
          <h2>Items</h2>
          {o.items.map((i, n) => (
            <div className="row" key={n}><span>{i.qty} &times; {i.name}{i.optionLabel !== "Hamper" ? `, ${i.optionLabel}` : ""}</span><span className="num">{naira(i.price * i.qty)}</span></div>
          ))}
          <div className="row"><span>Subtotal</span><span className="num">{naira(o.subtotal)}</span></div>
          <div className="row"><span>Delivery</span><span className="num">{o.deliveryFee ? naira(o.deliveryFee) : "Free"}</span></div>
          <div className="row row--total"><span>{o.status === "Awaiting payment" ? "To pay" : "Paid"}</span><span className="num">{naira(o.total)}</span></div>
          <div className="row small muted"><span>Paystack fee (est.)</span><span className="num">&minus;{naira(fee)}</span></div>
          <div className="row"><span>You receive</span><b className="num">{naira(o.total - fee)}</b></div>
        </section>

        <section className="panel">
          <h2>{o.fulfilment === "delivery" ? "Delivery" : "Pickup"}</h2>
          <dl className="facts">
            <dt>Date</dt><dd>{longDate(o.date)}</dd>
            {o.fulfilment === "delivery" && (<><dt>Address</dt><dd>{[o.address, o.deliveryZone].filter(Boolean).join(", ")}</dd><dt>Distance</dt><dd>{o.distanceKm} km from the shop</dd></>)}
            {o.notes && (<><dt>Note</dt><dd>{o.notes}</dd></>)}
          </dl>
          <div className="btnrow">
            {o.location && (
              <a className="btn btn--ghost btn--sm" href={mapsLink(o.location)} target="_blank" rel="noreferrer">Open the pin in Google Maps</a>
            )}
            {o.fulfilment === "delivery" && (
              <a className="btn btn--ghost btn--sm" href={waShare(riderMessage(o))} target="_blank" rel="noreferrer">Send to rider on WhatsApp</a>
            )}
          </div>
          {o.cardMessage && <CardNote className="note--flat" mark={false} message={o.cardMessage} foot="Card message" />}
        </section>

        <section className="panel">
          <h2>People</h2>
          <dl className="facts">
            <dt>Ordered by</dt>
            <dd>
              {o.customer.name}<br /><a href={`tel:${o.customer.phone}`}>{displayPhone(o.customer.phone)}</a><br /><span className="muted">{o.customer.email}</span>
              {waCustomer && <><br /><a className="link" href={waCustomer} target="_blank" rel="noreferrer">WhatsApp customer</a></>}
            </dd>
            {o.isGift && o.recipient && (
              <>
                <dt>Gift for</dt>
                <dd>
                  {o.recipient.name}<br /><a href={`tel:${o.recipient.phone}`}>{displayPhone(o.recipient.phone)}</a>
                  {waRecipient && <><br /><a className="link" href={waRecipient} target="_blank" rel="noreferrer">WhatsApp recipient</a></>}
                  {o.surprise && <p className="surprise">It's a surprise: arrange delivery with the buyer, not the recipient.</p>}
                </dd>
              </>
            )}
            <dt>Placed</dt><dd>{dateTime(o.createdAt)}</dd>
          </dl>
        </section>
      </div>
    </>
  );
}
