import { CakeRoom, Entrance } from "../components/Entrance";
import { HamperCard } from "../components/HamperCard";
import { useSeen } from "../components/motion";
import { copy } from "../season";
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

      {visible.length === 0 && (
        <section className="wrap shelf"><p className="muted">Nothing on the shelf right now. Check back soon.</p></section>
      )}
    </main>
  );
}
