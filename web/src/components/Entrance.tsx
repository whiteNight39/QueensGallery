import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from "react";
import { deliveryPlaces, type Product, type ProductOption } from "../data";
import { calm } from "../fx";
import { feeRange, longDate, naira, ordersClosed } from "../format";
import { frameFor, inchesOf, photoFor, scaleOf } from "../photos";
import { copy } from "../season";
import { useStore } from "../store";
import { Xmas } from "../xmas";
import { Tick } from "./Brand";
import { Cake } from "./Cake";
import { flyToCart } from "./cartFx";
import { Price } from "./Price";
import { Skel } from "./Skel";
import { useRoom, type RoomPick, type RoomRefs } from "./room";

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

/** One cake on its plinth: size picker, price, "Add to cart". The entrance drives its cake with `refs`; other cakes just scale. */
export function CakeRoom({ product, id, eager, live, plain, refs, onPick, decor }: {
  product: Product;
  id?: string;
  eager?: boolean;
  live?: boolean;      // the room is driving this cake
  plain?: boolean;     // heading is the product's name and the sub-line its blurb (cakes after the first)
  refs?: Pick<RoomRefs, "slot" | "cake" | "turn" | "dim">;
  onPick?: (p: RoomPick) => void;
  decor?: ReactNode;    // seasonal dressing round the plinth, drawn behind the cake
}) {
  const { addToCart } = useStore();
  const [optionId, setOptionId] = useState(() => highest(product.options).id);
  const [added, setAdded] = useState(0);
  const [rolled, setRolled] = useState(false); // the price rolls in on a size change only, not when the page first shows it
  const [lastInches, setLastInches] = useState<number | undefined>(undefined);

  // If the owner edits the cake so the chosen size is gone, fall back to the highest-priced one.
  const option = product.options.find((o) => o.id === optionId) ?? highest(product.options);
  const inches = inchesOf(option.label);

  useEffect(() => {
    if (inches !== undefined) setLastInches(inches);
  }, [inches]);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(0), 1400);
    return () => clearTimeout(t);
  }, [added]);

  const add = (e: MouseEvent<HTMLButtonElement>) => {
    addToCart(product.id, option.id);
    flyToCart(e.currentTarget, photoFor(product, option)?.src);
    setAdded((n) => n + 1);
  };

  // The room reads the current pick every frame, so report it on every render.
  onPick?.({ scale: scaleOf(product, option), loaf: frameFor(product, option) === "loaf", turns: photoFor(product, option)?.topDown === true });

  const anyInches = product.options.some((o) => inchesOf(o.label) !== undefined);
  const shownInches = inches ?? lastInches ?? product.options.map((o) => inchesOf(o.label)).find((n) => n !== undefined);

  return (
    <div className="wrap duo cakeroom" id={id}>
      <div>
        <p className="eyebrow">{copy.cakes.eyebrow}</p>
        <h2>{plain ? product.name : copy.cakes.title(product)}</h2>
        <p className="cakeroom__sub">{plain ? product.blurb : copy.cakes.sub(product)}</p>
        {product.options.length > 1 && (
          <div
            className="opts"
            role="radiogroup"
            aria-label="Size"
            style={product.options.length > 3 ? { gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))" } : undefined}
          >
            {product.options.map((o) => (
              <button
                key={o.id}
                type="button"
                className="opt"
                role="radio"
                aria-checked={o.id === option.id}
                onClick={() => { if (o.id === option.id) return; setOptionId(o.id); setRolled(true); }}
              >
                <i style={outline(product, o)} />
                <b>{o.label}</b>
                <span className="num">{naira(o.price)}</span>
              </button>
            ))}
          </div>
        )}
        <div className="buy">
          <span className="price num" aria-live="polite">
            <span key={option.id} className={"price__v" + (rolled ? " is-in" : "")}><Price amount={option.price} /></span>
          </span>
          <button type="button" className={"btn btn--primary" + (added ? " is-added" : "")} onClick={add}>
            {added ? <>Added <Tick /></> : "Add to cart"}
          </button>
        </div>
        <p className="small muted" style={{ marginTop: "0.9rem" }}>You choose the delivery day at checkout.</p>
      </div>
      <div className="plinthcol">
        <div className="plinth" style={{ "--s": scaleOf(product, option) } as CSSProperties}>
          {decor}
          {anyInches && shownInches !== undefined && (
            <span ref={refs?.dim as RefObject<HTMLSpanElement> | undefined} className={"dim" + (inches === undefined ? " is-off" : "")}>{shownInches} inches across</span>
          )}
          <div className="plinth__ring">
            <div ref={refs?.slot as RefObject<HTMLDivElement> | undefined} className="plinth__slot">
              <Cake
                ref={refs?.cake as RefObject<HTMLDivElement> | undefined}
                turnRef={refs?.turn}
                live={live}
                product={product}
                option={option}
                eager={eager}
                sizes="(min-width: 900px) 29rem, 60vw"
                alt={product.name + (product.options.length > 1 ? ", " + option.label : "")}
              />
            </div>
          </div>
        </div>
        <div className="placard">
          <b>{product.name}</b>
          <i>{product.blurb}</i>
          {copy.placardLine}
        </div>
      </div>
    </div>
  );
}

