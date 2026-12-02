import { Logomark, WhatsAppIcon } from "../components/Brand";
import { CardNote } from "../components/CardNote";
import { WhatsAppUs } from "../components/Contact";
import { CakeRoom, Entrance } from "../components/Entrance";
import { usePhoto } from "../components/Frame";
import { HamperCard, HamperSkeleton } from "../components/HamperCard";
import { useSeen } from "../components/motion";
import { calm } from "../fx";
import { mapsLink } from "../geo";
import { showPhone } from "../phone";
import { YEAR_ROUND } from "../photos";
import { copy, SHOW_YEAR_ROUND } from "../season";
import { useReady } from "../loading";
import { useStore } from "../store";
import { deliveryPlaces, instagramHandles, placesPhrase } from "../data";
import { Xmas } from "../xmas";

/** A section's eyebrow, heading and line. Calls useSeen itself so its element exists when the effect runs. */
function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub: string }) {
  const ref = useSeen<HTMLDivElement>();
  return (
    <div ref={ref} className="sec__head rise">
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      <p>{sub}</p>
    </div>
  );
}

/**
 * The gift section. Its two refs live here so each element exists when useSeen runs.
 * The card is watched, not its message, as in the mock: Chrome counts the message's own clip-path,
 * so a hidden message never counts as in view and would never be written.
 */
function GiftSection({ target }: { target: string }) {
  const copyRef = useSeen<HTMLDivElement>();
  const artRef = useSeen<HTMLDivElement>();
  return (
    <section className="sec giftroom pat">
      <div className="wrap gift">
        <div ref={copyRef} className="gift__copy rise">
          <p className="eyebrow">Gifts</p>
          <h2 style={{ marginTop: "0.6rem" }}>Sending it to someone? We write the card.</h2>
          <p>Tell us who it is for and what to say. We deliver it to their door. If it is a surprise, we call you to arrange it, not them.</p>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => document.getElementById(target)?.scrollIntoView({ behavior: calm() ? "auto" : "smooth" })}
          >
            Choose a gift
          </button>
        </div>
        <div ref={artRef} className="gift__art">
          <CardNote
            msgClassName="write"
            style={{ "--tilt": "-5deg" } as React.CSSProperties}
            message="Merry Christmas, Mummy. With love from all of us in Lagos."
            foot="Your message, on a card in the box"
          >
            <Xmas part="holly" />
          </CardNote>
        </div>
      </div>
    </section>
  );
}

function YearTile({ tile, index }: { tile: (typeof YEAR_ROUND)[number]; index: number }) {
  const ref = useSeen<HTMLElement>();
  const { status, ref: imgRef, onLoad, onError } = usePhoto(tile.photo);
  const cls = ["tondo", "ph", status === "in" ? "is-in" : status === "off" ? "is-off" : ""].filter(Boolean).join(" ");
  return (
    <figure ref={ref} className="rise" style={{ "--i": index } as React.CSSProperties}>
      <div className={cls}>
        {status === "off" && (
          <div className="frame__blank pat">
            <Logomark />
          </div>
        )}
        {status !== "off" && (
          <img ref={imgRef} src={tile.photo} alt={tile.alt} loading="lazy" decoding="async" width="360" height="360" onLoad={onLoad} onError={onError} />
        )}
      </div>
      <figcaption><b>{tile.title}</b><span>{tile.sub}</span></figcaption>
    </figure>
  );
}

