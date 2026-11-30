import { useId, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { Logomark, Tick } from "../components/Brand";
import { CardNote } from "../components/CardNote";
import { WhatsAppUs } from "../components/Contact";
import { Frame } from "../components/Frame";
import { Skel } from "../components/Skel";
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

export function Confirmation() {
  const { ref } = useParams();
  const { orders, delivery, products } = useStore();
  const ringId = useId();
  const ready = useReady();
  const order = orders.find((o) => o.ref === ref);

  if (!ready) {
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

  if (!order) {
    return (
      <main className="wrap page page--under">
        <h1>Order not found</h1>
        <Link className="btn btn--primary" to="/">Back to the shop</Link>
      </main>
    );
  }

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
              <span>{isPickup ? "Pickup" : order.distanceKm !== undefined ? `Delivery (${order.distanceKm} km)` : "Delivery"}</span>
              <span className="num">{order.deliveryFee ? naira(order.deliveryFee) : "Free"}</span>
            </div>
            <div className="row row--total"><span>Paid</span><span className="num">{naira(order.total)}</span></div>
          </div>
          <dl className="facts">
            <dt>{isPickup ? "Pickup" : "Delivery"}</dt>
            <dd>
              {longDate(order.date)}{order.address ? `, ${order.address}` : ""}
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
