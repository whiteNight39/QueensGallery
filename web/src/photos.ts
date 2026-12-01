import type { Product, ProductOption } from "./data";
import cake480 from "./assets/photos/cake-480.webp";
import cake880 from "./assets/photos/cake-880.webp";
import loaf320 from "./assets/photos/loaf-320.webp";
import loaf640 from "./assets/photos/loaf-640.webp";
import family400 from "./assets/photos/hamper-family-400.webp";
import family720 from "./assets/photos/hamper-family-720.webp";
import friends400 from "./assets/photos/hamper-friends-400.webp";
import friends720 from "./assets/photos/hamper-friends-720.webp";
import waffle360 from "./assets/photos/waffle-360.webp";
import puff360 from "./assets/photos/puff-360.webp";
import side360 from "./assets/photos/side-360.webp";

export type FrameShape = "round" | "loaf" | "arch";

export interface Photo {
  src: string; // the small file, or the owner's upload
  srcSet?: string; // "small 480w, large 880w" for stand-ins; undefined for uploads
  topDown?: boolean; // true only for the stand-in round cake: it may turn with scroll
}

// Set to false once her own photos are up (the footer's Unsplash line).
export const SHOW_STAND_IN_CREDIT = true;

const standIn = (small: string, smallW: number, large: string, largeW: number, topDown = false): Photo => ({
  src: small,
  srcSet: `${small} ${smallW}w, ${large} ${largeW}w`,
  ...(topDown ? { topDown: true } : {}),
});

const CAKE = standIn(cake480, 480, cake880, 880, true);
const LOAF = standIn(loaf320, 320, loaf640, 640);
const FAMILY = standIn(family400, 400, family720, 720);
const FRIENDS = standIn(friends400, 400, friends720, 720);

const isLoaf = (option?: ProductOption) => !!option && /loaf/i.test(option.label);

/**
 * Her uploads live on Cloudinary (with the API). Ask for a 900 px copy in the best format the phone takes (WebP or AVIF),
 * by adding a transformation after /upload/. Anything else (the demo's data URLs) is used as it is.
 */
const sized = (url: string) =>
  /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url) ? url.replace("/image/upload/", "/image/upload/f_auto,q_auto,w_900/") : url;

/** The photo to show: the owner's upload if there is one, else a stand-in, else undefined. */
export function photoFor(product: Product, option?: ProductOption): Photo | undefined {
  if (product.image) return { src: sized(product.image) };
  if (product.id === "christmas-cake") return isLoaf(option) ? LOAF : CAKE;
  if (product.id === "santa-4-family") return FAMILY;
  if (product.id === "santa-4-friends") return FRIENDS;
  return undefined;
}

/** "loaf" if the option label contains "loaf" (any case); else "arch" if product.category !== "Cakes"; else "round". Without an option, uses the product's highest-priced option. */
export function frameFor(product: Product, option?: ProductOption): FrameShape {
  const o = option ?? product.options.reduce<ProductOption | undefined>((top, x) => (!top || x.price > top.price ? x : top), undefined);
  if (isLoaf(o)) return "loaf";
  if (product.category !== "Cakes") return "arch";
  return "round";
}

/** Inches read from a label like 6″ round, 8" round, 8 inch, 10in. undefined if none. */
export function inchesOf(label: string): number | undefined {
  const m = label.match(/(\d+(?:\.\d+)?)\s*(?:″|"|''|”|inches|inch|in\b)/i);
  return m ? Number(m[1]) : undefined;
}

/** How big to draw this option on the plinth, 0.5 to 1: its inches divided by the largest inches among the product's options. No inches (a loaf): 0.74. A product with one option: 1. */
export function scaleOf(product: Product, option: ProductOption): number {
  if (product.options.length <= 1) return 1;
  const inches = inchesOf(option.label);
  if (inches === undefined) return 0.74;
  const largest = Math.max(...product.options.map((o) => inchesOf(o.label) ?? 0));
  if (!largest) return 0.74;
  return Math.min(1, Math.max(0.5, inches / largest));
}

export const YEAR_ROUND: { title: string; sub: string; photo: string; alt: string }[] = [
  { title: "Breakfasts", sub: "Fresh in the morning", photo: waffle360, alt: "A golden waffle on a white plate" },
  { title: "Small chops", sub: "For parties and meetings", photo: puff360, alt: "A bowl of puff-puff" },
  { title: "Cakes and desserts", sub: "Made to order", photo: side360, alt: "A whole fruit cake on a wooden board" },
];
