import { WhatsAppIcon } from "../components/Brand";
import { CardNote } from "../components/CardNote";
import { WhatsAppUs } from "../components/Contact";
import { CakeRoom, Entrance } from "../components/Entrance";
import { usePhoto } from "../components/Frame";
import { HamperCard } from "../components/HamperCard";
import { useSeen } from "../components/motion";
import { calm } from "../fx";
import { YEAR_ROUND } from "../photos";
import { copy, SHOW_YEAR_ROUND } from "../season";
import { useStore } from "../store";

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

/** The gift section. Its two refs live here so each element exists when useSeen runs. */
function GiftSection({ target }: { target: string }) {
  const copyRef = useSeen<HTMLDivElement>();
  const msgRef = useSeen<HTMLParagraphElement>();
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
        <div className="gift__art">
          <CardNote
            msgRef={msgRef}
            msgClassName="write"
            style={{ "--tilt": "-5deg" } as React.CSSProperties}
            message="Merry Christmas, Mummy. With love from all of us in Lagos."
            foot="Your message, on a card in the box"
          />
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
        {status !== "off" && (
          <img ref={imgRef} src={tile.photo} alt={tile.alt} loading="lazy" decoding="async" width="360" height="360" onLoad={onLoad} onError={onError} />
        )}
      </div>
      <figcaption><b>{tile.title}</b><span>{tile.sub}</span></figcaption>
    </figure>
  );
}

export function Shop() {
  const { products } = useStore();
  const visible = products.filter((p) => p.visible);
  const cakes = visible.filter((p) => p.category === "Cakes");
  const featured = cakes[0];
  const moreCakes = cakes.slice(1);
  const hampers = visible.filter((p) => p.category !== "Cakes");

  return (
    <main>
      <Entrance featured={featured} loading={false} />

      <section className="steps" aria-label="How ordering works">
        <ol className="wrap">
          <li><span className="steps__n">1</span><p><b>Choose</b>a cake or hamper</p></li>
          <li><span className="steps__n">2</span><p><b>Pay securely</b>by card, transfer or OPay</p></li>
          <li><span className="steps__n">3</span><p><b>We bake and deliver</b>on the day you pick</p></li>
        </ol>
      </section>

      {moreCakes.length > 0 && (
        <section className="room room--2 sec">
          <div className="room__wall" />
          <div className="room__vig" />
          {moreCakes.map((p) => <CakeRoom key={p.id} product={p} plain />)}
        </section>
      )}

      {hampers.length > 0 && (
        <section className="room room--2 sec" id="Hampers">
          <div className="room__wall" />
          <div className="room__vig" />
          <div className="wrap">
            <SectionHead eyebrow={copy.hampers.eyebrow} title={copy.hampers.title} sub={copy.hampers.sub} />
            <div className="hampers">{hampers.map((p) => <HamperCard key={p.id} product={p} />)}</div>
          </div>
        </section>
      )}

      {hampers.length > 0 && (
        <section className="bulk pat">
          <div className="wrap bulk__in">
            <h3>Ordering five or more for your office, church or department?</h3>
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

      {visible.length === 0 && (
        <section className="wrap shelf"><p className="muted">Nothing on the shelf right now. Check back soon.</p></section>
      )}
    </main>
  );
}
