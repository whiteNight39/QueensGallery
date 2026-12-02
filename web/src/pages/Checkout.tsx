import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_MODE } from "../api/config";
import { isApiError, messageOf } from "../api/http";
import { clearDraft, DRAFT_KEY, loadPlaced, pendingContact, rememberPending, savePlaced } from "../checkoutMemory";
import { LockIcon, Tick } from "../components/Brand";
import { CardNote } from "../components/CardNote";
import { WhatsAppUs } from "../components/Contact";
import { Frame } from "../components/Frame";
import { MAP_HAS_SEARCH, MapPicker } from "../components/LazyMap";
import { PayBar } from "../components/PayBar";
import { Price } from "../components/Price";
import { Skel } from "../components/Skel";
import { zoneOffered, type LatLng } from "../data";
import { useReady } from "../loading";
import { copy } from "../season";
import { addDays, longDate, naira, ordersClosed, todayLagos } from "../format";
import { ZONE_CENTERS, distanceKm, feeFor } from "../geo";
import { anyPhone, ngPhone } from "../phone";
import type { PlacedOrder } from "../storeContext";
import { useCartDetails, useStore } from "../store";

const CARD_LIMIT = 200;
const QUICK_DAYS = 4; // date buttons before "Other date"

const BLANK = {
  name: "", phone: "", email: "",
  isGift: false, recipientName: "", recipientPhone: "", surprise: false, cardMessage: "",
  fulfilment: "delivery" as "delivery" | "pickup",
  zone: "", // the delivery place's code
  address: "", date: "", otherDate: false, notes: "",
};
type Form = typeof BLANK;
type FieldKey = "name" | "phone" | "email" | "recipientName" | "recipientPhone" | "zone" | "pin" | "address" | "date";
const FIELD_ORDER: FieldKey[] = ["name", "phone", "email", "recipientName", "recipientPhone", "zone", "pin", "address", "date"];

function loadDraft(): { f?: Partial<Form>; pin?: LatLng } {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "{}");
  } catch {
    return {};
  }
}

const weekday = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-NG", { weekday: "short" });
const dayMonth = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-NG", { day: "numeric", month: "short" });

