import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import type { Product, ProductOption } from "../data";
import { calm } from "../fx";
import { feeRange, longDate, naira, ordersClosed } from "../format";
import { frameFor, inchesOf, photoFor, scaleOf } from "../photos";
import { copy } from "../season";
import { useStore } from "../store";
import { Tick } from "./Brand";
import { Cake } from "./Cake";
import { flyToCart } from "./cartFx";
import { Price } from "./Price";
import { useRoom, type RoomPick } from "./room";

// The lights come on once per browser session. Decided here, outside React, so StrictMode's double effect cannot spoil it.
let introPending = (() => { try { if (sessionStorage.getItem("qg.intro")) return false; sessionStorage.setItem("qg.intro", "1"); } catch { /* private window: play it */ } return true; })();

const step = (n: number) => ({ "--i": n }) as CSSProperties;

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
}

const highest = (options: ProductOption[]) => options.reduce((top, o) => (o.price > top.price ? o : top), options[0]);

/** The outline drawn on a size button: to scale for inches, a small loaf shape for a loaf. */
function outline(product: Product, o: ProductOption): CSSProperties {
  if (frameFor(product, o) === "loaf") return { width: 36, height: 20, borderRadius: 7 };
  const inches = inchesOf(o.label);
  const d = inches === undefined ? 30 : Math.min(44, Math.max(22, inches * 5));
  return { width: d, height: d };
}

