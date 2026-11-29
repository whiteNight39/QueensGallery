import { useEffect, useState, type MouseEvent } from "react";
import { flyToCart } from "../components/cartFx";
import { ProductArt } from "../components/Art";
import type { Product } from "../data";
import { Entrance } from "../components/Entrance";
import { WhatsAppUs } from "../components/Contact";
import { naira } from "../format";
import { useStore } from "../store";

const PEEK = 5;

function ProductCard({ product, wide }: { product: Product; wide?: boolean }) {
  const { addToCart } = useStore();
  const [optionId, setOptionId] = useState(product.options[0].id);
  const option = product.options.find((o) => o.id === optionId) ?? product.options[0];
  const [added, setAdded] = useState(0);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(0), 1400);
    return () => clearTimeout(t);
  }, [added]);

  const add = (e: MouseEvent<HTMLButtonElement>) => {
    addToCart(product.id, option.id);
    flyToCart(e.currentTarget);
    setAdded((n) => n + 1);
  };

  return (
    <article className={"card" + (wide ? " card--wide" : "")}>
      <ProductArt product={product} className="card__art" />
      <div className="card__body">
        <h3 className="card__title">{product.name}</h3>
        <p className="card__blurb">{product.blurb}</p>

        {product.options.length > 1 && (
          <div className="chips" role="radiogroup" aria-label="Size">
            {product.options.map((o) => (
              <button
                key={o.id}
                role="radio"
                aria-checked={o.id === optionId}
                className={"chip" + (o.id === optionId ? " is-on" : "")}
                onClick={() => setOptionId(o.id)}
              >
                <span>{o.label}</span>
                <span className="chip__price">{naira(o.price)}</span>
              </button>
            ))}
          </div>
        )}

        {product.contents && (
          <>
            {/* Buyers compare hampers by what's in them, so show the first few without a tap. */}
            <ul className="peek" aria-label="Some of what's inside">
              {product.contents.slice(0, PEEK).map((c) => <li key={c}>{c}</li>)}
            </ul>
            <details className="contents">
              <summary>{product.contents.length > PEEK ? `See all ${product.contents.length} items` : "What's inside"}</summary>
              <ul>{product.contents.map((c) => <li key={c}>{c}</li>)}</ul>
            </details>
          </>
        )}

        <div className="card__buy">
          <span className="price">{naira(option.price)}</span>
          <button className={"btn btn--primary add-btn" + (added ? " is-added" : "")} onClick={add}>
            {added ? "Added ✓" : "Add to cart"}
          </button>
        </div>
      </div>
    </article>
  );
}

export function Shop() {
  const { products } = useStore();
  const visible = products.filter((p) => p.visible);
  const featured = visible.find((p) => p.category === "Cakes");
  // Cakes live in the entrance room; the other shelves keep their old look until Task 2.6.
  const groups = (["Hampers"] as const)
    .map((cat) => ({ cat, items: visible.filter((p) => p.category !== "Cakes") }))
    .filter((g) => g.items.length);

  return (
    <main>
      <Entrance featured={featured} loading={false} />

      <section className="steps wrap">
        <div><span className="steps__n">1</span><p><strong>Choose</strong><span className="steps__more"> a cake or hamper</span></p></div>
        <div><span className="steps__n">2</span><p><strong>Pay securely</strong><span className="steps__more"> by card, transfer or OPay</span></p></div>
        <div><span className="steps__n">3</span><p><strong>We deliver</strong><span className="steps__more"> on the day you pick, with your card message</span></p></div>
      </section>

      {groups.map((g) => (
        <section key={g.cat} id={g.cat} className="wrap shelf">
          <h2 className="shelf__title">{g.cat}</h2>
          {g.cat === "Hampers" && (
            <p className="bulk-note">
              Ordering 5 or more for your office, church or department? <WhatsAppUs text="Hello, I'd like to order hampers in bulk.">WhatsApp us</WhatsAppUs> for bulk orders.
            </p>
          )}
          <div className="grid">{g.items.map((p) => <ProductCard key={p.id} product={p} wide={g.items.length === 1} />)}</div>
        </section>
      ))}

      {visible.length === 0 && (
        <section className="wrap shelf"><p className="muted">Nothing on the shelf right now. Check back soon.</p></section>
      )}
    </main>
  );
}
