import { useEffect, useId, useState, type MouseEvent } from "react";
import type { Product, ProductOption } from "../data";
import { naira } from "../format";
import { photoFor } from "../photos";
import { useStore } from "../store";
import { Tick } from "./Brand";
import { flyToCart } from "./cartFx";
import { Frame } from "./Frame";
import { useSeen } from "./motion";
import { Price } from "./Price";
import { Skel } from "./Skel";
import { Xmas } from "../xmas";

const PEEK = 5;

const highest = (options: ProductOption[]) => options.reduce((top, o) => (o.price > top.price ? o : top), options[0]);

/** One hamper, hung in an arch under its own picture light. */
export function HamperCard({ product }: { product: Product }) {
  const { addToCart } = useStore();
  const ref = useSeen<HTMLElement>();
  const listId = useId();
  const [optionId, setOptionId] = useState(() => highest(product.options).id);
  const [added, setAdded] = useState(0);
  const [rolled, setRolled] = useState(false); // the price rolls in on a size change only, not when the page first shows it
  const [open, setOpen] = useState(false);

  // If the owner edits the hamper so the chosen size is gone, fall back to the highest-priced one.
  const option = product.options.find((o) => o.id === optionId) ?? highest(product.options);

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

  const contents = product.contents;
  const more = contents ? contents.length - PEEK : 0;

  return (
    <article ref={ref} className="hamper rise">
      <div className="exhibit">
        <i className="piclight" aria-hidden="true" />
        <Frame product={product} option={option} shape="arch" className="arch" sizes="(min-width: 900px) 24rem, 64vw">
          <i className="arch__beam" aria-hidden="true" />
        </Frame>
        <Xmas part="bow" />
        {contents && <span className="tag">{contents.length} items inside</span>}
      </div>
      <div className="hamper__body">
        <h3>{product.name}</h3>
        <p>{product.blurb}</p>

        {contents && (
          // Buyers compare hampers by what's in them, so the first few show without a tap.
          <p className="hamper__inside">
            {more > 0 ? `${contents.slice(0, PEEK).join(", ")} and ${more} more.` : `${contents.join(", ")}.`}
          </p>
        )}
        {contents && more > 0 && (
          <>
            <div>
              <button type="button" className="link" aria-expanded={open} aria-controls={listId} onClick={() => setOpen((o) => !o)}>
                {open ? "Hide the list" : `See all ${contents.length} items`}
              </button>
            </div>
            <div id={listId} className={"inside" + (open ? " is-open" : "")}>
              <div>
                <ul>{contents.map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
            </div>
          </>
        )}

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
      </div>
    </article>
  );
}

/** A hamper row while the catalogue loads: the same grid as HamperCard, grey shapes in place of the arch and text. */
export function HamperSkeleton() {
  return (
    <article className="hamper">
      <div className="exhibit">
        <Skel h="auto" style={{ aspectRatio: "4 / 5", borderRadius: "999px 999px 18px 18px" }} />
      </div>
      <div className="hamper__body">
        <Skel w="55%" h="2rem" />
        <Skel w="90%" h="1em" style={{ marginTop: "0.6rem" }} />
        <Skel w="70%" h="1em" style={{ marginTop: "0.6rem" }} />
        <div className="buy">
          <Skel w={150} h="2.6rem" />
          <button type="button" className="btn btn--primary" disabled>Add to cart</button>
        </div>
      </div>
    </article>
  );
}
