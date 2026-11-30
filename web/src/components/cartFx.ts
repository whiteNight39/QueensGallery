// "Added to cart" motion: a round photo arcs from the button to the floating cart, then the cart and its counts bump.
import { calm } from "../fx";

function bump() {
  // One frame later, so it lands after React commits the fab's is-on class and the new count badges.
  requestAnimationFrame(bumpNow);
}

function bumpNow() {
  document.querySelectorAll<HTMLElement>(".fab, .cart-btn .count").forEach((el) => {
    el.classList.remove("is-bump");
    void el.offsetWidth; // restart the animation on repeated adds
    el.classList.add("is-bump");
  });
}

export function flyToCart(from: HTMLElement, photo?: string) {
  const fab = document.querySelector<HTMLElement>(".fab");
  if (!fab || calm() || !from.animate) return bump();

  // The floating cart is centred on its spot even while it is still scaling in.
  const a = from.getBoundingClientRect();
  const t = fab.getBoundingClientRect();
  const img = document.createElement(photo ? "img" : "div");
  img.className = photo ? "fly" : "fly fly--disc";
  if (img instanceof HTMLImageElement && photo) {
    img.src = photo;
    img.alt = "";
  }
  document.body.appendChild(img);

  const x0 = a.left + a.width / 2 - 27;
  const y0 = a.top + a.height / 2 - 27;
  const x1 = t.left + t.width / 2 - 27;
  const y1 = t.top + t.height / 2 - 27;
  const lift = Math.min(y0, y1) - 110;
  const run = img.animate(
    [
      { transform: `translate(${x0}px, ${y0}px) scale(.4)`, opacity: 0 },
      { transform: `translate(${x0 + (x1 - x0) * 0.25}px, ${lift + (y0 - lift) * 0.35}px) scale(1)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${x0 + (x1 - x0) * 0.7}px, ${lift}px) scale(.85)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${x1}px, ${y1}px) scale(.3)`, opacity: 0.6 },
    ],
    { duration: 780, easing: "cubic-bezier(.4,0,.2,1)" },
  );
  run.onfinish = () => {
    img.remove();
    bump();
  };
}