/** Find us: the kitchen, WhatsApp, phone, Instagram and TikTok. A row with no value is not drawn. */
function FindUs() {
  const { delivery } = useStore();
  const { whatsapp, phone, tiktok } = delivery.contact;
  const instagram = instagramHandles(delivery.contact);
  const places = placesPhrase(deliveryPlaces(delivery));
  return (
    <section className="sec find pat" id="find">
      <div className="wrap find__in">
        <div>
          <h2>Find us in Ile-Ife</h2>
          <p>
            {places ? `We bake in Ile-Ife and deliver to ${places}.` : "We bake in Ile-Ife."} Everything is baked to order, so tell us your day at checkout.
          </p>
        </div>
        <dl className="find__list">
          {delivery.pickupAddress && (
            <div>
              <dt>Our kitchen</dt>
              <dd>
                {delivery.pickupAddress}
                <a href={mapsLink(delivery.shop)} target="_blank" rel="noreferrer">Open in Google Maps</a>
              </dd>
            </div>
          )}
          {whatsapp && (
            <div>
              <dt>WhatsApp</dt>
              <dd className="num"><WhatsAppUs>{showPhone(whatsapp)}</WhatsAppUs></dd>
            </div>
          )}
          {phone && (
            <div>
              <dt>Call</dt>
              <dd className="num"><a href={`tel:${phone}`}>{showPhone(phone)}</a></dd>
            </div>
          )}
          {instagram.length > 0 && (
            <div>
              <dt>Instagram</dt>
              <dd className="find__handles">
                {instagram.map((h) => <a key={h} href={`https://instagram.com/${h}`} target="_blank" rel="noreferrer">@{h}</a>)}
              </dd>
            </div>
          )}
          {tiktok && (
            <div>
              <dt>TikTok</dt>
              <dd><a href={`https://www.tiktok.com/@${tiktok}`} target="_blank" rel="noreferrer">@{tiktok}</a></dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}

/** How ordering works. Fixed text, so it shows while the catalogue loads too. */
function Steps() {
  return (
    <section className="steps" aria-label="How ordering works">
      <ol className="wrap">
        <li><span className="steps__n">1</span><p><b>Choose</b>a cake or hamper</p></li>
        <li><span className="steps__n">2</span><p><b>Pay securely</b>by card, transfer or OPay</p></li>
        <li><span className="steps__n">3</span><p><b>We bake and deliver</b>on the day you pick</p></li>
      </ol>
    </section>
  );
}

/** The shop while the catalogue loads: real text where it is fixed, grey shapes where data goes, nothing below the hampers. */
function ShopSkeleton() {
  return (
    <main aria-busy="true">
      <Entrance loading />
      <Steps />
      <section className="room room--2 sec" id="Hampers">
        <div className="room__wall" aria-hidden="true" />
        <div className="room__vig" aria-hidden="true" />
        <div className="wrap">
          <SectionHead eyebrow={copy.hampers.eyebrow} title={copy.hampers.title} sub={copy.hampers.sub} />
          <div className="hampers"><HamperSkeleton /><HamperSkeleton /></div>
        </div>
      </section>
    </main>
  );
}

export function Shop() {
  const ready = useReady();
  const { products } = useStore();
  const visible = products.filter((p) => p.visible);
  const cakes = visible.filter((p) => p.category === "Cakes");
  const featured = cakes[0];
  const moreCakes = cakes.slice(1);
  const hampers = visible.filter((p) => p.category !== "Cakes");

  if (!ready) return <ShopSkeleton />;

  return (
    <main>
      <Entrance featured={featured} />

      <Steps />

      {moreCakes.length > 0 && (
        <section className="room room--2 sec">
          <div className="room__wall" aria-hidden="true" />
          <div className="room__vig" aria-hidden="true" />
          {moreCakes.map((p) => <CakeRoom key={p.id} product={p} plain />)}
        </section>
      )}

      {hampers.length > 0 && (
        <section className="room room--2 sec" id="Hampers">
          <div className="room__wall" aria-hidden="true" />
          <div className="room__vig" aria-hidden="true" />
          <Xmas part="hampers" />
          <div className="wrap">
            <SectionHead eyebrow={copy.hampers.eyebrow} title={copy.hampers.title} sub={copy.hampers.sub} />
            <div className="hampers">{hampers.map((p) => <HamperCard key={p.id} product={p} />)}</div>
          </div>
        </section>
      )}

      {hampers.length > 0 && (
        <section className="bulk pat">
          <div className="wrap bulk__in">
            <h3>Ordering five or more for your team, office, church or department?</h3>
            <WhatsAppUs text="Hello, I'd like to order hampers in bulk." className="btn btn--maroon">
              <WhatsAppIcon />WhatsApp us for bulk orders
            </WhatsAppUs>
          </div>
        </section>
      )}

      {visible.length > 0 && <GiftSection target={hampers.length > 0 ? "Hampers" : "Cakes"} />}

      {SHOW_YEAR_ROUND && (
        <section className="sec">
          <div className="wrap">
            <SectionHead
              eyebrow="The permanent collection"
              title="In the kitchen all year"
              sub="Breakfasts, small chops, cakes and desserts. These are not in the online shop yet, so order them on WhatsApp."
            />
            <div className="year">{YEAR_ROUND.map((t, i) => <YearTile key={t.title} tile={t} index={i} />)}</div>
            <div className="year__cta">
              <WhatsAppUs text="Hello, I'd like to ask about your menu." className="btn btn--ghost">
                <WhatsAppIcon />Ask on WhatsApp
              </WhatsAppUs>
            </div>
          </div>
        </section>
      )}

      <FindUs />

      {visible.length === 0 && (
        <section className="sec wrap"><p className="muted">Nothing on the shelf right now. Check back soon.</p></section>
      )}
    </main>
  );
}
