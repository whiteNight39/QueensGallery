import type { Art, DeliverySettings, Order, OrderStatus, Product } from "../data";
import type {
  ApiOrder, ApiOrderCreateRequest, ApiOrderStatus, ApiProduct, ApiProductCreateRequest, ApiSetting, ApiSettingUpdateRequest,
} from "./types";

// The one place API shapes become the site's types (data.ts) and back.
// Ids: a product's and a size's `code` become the site's string ids (they match the demo's: "christmas-cake", "loaf"),
// so carts, photos and pages work unchanged; the numeric ids the API needs ride along as `apiId`.

const num = (v: unknown, fallback = 0) => {
  const n = v === null || v === undefined || v === "" ? NaN : Number(v); // BigDecimal arrives as a number; a string would do too
  return Number.isFinite(n) ? n : fallback;
};
const opt = <T>(v: T | null | undefined): T | undefined => (v === null || v === undefined || v === "" ? undefined : v);

const ART: Art[] = ["cake", "hamper", "basket"];

export function toProduct(p: ApiProduct): Product {
  const category: Product["category"] = (p.category ?? "").trim().toLowerCase() === "cakes" ? "Cakes" : "Hampers";
  const art = ART.includes(p.art as Art) ? (p.art as Art) : category === "Cakes" ? "cake" : "hamper";
  return {
    id: p.code || String(p.productId),
    apiId: p.productId ?? undefined,
    name: p.name ?? "",
    category,
    blurb: p.blurb ?? "",
    options: (p.options ?? []).map((o) => ({
      id: o.code || String(o.productOptionId),
      apiId: o.productOptionId ?? undefined,
      label: o.label ?? "",
      price: num(o.price),
    })),
    contents: p.contents?.length ? p.contents : undefined,
    image: opt(p.imageUrl),
    art,
    visible: p.visible === true,
  };
}

/** The whole product as it should be. Existing sizes go back with their code (so their ids stay); new ones without. */
export function fromProduct(p: Product): ApiProductCreateRequest {
  return {
    name: p.name.trim(),
    category: p.category,
    blurb: p.blurb.trim() || null,
    art: p.art,
    // Only an uploaded photo's https URL; the API refuses anything outside our Cloudinary account.
    imageUrl: p.image && /^https:\/\//.test(p.image) ? p.image : null,
    visible: p.visible,
    options: p.options.map((o) => ({
      ...(o.apiId !== undefined ? { code: o.id } : {}),
      label: o.label.trim(),
      price: o.price,
    })),
    contents: p.contents ?? [],
  };
}

export function toDelivery(s: ApiSetting): DeliverySettings {
  return {
    shop: { lat: num(s.shopLatitude), lng: num(s.shopLongitude) },
    pickupAddress: s.pickupAddress ?? "",
    bands: (s.bands ?? [])
      .map((b) => ({ upToKm: num(b.upToKm), fee: num(b.fee) }))
      .sort((a, b) => a.upToKm - b.upToKm),
    zones: (s.zones ?? []).map((z) => ({
      code: z.code ?? "",
      name: z.name ?? "",
      fee: typeof z.fee === "number" ? z.fee : undefined,
      byDistance: z.byDistance === true,
    })),
    noticeDays: num(s.noticeDays),
    deadline: opt(s.orderDeadline),
    lastDate: opt(s.lastDate),
    contact: { whatsapp: opt(s.whatsapp), phone: opt(s.phone), instagram: opt(s.instagram), tiktok: opt(s.tiktok) },
  };
}

export function fromDelivery(d: DeliverySettings): ApiSettingUpdateRequest {
  return {
    shopLatitude: d.shop.lat,
    shopLongitude: d.shop.lng,
    pickupAddress: d.pickupAddress.trim(),
    noticeDays: d.noticeDays,
    orderDeadline: d.deadline || null,
    lastDate: d.lastDate || null,
    whatsapp: d.contact.whatsapp || null,
    phone: d.contact.phone || null,
    instagram: d.contact.instagram || null,
    tiktok: d.contact.tiktok || null,
    bands: d.bands.map((b) => ({ upToKm: b.upToKm, fee: b.fee })),
    zones: d.zones.map((z) => ({ code: z.code || null, name: z.name.trim(), fee: z.byDistance ? null : z.fee ?? null, byDistance: z.byDistance })),
  };
}

const STATUS: Record<ApiOrderStatus, OrderStatus> = {
  AWAITING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  READY_FOR_PICKUP: "Ready for pickup",
  COLLECTED: "Collected",
  CANCELLED: "Cancelled",
};