export function Checkout() {
  const { placeOrder, startCheckout, payAgain, reloadCatalogue, delivery } = useStore();
  const { lines, subtotal } = useCartDetails();
  const navigate = useNavigate();
  // API mode: the order being placed (one at a time: Pay here and on the phone's pay bar both submit the form),
  // and the one placed whose server total differs from what this page showed.
  const submitting = useRef(false);
  const [placing, setPlacing] = useState(false);
  const [placed, setPlacedState] = useState<(PlacedOrder & { key: string }) | null>(() => (API_MODE ? loadPlaced() : null));
  const setPlaced = (p: PlacedOrder & { key: string }) => {
    savePlaced(p);
    setPlacedState(p);
  };

  // Delivery only (owner, 2 Dec 2026): a draft saved while pickup was offered comes back as delivery.
  const [f, setF] = useState<Form>(() => ({ ...BLANK, ...loadDraft().f, fulfilment: "delivery" }));
  const [pin, setPin] = useState<LatLng | undefined>(() => loadDraft().pin);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState("");
  const [locating, setLocating] = useState(false);
  const [paying, setPaying] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ f, pin }));
    } catch {
      /* private mode: the form just won't survive a reload */
    }
  }, [f, pin]);

  // Back from Paystack with the browser's back button: the page may come back from the cache still "placing".
  useEffect(() => {
    if (!API_MODE) return;
    const back = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      submitting.current = false;
      setPlacing(false);
    };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

  const clearErrors = (...keys: FieldKey[]) =>
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !keys.includes(k as FieldKey))));
  const update = (patch: Partial<Form>, ...clear: FieldKey[]) => {
    setF((prev) => ({ ...prev, ...patch }));
    if (clear.length) clearErrors(...clear);
  };
  const set = (k: keyof Form & string) => (e: { target: { value: string } }) => update({ [k]: e.target.value } as Partial<Form>, k as FieldKey);
  const placePin = (p: LatLng) => {
    setPin(p);
    clearErrors("pin");
  };

  const maxKm = Math.max(0, ...delivery.bands.map((b) => b.upToKm));
  const zones = delivery.zones.filter(zoneOffered);
  const zone = zones.find((z) => z.code === f.zone);
  const byDistance = zone?.byDistance === true;
  const km = pin ? distanceKm(delivery.shop, pin) : undefined;
  // Ile-Ife: by the bands from the shop pin, once the pin is placed. Any other place: its own fee.
  const fee = !zone ? undefined : byDistance ? (km === undefined ? undefined : feeFor(km, delivery.bands)) : zone.fee;
  const outOfRange = byDistance && km !== undefined && fee === null;
  const isDelivery = f.fulfilment === "delivery";
  const kind = isDelivery ? "delivery" : "pickup";
  const deliveryFee = isDelivery ? fee ?? 0 : 0;
  const total = subtotal + deliveryFee;

  const today = todayLagos();
  const earliest = addDays(today, delivery.noticeDays);
  const latest = delivery.lastDate;
  const quickDates = Array.from({ length: QUICK_DAYS }, (_, i) => addDays(earliest, i)).filter((d) => !latest || d <= latest);
  const showCalendar = f.otherDate || (f.date !== "" && !quickDates.includes(f.date));
  const dayName = (iso: string) => (iso === today ? "Today" : iso === addDays(today, 1) ? "Tomorrow" : weekday(iso));
  const closed = ordersClosed(delivery.deadline) || (latest !== undefined && latest < earliest);

  if (lines.length === 0) {
    return (
      <main className="wrap page">
        <div className="page__head">
          <Link to="/" className="link small">Continue shopping</Link>
          <h1>Checkout</h1>
        </div>
        <p className="muted">Your cart is empty.</p>
        <Link className="btn btn--primary" to="/">Back to the shop</Link>
      </main>
    );
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) return setErrors((e) => ({ ...e, pin: "Your browser can't share its location. Tap the map instead." }));
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        placePin({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setErrors((e) => ({ ...e, pin: "We couldn't get your location. Tap the map to place the pin instead." }));
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const validate = () => {
    const e: Partial<Record<FieldKey, string>> = {};
    if (!f.name.trim()) e.name = "Enter your name.";
    if (!anyPhone(f.phone)) {
      e.phone = f.phone.trim()
        ? "Enter a number like 0803 123 4567, or with the country code if you're abroad (+44…)."
        : "Enter your phone number.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = f.email.trim() ? "Check the email address." : "Enter your email for the receipt.";
    if (f.isGift) {
      if (!f.recipientName.trim()) e.recipientName = "Who is it for?";
      if (!ngPhone(f.recipientPhone)) e.recipientPhone = "Enter their Nigerian number, like 0803 123 4567.";
    }
    if (isDelivery) {
      if (!zone) e.zone = "Choose where we're delivering to.";
      else if (!pin) e.pin = "Place the pin on the map where we should deliver.";
      else if (outOfRange) e.pin = `That spot is outside ${zone.name}. Choose the place it's in, or WhatsApp us to arrange it.`;
      if (!f.address.trim()) e.address = "Tell us the address, or the nearest landmark.";
    }
    if (!f.date) e.date = `Choose a ${kind} date.`;
    else if (f.date < earliest) e.date = `The earliest ${kind} date is ${longDate(earliest)}.`;
    else if (latest && f.date > latest) e.date = `The last ${kind} date is ${longDate(latest)}.`;
    return e;
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (closed) return setFormError("Sorry, we're not taking new orders right now.");
    setFormError("");
    const e = validate();
    setErrors(e);
    const first = FIELD_ORDER.find((k) => e[k]);
    if (first) {
      const el = document.getElementById(`f-${first}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
      return;
    }
    if (API_MODE) void placeWithApi();
    else setPaying(true);
  };

  // API mode: the server prices the order and starts its Paystack payment; the buyer goes to Paystack's page.
  // Paystack sends them back to /#/order/{ref}?reference=…, where the confirmation page verifies the payment.
  const placeWithApi = async () => {
    if (submitting.current) return;
    const draft = {
      name: f.name.trim(),
      phone: anyPhone(f.phone)!,
      email: f.email.trim(),
      isGift: f.isGift,
      recipient: f.isGift ? { name: f.recipientName.trim(), phone: ngPhone(f.recipientPhone)! } : undefined,
      surprise: f.isGift && f.surprise,
      cardMessage: f.cardMessage.trim() || undefined,
      fulfilment: f.fulfilment,
      zone: isDelivery ? f.zone : undefined,
      location: isDelivery ? pin : undefined,
      address: isDelivery ? f.address.trim() : undefined,
      notes: f.notes.trim() || undefined,
      date: f.date,
      lines: lines.map((l) => ({ product: l.product, optionId: l.optionId, qty: l.qty })),
    };
    const key = JSON.stringify({ ...draft, lines: lines.map((l) => [l.productId, l.optionId, l.qty]) });
    const reuse = placed && placed.key === key ? placed : null;
    // Unchanged since the order was placed, but the server's total still differs from this page: show its numbers again.
    if (reuse && reuse.order.total !== total) {
      setPaying(true);
      return;
    }
    // Back from Paystack (or from the price check, or Paystack didn't open) with nothing changed: pay the same order.
    if (reuse) return payPlaced(reuse);
    submitting.current = true;
    setPlacing(true);
    setFormError("");
    try {
      const result = await startCheckout(draft);
      rememberPending(result.order.ref, draft.email);
      setPlaced({ ...result, key });
      if (result.paymentUrl === null) {
        // Placed, but Paystack didn't start. The order is kept: Pay again (nothing changed) pays it through order/pay.
        setFormError(`Your order ${result.order.ref} is placed, but Paystack didn't open. Press Pay to try again: it won't place a second order.`);
        if (result.order.total !== total) reloadCatalogue();
      } else if (result.order.total === total) {
        window.location.assign(result.paymentUrl);
        return;
      } else {
        // The server's total differs from what this page showed (a price or a fee changed): show its numbers first.
        setPaying(true);
        reloadCatalogue();
      }
    } catch (e) {
      setFormError(messageOf(e));
    }
    submitting.current = false;
    setPlacing(false);
  };

  // API mode: a fresh Paystack page for the order this tab already placed (order/pay), never a second order. It sends
  // the email the buyer placed it with, which order/pay needs because refs are guessable.
  const payPlaced = async (p: PlacedOrder) => {
    if (submitting.current) return;
    submitting.current = true;
    setPlacing(true);
    setFormError("");
    try {
      window.location.assign(await payAgain(p.order.ref, pendingContact(p.order.ref) || p.order.customer.email)); // stays busy while the browser leaves
      return;
    } catch (e) {
      setPaying(false);
      // order/pay refuses an order that is already paid or cancelled: the confirmation page says which.
      if (isApiError(e) && e.code === "106") {
        navigate(`/order/${p.order.ref}`);
        return;
      }
      setFormError(messageOf(e));
    }
    submitting.current = false;
    setPlacing(false);
  };

  const pay = () => {
    setProcessing(true);
    setTimeout(() => {
      const order = placeOrder({
        items: lines.map((l) => ({ productId: l.productId, name: l.product.name, optionLabel: l.option.label, price: l.option.price, qty: l.qty })),
        subtotal, deliveryFee, total,
        customer: { name: f.name.trim(), phone: anyPhone(f.phone)!, email: f.email.trim() },
        isGift: f.isGift,
        recipient: f.isGift ? { name: f.recipientName.trim(), phone: ngPhone(f.recipientPhone)! } : undefined,
        surprise: f.isGift && f.surprise ? true : undefined,
        cardMessage: f.cardMessage.trim() || undefined,
        fulfilment: f.fulfilment,
        location: isDelivery ? pin : undefined,
        distanceKm: isDelivery ? km : undefined,
        address: isDelivery ? f.address.trim() : undefined,
        deliveryZone: isDelivery ? zone?.name : undefined,
        date: f.date,
        notes: f.notes.trim() || undefined,
      });
      clearDraft();
      navigate(`/order/${order.ref}`);
    }, 1200);
  };

  // Ties a field to its message for screen readers, and lets submit jump to the first problem.
  const a11y = (k: FieldKey) => ({
    id: `f-${k}`,
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `f-${k}-err` : undefined,
  });
  const err = (k: FieldKey) => errors[k] && <small className="field-error" id={`f-${k}-err`}>{errors[k]}</small>;
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <>
    <main className="wrap page page--pay">
      <div className="page__head">
        <Link to="/" className="link small">Continue shopping</Link>
        <h1>Checkout</h1>
      </div>

      <form className="checkout" id="checkout-form" onSubmit={submit} noValidate>
        <div>
          <fieldset className="panel">
            <legend><span>1</span>Your details</legend>
            <div className="field"><label htmlFor="f-name">Full name</label><input {...a11y("name")} value={f.name} onChange={set("name")} autoComplete="name" />{err("name")}</div>
            <div className="grid2">
              <div className="field">
                <label htmlFor="f-phone">Phone</label>
                <input {...a11y("phone")} type="tel" inputMode="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" placeholder="0803 123 4567" />
                {err("phone")}
                <small className="muted">We'll call or WhatsApp this number about your order.</small>
              </div>
              <div className="field">
                <label htmlFor="f-email">Email</label>
                <input {...a11y("email")} type="email" inputMode="email" value={f.email} onChange={set("email")} autoComplete="email" />
                {errors.email ? err("email") : <small className="muted">For your Paystack receipt.</small>}
              </div>
            </div>
          </fieldset>

          <fieldset className="panel">
            <legend><span>2</span>Is this a gift?</legend>
            <div className="seg" data-on={f.isGift ? "1" : "0"}>
              <button type="button" aria-pressed={!f.isGift} onClick={() => update({ isGift: false }, "recipientName", "recipientPhone")}>No, it's for me</button>
              <button type="button" aria-pressed={f.isGift} onClick={() => update({ isGift: true })}>Yes, send it to someone</button>
            </div>
            {f.isGift && (
              <div className="open" key="gift"><div>
                <div className="grid2">
                  <div className="field"><label htmlFor="f-recipientName">Recipient's name</label><input {...a11y("recipientName")} value={f.recipientName} onChange={set("recipientName")} />{err("recipientName")}</div>
                  <div className="field">
                    <label htmlFor="f-recipientPhone">Recipient's phone</label>
                    <input {...a11y("recipientPhone")} type="tel" inputMode="tel" value={f.recipientPhone} onChange={set("recipientPhone")} placeholder="0803 123 4567" />
                    {err("recipientPhone")}
                  </div>
                </div>
                <label className="check">
                  <input type="checkbox" checked={f.surprise} onChange={(e) => update({ surprise: e.target.checked })} />
                  <span>It's a surprise: call me to arrange it, not them</span>
                </label>
              </div></div>
            )}
            <div className="cardwrite">
              <div className="field">
                <label htmlFor="f-cardMessage">Message for the card <em>(optional)</em></label>
                <textarea id="f-cardMessage" rows={4} maxLength={CARD_LIMIT} value={f.cardMessage} onChange={set("cardMessage")} placeholder={copy.cardPlaceholder} />
                <small>{CARD_LIMIT - f.cardMessage.length === 1 ? "1 character left" : `${CARD_LIMIT - f.cardMessage.length} characters left`}</small>
              </div>
              <CardNote aria-hidden={true} message={f.cardMessage.trim() || "Your message appears here."} foot="How your card will read" />
            </div>
          </fieldset>

          <fieldset className="panel">
            <legend><span>3</span>Delivery</legend>
            <div className="field">
              <label htmlFor="f-zone">{f.isGift ? "Where are we delivering it to?" : "Where are we delivering to?"}</label>
              <select
                {...a11y("zone")}
                value={zone ? f.zone : ""}
                onChange={(e) => {
                  update({ zone: e.target.value }, "zone", "pin");
                  setPin(undefined); // a pin in the last place would be priced for the wrong one
                }}
              >
                <option value="" disabled>Choose a city or state</option>
                {zones.map((z) => (
                  <option key={z.code} value={z.code}>
                    {z.name}: {z.byDistance ? zoneBandRange(delivery.bands) : naira(z.fee!)}
                  </option>
                ))}
              </select>
              {err("zone")}
            </div>

            {zone && (
            <div className="open" key={zone.code}><div>
              <>
                <div className="field" id="f-pin" tabIndex={-1} aria-describedby={errors.pin ? "f-pin-err" : undefined}>
                  <span>{f.isGift ? "Where should we deliver it?" : "Where should we deliver?"}</span>
                  <p className="muted small map-help">{MAP_HAS_SEARCH ? "Search for a place near the address or tap the map, then drag the pin to the exact spot." : "Tap the map on the exact spot, then drag the pin if you need to."}{byDistance && ` In ${zone.name} we deliver within ${maxKm} km of our shop.`}</p>
                  <MapPicker
                    key={zone.code}
                    center={pin ?? (byDistance ? delivery.shop : ZONE_CENTERS[zone.code] ?? delivery.shop)}
                    fixed={byDistance ? delivery.shop : undefined}
                    radiusKm={byDistance ? maxKm : undefined}
                    pin={pin}
                    pinLabel={f.isGift ? "Here" : "You"}
                    onPin={placePin}
                  />
                  <div className="mapbar">
                    {/* A gift buyer is rarely standing at the recipient's door (or in Ife at all). */}
                    {!f.isGift && (
                      <button type="button" className={"btn btn--ghost btn--sm" + (locating ? " is-busy" : "")} onClick={useMyLocation} disabled={locating}>
                        <span className="btn__rest">Use my current location</span>
                        {locating && <span className="btn__busy"><i className="spin" />Finding you…</span>}
                      </button>
                    )}
                    {pin && (
                      outOfRange
                        ? <span className="chip-bad">{km} km away: outside {zone.name}</span>
                        : byDistance
                          ? <span className="chip-ok"><Tick />{km} km from our shop, <strong>{naira(fee!)}</strong></span>
                          : <span className="chip-ok"><Tick />Delivery to {zone.name}, <strong>{naira(fee!)}</strong></span>
                    )}
                  </div>
                  {outOfRange && (
                    <div className="out-of-range">
                      <span className="small">Choose the city or state it's in above, or <WhatsAppUs text="Hello, I'd like to arrange a delivery outside your area.">WhatsApp us to arrange it</WhatsAppUs>.</span>
                    </div>
                  )}
                  {err("pin")}
                </div>
                <div className="field">
                  <label htmlFor="f-address">Address or nearest landmark</label>
                  <textarea {...a11y("address")} rows={2} value={f.address} onChange={set("address")} placeholder="e.g. 12 Adeyemi Street, Mayfair, or the blue gate after the central mosque" />
                  {err("address")}
                </div>
              </>
            </div></div>
            )}

            <div className="field" id="f-date" tabIndex={-1}>
              <span>{isDelivery ? "Delivery date" : "Pickup date"}</span>
              <div className="days" role="radiogroup" aria-label={isDelivery ? "Delivery date" : "Pickup date"}>
                {quickDates.map((d) => (
                  <button
                    type="button"
                    key={d}
                    role="radio"
                    aria-checked={f.date === d && !showCalendar}
                    className="day"
                    onClick={() => update({ date: d, otherDate: false }, "date")}
                  >
                    <b>{dayName(d)}</b>
                    <span>{dayMonth(d)}</span>
                  </button>
                ))}
                <button
                  type="button"
                  role="radio"
                  aria-checked={showCalendar}
                  className="day"
                  onClick={() => update({ otherDate: true, date: quickDates.includes(f.date) ? "" : f.date })}
                >
                  <b>Other date</b>
                  <span>Calendar</span>
                </button>
              </div>
              {showCalendar && (
                <input
                  type="date"
                  aria-label={`Choose a ${kind} date`}
                  min={earliest}
                  max={latest}
                  value={f.date}
                  onChange={set("date")}
                />
              )}
              {errors.date ? (
                <small className="field-error" id="f-date-err">{errors.date}</small>
              ) : (
                <small className="muted">
                  {f.date
                    ? `${isDelivery ? "Delivery" : "Pickup"} on ${longDate(f.date)}.`
                    : `Any day from ${longDate(earliest)}${latest ? ` to ${longDate(latest)}` : ""}.`}
                  {delivery.noticeDays > 0 && ` We need ${delivery.noticeDays === 1 ? "a day" : `${delivery.noticeDays} days`} to bake and pack your order.`}
                </small>
              )}
            </div>
            <label className="field">
              <span>{isDelivery ? "Anything else for the rider?" : "Anything we should know?"} <em className="muted">(optional)</em></span>
              <input value={f.notes} onChange={set("notes")} placeholder={isDelivery ? "e.g. Call when you reach the junction" : "e.g. I'll come around 4pm"} />
            </label>
          </fieldset>
        </div>

        <aside className="summary" aria-label="Order summary">
          <h3>Your order</h3>
          <ul>
            {lines.map((l) => (
              <li key={l.productId + l.optionId}>
                <Frame product={l.product} option={l.option} shape="thumb" alt="" />
                <span>{l.qty} &times; {l.product.name}{l.product.options.length > 1 ? `, ${l.option.label}` : ""}</span>
                <span className="num">{naira(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="rule" />
          <div className="row"><span>Subtotal</span><span className="num">{naira(subtotal)}</span></div>
          <div className="row">
            <span>{!zone ? "Delivery" : byDistance ? (km !== undefined && !outOfRange ? `Delivery (${km} km)` : "Delivery") : `Delivery to ${zone.name}`}</span>
            <span>{!zone ? <em className="muted">Choose where</em> : fee === undefined ? <em className="muted">Place your pin</em> : outOfRange ? "Outside the area" : <span className="num">{naira(deliveryFee)}</span>}</span>
          </div>
          <div className="row row--total"><span>Total</span><span className="num">{naira(total)}</span></div>
          {formError && <p className="field-error formnote is-on" role="alert">{formError}</p>}
          {hasErrors && !formError && <p className="field-error formnote is-on" role="alert">Please check the fields marked in red.</p>}
          {API_MODE ? (
            <button className={"btn btn--primary btn--block" + (placing ? " is-busy" : "")} type="submit" id="pay-main" disabled={placing}>
              <span className="btn__rest">Pay {naira(total)}</span>
              {placing && <span className="btn__busy"><i className="spin" />Taking you to Paystack…</span>}
            </button>
          ) : (
            <button className="btn btn--primary btn--block" type="submit" id="pay-main">Pay {naira(total)}</button>
          )}
          <p className="trust"><LockIcon />Secured by Paystack</p>
          <ul className="methods" aria-label="Ways to pay">
            <li>Card</li><li>Bank transfer</li><li>USSD</li><li>OPay</li>
          </ul>
          <p className="muted small summary__help">Debited but no confirmation? Don't pay again. <WhatsAppUs text="Hello, I was debited but didn't get an order confirmation.">WhatsApp us</WhatsAppUs> and we'll sort it out.</p>
        </aside>
      </form>

      {API_MODE && paying && placed && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Payment">
          <div className="modal__box">
            <p className="small muted">Order {placed.order.ref}</p>
            <h2><Price amount={placed.order.total} /></h2>
            <p className="muted">
              The total changed since this page opened: {naira(placed.order.subtotal)} for your order
              {placed.order.fulfilment === "delivery" ? ` and ${naira(placed.order.deliveryFee)} for delivery` : ""}. This is what you'll pay on Paystack.
            </p>
            <div className="modal__actions">
              <button className="btn btn--ghost" onClick={() => setPaying(false)}>Back</button>
              {placed.paymentUrl ? (
                <a className="btn btn--primary" href={placed.paymentUrl}>Pay with Paystack</a>
              ) : (
                // Paystack didn't start when this order was placed: ask for a fresh page for the same order.
                <button className={"btn btn--primary" + (placing ? " is-busy" : "")} disabled={placing} onClick={() => void payPlaced(placed)}>
                  <span className="btn__rest">Pay with Paystack</span>
                  {placing && <span className="btn__busy"><i className="spin" />Taking you to Paystack…</span>}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {!API_MODE && paying && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Payment">
          <div className="modal__box">
            <p className="small muted">Demo payment</p>
            <h2><Price amount={total} /></h2>
            <p className="muted">On the live site this step opens Paystack's secure checkout, where your customer pays by card, transfer, USSD or OPay. Nothing is charged in this demo.</p>
            <div className="modal__actions">
              <button className="btn btn--ghost" disabled={processing} onClick={() => setPaying(false)}>Cancel</button>
              <button className={"btn btn--primary" + (processing ? " is-busy" : "")} disabled={processing} onClick={pay}><span className="btn__rest">Simulate successful payment</span>{processing && <span className="btn__busy"><i className="spin" />Confirming…</span>}</button>
            </div>
          </div>
        </div>
      )}
    </main>
    <PayBar total={total} formId="checkout-form" watchId="pay-main" busy={API_MODE ? placing : undefined} />
    </>
  );
}

function CheckoutSkeleton() {
  return (
    <main className="wrap page page--pay" aria-busy="true">
      <div className="page__head">
        <Link to="/" className="link small">Continue shopping</Link>
        <h1>Checkout</h1>
      </div>
      <div className="checkout">
        <div>
          {[2, 3, 3].map((n, i) => (
            <div className="panel" key={i}>
              <Skel w="45%" h="2rem" />
              {Array.from({ length: n }, (_, j) => (
                <Skel key={j} h={52} r={14} style={{ marginTop: "1.1rem" }} />
              ))}
            </div>
          ))}
        </div>
        <aside className="summary" aria-label="Order summary">
          <h3>Your order</h3>
          <Skel h={48} />
          <Skel h={48} />
          <button className="btn btn--primary btn--block" type="button" disabled>Pay</button>
        </aside>
      </div>
    </main>
  );
}

export function CheckoutGate() {
  const ready = useReady();
  return ready ? <Checkout /> : <CheckoutSkeleton />;
}

/** "₦1,000 to ₦3,500 by distance", for a place priced by the bands. */
function zoneBandRange(bands: { fee: number }[]): string {
  if (bands.length === 0) return "by distance";
  const fees = bands.map((b) => b.fee);
  const lo = Math.min(...fees), hi = Math.max(...fees);
  return lo === hi ? naira(lo) : `${naira(lo)} to ${naira(hi)} by distance`;
}