// A heading line of grey: the bar is 0.72em tall inside a 1em line, so it takes the room a line of text takes.
const LINE: CSSProperties = { borderBlock: "0.14em solid transparent", backgroundClip: "padding-box" };

/** The cake room while the catalogue loads: same grid and sizes as CakeRoom, grey shapes where the data goes. */
function CakeRoomSkeleton() {
  return (
    <div className="wrap duo cakeroom" id="Cakes">
      <div>
        <p className="eyebrow">{copy.cakes.eyebrow}</p>
        <h2>
          <Skel w="80%" h="1em" style={LINE} />
          <Skel w="55%" h="1em" className="skel--l2" style={LINE} />
        </h2>
        <p className="cakeroom__sub" aria-hidden="true">
          <span style={{ display: "grid", gap: "0.65em", paddingBlock: "0.325em" }}>
            <Skel w="92%" h="0.9em" />
            <Skel w="70%" h="0.9em" />
          </span>
        </p>
        <div className="opts">
          {[0, 1, 2].map((i) => <Skel key={i} h={129} r={18} />)}
        </div>
        <div className="buy">
          <span className="price num"><Skel w="3.8em" h="1.05em" /></span>
          <button type="button" className="btn btn--primary" disabled>Add to cart</button>
        </div>
        <p className="small muted" style={{ marginTop: "0.9rem" }}>You choose the delivery day at checkout.</p>
      </div>
      <div className="plinthcol">
        <div className="plinth">
          <div className="plinth__ring">
            <div className="plinth__slot">
              <Cake sizes="1px" />
            </div>
          </div>
        </div>
        {/* No placard yet: an invisible one of the real size keeps the room height, so nothing below moves. */}
        <div className="placard" aria-hidden="true" style={{ visibility: "hidden", height: 106.4 }} />
      </div>
    </div>
  );
}

/** The top of the shop: the hero and the cake room share one wall and one lamp. */
export function Entrance({ featured, loading }: { featured?: Product; loading?: boolean }) {
  const { products, delivery } = useStore();
  const visible = products.filter((p) => p.visible);
  const hasCakes = visible.some((p) => p.category === "Cakes");
  const hasHampers = visible.some((p) => p.category !== "Cakes");

  const closed = ordersClosed(delivery.deadline);
  const fees = delivery.bands.map((b) => b.fee);
  const places = deliveryPlaces(delivery);
  const plain = !featured && !loading;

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
  if (!featured) pick.current = { scale: 1, loaf: false, turns: false };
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
      <div className="room__wall" aria-hidden="true" />
      <div ref={lamp} className="lamp" aria-hidden="true">
        <i className="lamp__glow" />
        <i className="lamp__cone" />
      </div>
      <div className="room__vig" aria-hidden="true" />
      <div className="room__grain" aria-hidden="true" />
      <canvas ref={canvas} className="motes" aria-hidden="true" />
      <Xmas part="hero" />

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
                <dd>{loading ? <Skel w={90} h="1.1em" style={{ marginBlock: "0.225em" }} /> : longDate(delivery.deadline)}</dd>
              </div>
            )}
            {fees.length > 0 && (
              <div>
                <dt>Delivery in Ife</dt>
                <dd className="num">{loading ? <Skel w={90} h="1.1em" style={{ marginBlock: "0.225em" }} /> : feeRange(fees).replace("–", " to ")}</dd>
              </div>
            )}
            <div>
              <dt>We deliver to</dt>
              <dd>{loading ? <Skel w={90} h="1.1em" style={{ marginBlock: "0.225em" }} /> : places.length > 1 ? `${places.length} cities & states` : places[0] ?? "Ile-Ife"}</dd>
            </div>
          </dl>
        </div>
        {(featured || loading) && (
          <div className="hero__art" aria-hidden="true">
            <div ref={featured ? heroSlot : undefined} className="slot">
              <Cake product={featured} sizes="(min-width: 900px) 29rem, 1px" />
            </div>
          </div>
        )}
        {featured && <Xmas part="tree" />}
      </div>

      {loading && !featured && <CakeRoomSkeleton />}
      {featured && (
        <CakeRoom
          product={featured}
          id="Cakes"
          eager
          live={live}
          refs={{ slot, cake, turn, dim }}
          onPick={(p) => { pick.current = p; }}
          decor={<Xmas part="plinth" />}
        />
      )}
    </section>
  );
}