export const toStatus = (s: ApiOrderStatus | null): OrderStatus => (s && STATUS[s]) || "Awaiting payment";

export function fromStatus(s: OrderStatus): ApiOrderStatus {
  const hit = (Object.keys(STATUS) as ApiOrderStatus[]).find((k) => STATUS[k] === s);
  if (!hit) throw new Error(`Unknown status ${s}`);
  return hit;
}

/**
 * The API's timestamps are Lagos wall-clock time read straight from Postgres ("2026-12-01 10:00:00.123456"), with no zone.
 * Make them ISO with Lagos's offset (+01:00, no daylight saving) so every browser parses them the same way.
 */
export function lagosIso(ts: string | null | undefined): string {
  if (!ts) return new Date().toISOString();
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/.exec(ts.trim());
  if (!m) return ts;
  const frac = m[3] ? m[3].slice(0, 4) : "";
  return `${m[1]}T${m[2]}${frac}${m[4] ?? "+01:00"}`;
}

/** `products` resolves each line's numeric product id to the site's id, for its photo; a product since removed keeps the number. */
export function toOrder(o: ApiOrder, products: Product[] = []): Order {
  // Kotlin's `isGift` should arrive as "isGift"; some Jackson setups drop the "is". Read either (phase 2 confirms which).
  const isGift = o.isGift === true || (o as { gift?: boolean }).gift === true;
  const hasPin = typeof o.latitude === "number" && typeof o.longitude === "number";
  return {
    id: o.orderId ?? undefined,
    ref: o.ref ?? "",
    createdAt: lagosIso(o.createdAt),
    items: (o.items ?? []).map((i) => ({
      productId: products.find((p) => p.apiId === i.productId)?.id ?? String(i.productId),
      name: i.name ?? "",
      optionLabel: i.optionLabel ?? "",
      price: num(i.price),
      qty: num(i.quantity, 1),
    })),
    subtotal: num(o.subtotal),
    deliveryFee: num(o.deliveryFee),
    total: num(o.total),
    status: toStatus(o.status),
    customer: { name: o.customerName ?? "", phone: o.customerPhone ?? "", email: o.customerEmail ?? "" },
    isGift,
    recipient: isGift && o.recipientName ? { name: o.recipientName, phone: o.recipientPhone ?? "" } : undefined,
    surprise: isGift && o.surprise ? true : undefined,
    cardMessage: opt(o.cardMessage),
    fulfilment: o.fulfilment === "PICKUP" ? "pickup" : "delivery",
    location: hasPin ? { lat: o.latitude!, lng: o.longitude! } : undefined,
    distanceKm: typeof o.distanceKm === "number" ? o.distanceKm : undefined,
    address: opt(o.address),
    deliveryZone: opt(o.deliveryZone),
    date: o.date ?? "",
    notes: opt(o.notes),
  };
}

/** What checkout sends. Cart lines carry the API's numeric ids; never a price or a total. */
export interface CheckoutDraft {
  name: string;
  phone: string; // already checked and stored as +234… (or +<country>…)
  email: string;
  isGift: boolean;
  recipient?: { name: string; phone: string };
  surprise: boolean;
  cardMessage?: string;
  fulfilment: "delivery" | "pickup";
  zone?: string; // delivery: the place's code
  location?: { lat: number; lng: number };
  address?: string;
  notes?: string;
  date: string;
  lines: { product: Product; optionId: string; qty: number }[];
}

export function fromCheckout(d: CheckoutDraft): ApiOrderCreateRequest {
  const delivery = d.fulfilment === "delivery";
  return {
    customerName: d.name,
    customerPhone: d.phone,
    customerEmail: d.email,
    isGift: d.isGift,
    recipientName: d.isGift ? d.recipient?.name ?? null : null,
    recipientPhone: d.isGift ? d.recipient?.phone ?? null : null,
    surprise: d.isGift && d.surprise,
    cardMessage: d.cardMessage || null,
    fulfilment: delivery ? "DELIVERY" : "PICKUP",
    zone: delivery ? d.zone ?? null : null,
    latitude: delivery ? d.location?.lat ?? null : null,
    longitude: delivery ? d.location?.lng ?? null : null,
    address: delivery ? d.address ?? null : null,
    notes: d.notes || null,
    date: d.date,
    items: d.lines.map((l) => {
      const productId = l.product.apiId;
      const productOptionId = l.product.options.find((o) => o.id === l.optionId)?.apiId;
      if (productId === undefined || productOptionId === undefined) throw new Error("A cart line has no API id");
      return { productId, productOptionId, quantity: l.qty };
    }),
  };
}