/** The top of the shop: the hero and the cake room share one wall and one lamp. */
export function Entrance({ featured, loading }: { featured?: Product; loading?: boolean }) {
  const { products, delivery, addToCart } = useStore();
  const visible = products.filter((p) => p.visible);
  const hasCakes = visible.some((p) => p.category === "Cakes");
  const hasHampers = visible.some((p) => p.category !== "Cakes");

  const [optionId, setOptionId] = useState(() => (featured ? highest(featured.options).id : ""));
  const [added, setAdded] = useState(0);
  const [lastInches, setLastInches] = useState<number | undefined>(undefined);

  // If the owner edits the cake so the chosen size is gone, fall back to the highest-priced one.
  const option = featured ? (featured.options.find((o) => o.id === optionId) ?? highest(featured.options)) : undefined;
  const inches = option ? inchesOf(option.label) : undefined;

  useEffect(() => {
    if (inches !== undefined) setLastInches(inches);
  }, [inches]);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(0), 1400);
    return () => clearTimeout(t);
  }, [added]);

  const closed = ordersClosed(delivery.deadline);
  const fees = delivery.bands.map((b) => b.fee);
  const plain = !featured || !option;

  const add = (e: MouseEvent<HTMLButtonElement>) => {
    if (!featured || !option) return;
    addToCart(featured.id, option.id);
    flyToCart(e.currentTarget);
    setAdded((n) => n + 1);
  };

  const anyInches = featured ? featured.options.some((o) => inchesOf(o.label) !== undefined) : false;
  const shownInches = inches ?? lastInches ?? (featured ? inchesOf(highest(featured.options).label) : undefined);

  // The room: the lamp, the travelling cake, the dust. The hook writes inline styles only; the classes are rendered here.
  const room = useRef<HTMLElement>(null);
  const lamp = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const h1 = useRef<HTMLHeadingElement>(null);
  const heroSlot = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const cake = useRef<HTMLDivElement>(null);
  const turn = useRef<HTMLImageElement>(null);
  const dim = useRef<HTMLSpanElement>(null);
  const pick = useRef<RoomPick>({ scale: 1, loaf: false, turns: false });
  pick.current = featured && option
    ? { scale: scaleOf(featured, option), loaf: frameFor(featured, option) === "loaf", turns: photoFor(featured, option)?.topDown === true }
    : { scale: 1, loaf: false, turns: false };
  const { live, travel } = useRoom(
    { room, lamp, canvas, h1, heroSlot, slot, cake, turn, dim },
    pick,
    `${featured?.id ?? "none"}:${loading}`,
  );

  const [intro, setIntro] = useState(() => introPending && !calm());
  useEffect(() => {
    if (!intro) return;
    const t = setTimeout(() => {
      introPending = false;
      setIntro(false);
    }, 2600);
    return () => clearTimeout(t);
  }, [intro]);

  return (
    <section
      ref={room}
      className={"room entrance" + (plain ? " entrance--plain" : "") + (travel ? " is-travel" : "") + (intro ? " intro" : "")}
      id="entrance"
    >
      <div className="room__wall" />
      <div ref={lamp} className="lamp">
        <i className="lamp__glow" />
        <i className="lamp__cone" />
      </div>
      <div className="room__vig" />
      <div className="room__grain" />
      <canvas ref={canvas} className="motes" aria-hidden="true" />

      <div className={"wrap duo hero" + (plain ? " hero--plain" : "")}>
        <div className="hero__text">
          <p className="script hero__script" style={step(0)}>{copy.scriptTitle}</p>
          <h1 ref={h1} style={step(1)}>
            <span>An edible</span>
            <span>masterpiece.</span>
          </h1>
          <p className="hero__lead" style={step(2)}>{copy.lead}</p>
          <div className="hero__cta" style={step(3)}>
            {hasCakes && <button type="button" className="btn btn--primary" onClick={() => scrollToId("Cakes")}>Shop cakes</button>}
            {hasHampers && <button type="button" className="btn btn--ghost" onClick={() => scrollToId("Hampers")}>Shop hampers</button>}
          </div>
          <dl className="facts-row" style={step(4)}>
            {delivery.deadline && (
              <div>
                <dt>{closed ? "Orders closed" : "Order by"}</dt>
                <dd>{longDate(delivery.deadline)}</dd>
              </div>
            )}
            {fees.length > 0 && (
              <div>
                <dt>Delivery in Ife</dt>
                <dd className="num">{feeRange(fees).replace("–", " to ")}</dd>
              </div>
            )}
            <div>
              <dt>Pickup</dt>
              <dd>Free</dd>
            </div>
          </dl>
        </div>
        {featured && (
          <div className="hero__art" aria-hidden="true">
            <div ref={heroSlot} className="slot">
              <Cake product={featured} sizes="(min-width: 900px) 29rem, 1px" />
            </div>
          </div>
        )}
      </div>

      {featured && option && (
        <div className="wrap duo cakeroom" id="Cakes">
          <div>
            <p className="eyebrow">{copy.cakes.eyebrow}</p>
            <h2>{copy.cakes.title(featured)}</h2>
            <p className="cakeroom__sub">{copy.cakes.sub(featured)}</p>
            {featured.options.length > 1 && (
              <div
                className="opts"
                role="radiogroup"
                aria-label="Size"
                style={featured.options.length > 3 ? { gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))" } : undefined}
              >
                {featured.options.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    className="opt"
                    role="radio"
                    aria-checked={o.id === option.id}
                    onClick={() => setOptionId(o.id)}
                  >
                    <i style={outline(featured, o)} />
                    <b>{o.label}</b>
                    <span className="num">{naira(o.price)}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="buy">
              <span className="price num" aria-live="polite">
                <span key={option.id} className="price__v is-in"><Price amount={option.price} /></span>
              </span>
              <button type="button" className={"btn btn--primary" + (added ? " is-added" : "")} onClick={add} disabled={loading}>
                {added ? <>Added <Tick /></> : "Add to cart"}
              </button>
            </div>
            <p className="small muted" style={{ marginTop: "0.9rem" }}>You choose the delivery or pickup day at checkout.</p>
          </div>
          <div className="plinthcol">
            <div className="plinth" style={{ "--s": scaleOf(featured, option) } as CSSProperties}>
              {anyInches && (
                <span ref={dim} className={"dim" + (inches === undefined ? " is-off" : "")}>{shownInches} inches across</span>
              )}
              <div className="plinth__ring">
                <div ref={slot} className="plinth__slot">
                  <Cake
                    ref={cake}
                    turnRef={turn}
                    live={live}
                    product={featured}
                    option={option}
                    eager
                    sizes="(min-width: 900px) 29rem, 60vw"
                    alt={featured.name + (featured.options.length > 1 ? ", " + option.label : "")}
                  />
                </div>
              </div>
            </div>
            <div className="placard">
              <b>{featured.name}</b>
              <i>{featured.blurb}</i>
              {copy.placardLine}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
