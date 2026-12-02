import { useState, type FormEvent } from "react";
import { messageOf } from "../../api/http";
import { Tick } from "../../components/Brand";
import { MapPicker } from "../../components/LazyMap";
import { Skel } from "../../components/Skel";
import type { DeliverySettings } from "../../data";
import { addDays, longDate, naira, todayLagos } from "../../format";
import { anyPhone, showPhone } from "../../phone";
import { useReady } from "../../loading";
import { useStore } from "../../store";

// The form starts from the settings as they are; with the API those arrive after the first render,
// so the form is drawn afresh once they're in.
export function AdminDelivery() {
  const ready = useReady("admin");
  return <SettingsForm key={ready ? "ready" : "waiting"} ready={ready} />;
}

function SettingsForm({ ready }: { ready: boolean }) {
  const { delivery, saveDelivery } = useStore();
  const [d, setD] = useState<DeliverySettings>(delivery);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Numbers as she types them; checked and stored as +234… on save.
  const [whatsapp, setWhatsapp] = useState(delivery.contact.whatsapp ? showPhone(delivery.contact.whatsapp) : "");
  const [phone, setPhone] = useState(delivery.contact.phone ? showPhone(delivery.contact.phone) : "");
  const [instagram, setInstagram] = useState(delivery.contact.instagram ?? "");
  const [tiktok, setTiktok] = useState(delivery.contact.tiktok ?? "");

  const edit = (patch: Partial<DeliverySettings>) => {
    setD({ ...d, ...patch });
    setSaved(false);
  };
  const setBand = (i: number, patch: Partial<DeliverySettings["bands"][number]>) =>
    edit({ bands: d.bands.map((b, n) => (n === i ? { ...b, ...patch } : b)) });
  const setZone = (i: number, patch: Partial<DeliverySettings["zones"][number]>) =>
    edit({ zones: d.zones.map((z, n) => (n === i ? { ...z, ...patch } : z)) });
  const distanceZones = d.zones.filter((z) => z.byDistance).map((z) => z.name.trim()).filter(Boolean);

  const sortedBands = [...d.bands].sort((a, b) => a.upToKm - b.upToKm);
  const maxKm = sortedBands.length ? sortedBands[sortedBands.length - 1].upToKm : 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!d.zones.length) return setError("Add at least one place you deliver to.");
    if (d.zones.some((z) => !z.name.trim())) return setError("Every delivery place needs a name.");
    if (new Set(d.zones.map((z) => z.name.trim().toLowerCase())).size !== d.zones.length) return setError("Two delivery places have the same name.");
    if (d.zones.some((z) => !z.byDistance && z.fee !== undefined && !(z.fee >= 0))) return setError("Delivery fees can't be negative.");
    if (distanceZones.length && !d.bands.length) return setError("Add at least one distance band for the places priced by distance.");
    if (d.bands.some((b) => !(b.upToKm > 0))) return setError("Every band needs a distance above 0 km.");
    if (new Set(d.bands.map((b) => b.upToKm)).size !== d.bands.length) return setError("Two bands have the same distance.");
    if (!Number.isInteger(d.noticeDays) || d.noticeDays < 0 || d.noticeDays > 60) return setError("Notice needed must be a whole number of days, from 0 to 60.");
    if (d.lastDate && d.deadline && d.lastDate < d.deadline) return setError("The last delivery day is before the last day to order.");
    const wa = whatsapp.trim() ? anyPhone(whatsapp) : undefined;
    if (wa === null) return setError("Check the WhatsApp number, e.g. 0803 123 4567.");
    const tel = phone.trim() ? anyPhone(phone) : undefined;
    if (tel === null) return setError("Check the phone number, e.g. 0803 123 4567.");
    // Accept "@name", "name" or a pasted profile link.
    // Instagram: one or more, separated by commas. TikTok: one.
    const handle = (raw: string, site: RegExp) => raw.trim().replace(site, "").replace(/^@/, "").replace(/[/?].*$/, "");
    const ig = instagram.split(/[,\s]+/).map((h) => handle(h, /^(https?:\/\/)?(www\.)?instagram\.com\//i)).filter(Boolean).join(", ") || undefined;
    const tt = handle(tiktok, /^(https?:\/\/)?(www\.)?tiktok\.com\//i) || undefined;
    setError("");
    const clean: DeliverySettings = {
      ...d, bands: sortedBands, deadline: d.deadline || undefined, lastDate: d.lastDate || undefined,
      zones: d.zones.map((z) => ({ ...z, name: z.name.trim(), fee: z.byDistance ? undefined : z.fee })),
      contact: { whatsapp: wa, phone: tel, instagram: ig, tiktok: tt },
    };
    setSaving(true);
    try {
      // With the API this is the settings as the server saved them (it tidies phones and the Instagram handle).
      const stored = await saveDelivery(clean);
      setD(stored);
      setWhatsapp(stored.contact.whatsapp ? showPhone(stored.contact.whatsapp) : "");
      setPhone(stored.contact.phone ? showPhone(stored.contact.phone) : "");
      setInstagram(stored.contact.instagram ?? "");
      setTiktok(stored.contact.tiktok ?? "");
      setSaved(true);
    } catch (x) {
      setError(messageOf(x));
    }
    setSaving(false);
  };

  return (
    <form onSubmit={submit}>
      <div className="page__head page__head--bar">
        <h1>Settings</h1>
        <div className="page__actions">
          {saved && <span className="saved"><Tick /> Saved</span>}
          <button className={"btn btn--primary" + (saving ? " is-busy" : "")} type="submit" disabled={!ready || saving}>
            <span className="btn__rest">Save changes</span>
            {saving && <span className="btn__busy"><i className="spin" />Saving…</span>}
          </button>
        </div>
      </div>
      {error && <p className="panel settings-error" role="alert">{error}</p>}

      {!ready ? (
        <div className="delivery-grid" aria-busy="true">
          {[0, 1].map((n) => (
            <section key={n} className="panel">
              <Skel w="40%" h="1em" />
              <div className="skel-stack">
                {[0, 1, 2].map((m) => <Skel key={m} h={52} r={14} />)}
              </div>
            </section>
          ))}
        </div>
      ) : (
      <div className="delivery-grid">
        <div>
        <section className="panel">
          <h2>Your shop</h2>
          <p className="muted small">Distance fees are worked out from here. Drag the pin, or tap the map, to put it exactly on your shop.</p>
          <MapPicker center={d.shop} pin={d.shop} pinLabel="Shop" radiusKm={maxKm} onPin={(p) => edit({ shop: p })} />
          <p className="muted small map-coords">{d.shop.lat.toFixed(5)}, {d.shop.lng.toFixed(5)}</p>
          <div className="field">
            <label htmlFor="s-pickup">Shop address (shown under "Find us")</label>
            <textarea id="s-pickup" rows={2} value={d.pickupAddress} onChange={(e) => edit({ pickupAddress: e.target.value })} />
          </div>
        </section>

        <section className="panel">
          <h2>Contact</h2>
          <p className="muted small">Shown on the shop, on order confirmations and on the WhatsApp buttons.</p>
          <div className="field">
            <label htmlFor="s-whatsapp">WhatsApp number for orders</label>
            <input id="s-whatsapp" type="tel" inputMode="tel" value={whatsapp} onChange={(e) => { setWhatsapp(e.target.value); setSaved(false); }} placeholder="0803 123 4567" />
          </div>
          <div className="field">
            <label htmlFor="s-phone">Number for calls <em>(if different)</em></label>
            <input id="s-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setSaved(false); }} placeholder="0803 123 4567" />
          </div>
          <div className="field">
            <label htmlFor="s-instagram">Instagram <em>(separate two with a comma)</em></label>
            <input id="s-instagram" value={instagram} onChange={(e) => { setInstagram(e.target.value); setSaved(false); }} placeholder="@queensgallery_cake, @queensgallery_dine" />
          </div>
          <div className="field">
            <label htmlFor="s-tiktok">TikTok</label>
            <input id="s-tiktok" value={tiktok} onChange={(e) => { setTiktok(e.target.value); setSaved(false); }} placeholder="@queensgallery_dine" />
          </div>
        </section>
        </div>

        <div>
          <section className="panel zones">
            <h2>Places we deliver to</h2>
            <p className="muted small">Customers choose one of these at checkout. Leave a fee empty to hide that place until you know its price.</p>
            <div className="bands">
              <div className="bands__head"><span>Place</span><span>Fee</span><span /></div>
              {d.zones.map((z, i) => (
                <div key={i} className="band-row">
                  <input value={z.name} onChange={(e) => setZone(i, { name: e.target.value })} aria-label="Place" placeholder="e.g. Abuja" />
                  {z.byDistance ? (
                    <span className="by-distance">By distance, below</span>
                  ) : (
                    <div className="money"><span>&#8358;</span><input type="number" min={0} step={500} value={z.fee ?? ""} placeholder="Not yet" onChange={(e) => setZone(i, { fee: e.target.value === "" ? undefined : Number(e.target.value) })} aria-label={`Fee for ${z.name || "this place"}`} /></div>
                  )}
                  <button type="button" className="icon-btn" aria-label={`Remove ${z.name || "this place"}`} onClick={() => edit({ zones: d.zones.filter((_, n) => n !== i) })}>&times;</button>
                </div>
              ))}
            </div>
            <button type="button" className="link small" onClick={() => edit({ zones: [...d.zones, { code: "", name: "", byDistance: false }] })}>+ Add a place</button>
            <p className="band-summary small">
              {d.zones.filter((z) => z.byDistance || z.fee !== undefined).length === 0
                ? "No place has a fee yet, so customers can't check out."
                : `Customers can choose ${d.zones.filter((z) => z.byDistance || z.fee !== undefined).map((z) => z.name.trim() || "a new place").join(", ")}.`}
              {d.zones.some((z) => !z.byDistance && z.fee === undefined) && ` Hidden until you set a fee: ${d.zones.filter((z) => !z.byDistance && z.fee === undefined).map((z) => z.name.trim() || "a new place").join(", ")}.`}
            </p>
          </section>

          <section className="panel">
            <h2>{distanceZones.length ? `${distanceZones.join(", ")}: fees by distance` : "Fees by distance"}</h2>
            <p className="muted small">Distance is measured in a straight line from the shop to the customer's pin. Anything beyond the last band is outside {distanceZones.length ? distanceZones.join(", ") : "the area"}.</p>
            <div className="bands">
              <div className="bands__head"><span>Up to</span><span>Fee</span><span /></div>
              {d.bands.map((b, i) => (
                <div key={i} className="band-row">
                  <div className="unit"><input type="number" min={0.5} step={0.5} value={b.upToKm} onChange={(e) => setBand(i, { upToKm: Number(e.target.value) })} aria-label="Up to km" /><span>km</span></div>
                  <div className="money"><span>&#8358;</span><input type="number" min={0} step={100} value={b.fee} onChange={(e) => setBand(i, { fee: Number(e.target.value) })} aria-label="Fee" /></div>
                  <button type="button" className="icon-btn" aria-label="Remove band" onClick={() => edit({ bands: d.bands.filter((_, n) => n !== i) })}>&times;</button>
                </div>
              ))}
            </div>
            <button type="button" className="link small" onClick={() => edit({ bands: [...d.bands, { upToKm: maxKm + 5, fee: (sortedBands[sortedBands.length - 1]?.fee ?? 1000) + 1000 }] })}>+ Add a band</button>
            {sortedBands.length > 0 && (
              <p className="band-summary small">
                Customers pay {sortedBands.map((b, i) => `${naira(b.fee)} ${i === 0 ? "within" : "up to"} ${b.upToKm} km`).join(", ")}. Beyond {maxKm} km they choose another place.
              </p>
            )}
          </section>

          <section className="panel">
            <h2>Dates</h2>
            <p className="muted small">Customers choose any delivery day on a calendar. You don't need to list dates.</p>
            <div className="field">
              <label htmlFor="s-notice">Notice needed</label>
              <div className="unit unit--days">
                <input id="s-notice" type="number" min={0} max={60} step={1} value={d.noticeDays} onChange={(e) => edit({ noticeDays: Number(e.target.value) })} />
                <span>{d.noticeDays === 1 ? "day" : "days"}</span>
              </div>
              <small>
                {d.noticeDays === 0
                  ? "Customers can choose today or any later day."
                  : `Ordering today, the earliest a customer can choose is ${longDate(addDays(todayLagos(), d.noticeDays))}.`}
              </small>
            </div>
            <div className="field">
              <label htmlFor="s-deadline">Last day to order <em>(optional)</em></label>
              <div className="add-date">
                <input id="s-deadline" type="date" value={d.deadline ?? ""} onChange={(e) => edit({ deadline: e.target.value || undefined })} />
                {d.deadline && <button type="button" className="btn btn--ghost btn--sm" onClick={() => edit({ deadline: undefined })}>Clear</button>}
              </div>
              <small>
                {d.deadline ? `The shop stops taking orders after ${longDate(d.deadline)}.` : "No closing date: the shop keeps taking orders."}
              </small>
            </div>
            <div className="field">
              <label htmlFor="s-lastdate">Last delivery day <em>(optional)</em></label>
              <div className="add-date">
                <input id="s-lastdate" type="date" value={d.lastDate ?? ""} onChange={(e) => edit({ lastDate: e.target.value || undefined })} />
                {d.lastDate && <button type="button" className="btn btn--ghost btn--sm" onClick={() => edit({ lastDate: undefined })}>Clear</button>}
              </div>
              <small>
                {d.lastDate ? `Customers can't choose a date after ${longDate(d.lastDate)}.` : "No limit: customers can choose any later date."}
              </small>
            </div>
          </section>
        </div>
      </div>
      )}
    </form>
  );
}
