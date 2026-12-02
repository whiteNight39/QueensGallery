// Demo data. In the real build all of this comes from the API.

export type Art = "cake" | "hamper" | "basket";

export interface ProductOption {
  id: string; // the size's code from the API ("loaf"), or a local id
  apiId?: number; // the API's productOptionId; unset in the demo and for a size not saved yet
  label: string;
  price: number;
}

export interface Product {
  id: string; // the product's code from the API ("christmas-cake"), or a local id
  apiId?: number; // the API's productId; unset in the demo and for a product not saved yet
  name: string;
  category: "Cakes" | "Hampers";
  blurb: string;
  options: ProductOption[];
  contents?: string[];
  image?: string; // the demo: a data URL uploaded from the admin. With the API: the Cloudinary https URL
  art: Art;
  visible: boolean;
}

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "christmas-cake",
    name: "Rich Fruity Christmas Cake",
    category: "Cakes",
    blurb: "Dark, moist and generously fruited. Baked to order for your Christmas table.",
    options: [
      { id: "loaf", label: "Loaf", price: 10000 },
      { id: "6in", label: "6″ round", price: 20000 },
      { id: "8in", label: "8″ round", price: 28000 },
    ],
    art: "cake",
    visible: true,
  },
  {
    id: "santa-4-family",
    name: "Santa 4 Family",
    category: "Hampers",
    blurb: "Our biggest hamper: a full Christmas pantry with an 8″ fruit cake at its heart.",
    options: [{ id: "std", label: "Hamper", price: 150000 }],
    contents: [
      "8″ rich fruity Christmas cake",
      "2L vegetable oil",
      "5kg Golden Sella Basmati rice",
      "3 Golden Penny spaghetti",
      "Quick oats",
      "Cornflakes",
      "Custard",
      "Peak milk",
      "Milo",
      "Blue Band butter",
      "Honey",
      "Wine",
      "Fruit juice",
      "2 Maryland cookies",
      "2 crackers",
      "Complimentary cards",
    ],
    art: "hamper",
    visible: true,
  },
  {
    id: "santa-4-friends",
    name: "Santa 4 Friends",
    category: "Hampers",
    blurb: "A thoughtful gift for friends and colleagues, with a loaf of our Christmas cake.",
    options: [{ id: "std", label: "Hamper", price: 75000 }],
    contents: [
      "Rich fruity Christmas cake (loaf)",
      "2kg Golden Sella rice",
      "2 spaghetti",
      "Cornflakes",
      "Dano milk",
      "Milo",
      "Honey",
      "Blue Band butter",
      "Cookies",
      "Pringles",
      "Ceres wine",
      "Complimentary card",
    ],
    art: "basket",
    visible: true,
  },
];

export interface LatLng {
  lat: number;
  lng: number;
}

export interface DeliveryBand {
  upToKm: number; // this band covers distances up to and including this many km from the shop
  fee: number;
}

// A place we deliver to. byDistance (Ile-Ife) is priced by the bands from the shop pin; any other place pays `fee`.
// A place with neither isn't offered at checkout yet (the owner hasn't set its fee).
export interface DeliveryZone {
  code: string; // "" for a place added on the admin page and not saved yet
  name: string;
  fee?: number;
  byDistance: boolean;
}

export const zoneOffered = (z: DeliveryZone) => z.byDistance || typeof z.fee === "number";

/** The places offered at checkout, by name, in the owner's order. */
export const deliveryPlaces = (d: Pick<DeliverySettings, "zones">) => d.zones.filter(zoneOffered).map((z) => z.name);

/** "Ile-Ife", "Ile-Ife and Lagos", "Ile-Ife, Lagos and Ibadan", or "Ile-Ife, Lagos and 7 more places". */
export function placesPhrase(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length <= 3) return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `${names.slice(0, 2).join(", ")} and ${names.length - 2} more places`;
}

/** The cheapest flat fee among the offered places that aren't priced by distance, if any. */
export const cheapestFlatFee = (d: Pick<DeliverySettings, "zones">) => {
  const fees = d.zones.filter((z) => !z.byDistance && typeof z.fee === "number").map((z) => z.fee!);
  return fees.length ? Math.min(...fees) : undefined;
};

// Everything here is editable on the admin's Delivery page.
export interface DeliverySettings {
  shop: LatLng;
  pickupAddress: string; // shown under "Find us"; checkout doesn't offer pickup (owner, 2 Dec 2026)
  bands: DeliveryBand[]; // sorted by upToKm; prices the byDistance place(s); beyond the last band = outside them
  zones: DeliveryZone[]; // in the owner's order
  noticeDays: number; // customers pick any delivery or pickup date at least this many days ahead (0 = today)
  deadline?: string; // last day to order; unset = always taking orders
  lastDate?: string; // last delivery or pickup day; unset = no limit
  contact: ShopContact;
}

// Shown on the shop (footer, confirmation, WhatsApp buttons). Phones are stored as +234…
export interface ShopContact {
  whatsapp?: string;
  phone?: string;
  instagram?: string; // one or more handles without @, comma-separated
  tiktok?: string; // handle without @
}

/** The Instagram handles, in order. */
export const instagramHandles = (c: ShopContact) => (c.instagram ?? "").split(/[,\s]+/).map((h) => h.replace(/^@/, "")).filter(Boolean);

export const DEFAULT_DELIVERY: DeliverySettings = {
  // Her shop, from the owner's pin: 7°29'47.6"N 4°31'07.4"E (plus code FGW9+JC Ife).
  shop: { lat: 7.496556, lng: 4.518722 },
  pickupAddress:
    "Beside Ajibabs Autos & Gadgets, opposite My Car Wash, Ibadan–Ife Road (after the OAU campus gate, before the new Diganga Hostel), Ile-Ife",
  bands: [
    { upToKm: 3, fee: 1000 },
    { upToKm: 6, fee: 1500 },
    { upToKm: 10, fee: 2500 },
    { upToKm: 15, fee: 3500 },
  ],
  // Her list of 29 Nov 2026. Fees come from her dispatch agent; until then only Ile-Ife is offered.
  zones: [
    { code: "ile-ife", name: "Ile-Ife", byDistance: true },
    { code: "osun", name: "Osun State (outside Ile-Ife)", byDistance: false },
    { code: "ibadan", name: "Ibadan", byDistance: false },
    { code: "ogun", name: "Ogun State", byDistance: false },
    { code: "lagos", name: "Lagos", byDistance: false },
    { code: "akure", name: "Akure", byDistance: false },
    { code: "ekiti", name: "Ekiti State", byDistance: false },
    { code: "edo", name: "Edo State", byDistance: false },
    { code: "delta", name: "Delta State", byDistance: false },
  ],
  noticeDays: 1,
  deadline: "2027-01-05",
  // From her Christmas flier (29 Nov 2026); she takes calls on the WhatsApp number (confirmed 30 Nov 2026). She also has @queensgallery_dine (food) and a TikTok.
  contact: { whatsapp: "+2348151645058", phone: "+2348151645058", instagram: "queensgallery_cake, queensgallery_dine", tiktok: "queensgallery_dine" },
};

// Delivery orders: Paid → Out for delivery → Delivered. Pickup orders: Paid → Ready for pickup → Collected.
// "Awaiting payment" exists only with the API: an order placed whose payment hasn't arrived (the demo never has one).
export type OrderStatus = "Awaiting payment" | "Paid" | "Out for delivery" | "Delivered" | "Ready for pickup" | "Collected" | "Cancelled";

export interface OrderItem {
  productId: string;
  name: string;
  optionLabel: string;
  price: number;
  qty: number;
}

export interface Order {
  id?: number; // the API's orderId (status changes need it); unset in the demo
  ref: string;
  createdAt: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  customer: { name: string; phone: string; email: string };
  isGift: boolean;
  recipient?: { name: string; phone: string };
  surprise?: boolean; // gift: call the buyer, not the recipient
  cardMessage?: string;
  fulfilment: "delivery" | "pickup";
  location?: LatLng; // the customer's pin
  distanceKm?: number;
  address?: string;
  deliveryZone?: string; // the place's name, e.g. "Lagos"; unset on older orders
  date: string;
  notes?: string;
}

export const SAMPLE_ORDERS: Order[] = [
  {
    ref: "QG-24817",
    createdAt: "2026-11-28T09:12:00+01:00",
    items: [{ productId: "santa-4-family", name: "Santa 4 Family", optionLabel: "Hamper", price: 150000, qty: 1 }],
    subtotal: 150000,
    deliveryFee: 2500,
    total: 152500,
    status: "Paid",
    customer: { name: "Adaeze Okafor", phone: "0803 555 0142", email: "adaeze@example.com" },
    isGift: true,
    recipient: { name: "Mrs. Funmi Bello", phone: "0812 555 0199" },
    cardMessage: "Merry Christmas from all of us at Okafor & Co. Thank you for a wonderful year!",
    fulfilment: "delivery",
    location: { lat: 7.4762, lng: 4.5701 },
    distanceKm: 6.1,
    address: "12 Adeyemi Street, Mayfair, Ile-Ife",
    notes: "Blue gate after the mosque",
    date: "2026-12-21",
  },
  {
    ref: "QG-24803",
    createdAt: "2026-11-27T18:40:00+01:00",
    items: [
      { productId: "christmas-cake", name: "Rich Fruity Christmas Cake", optionLabel: "8″ round", price: 28000, qty: 1 },
      { productId: "christmas-cake", name: "Rich Fruity Christmas Cake", optionLabel: "Loaf", price: 10000, qty: 2 },
    ],
    subtotal: 48000,
    deliveryFee: 0,
    total: 48000,
    status: "Ready for pickup",
    customer: { name: "Tunde Adeyemi", phone: "0905 555 0110", email: "tunde@example.com" },
    isGift: false,
    fulfilment: "pickup",
    date: "2026-12-17",
  },
  {
    ref: "QG-24779",
    createdAt: "2026-11-26T12:05:00+01:00",
    items: [{ productId: "santa-4-friends", name: "Santa 4 Friends", optionLabel: "Hamper", price: 75000, qty: 3 }],
    subtotal: 225000,
    deliveryFee: 1000,
    total: 226000,
    status: "Delivered",
    customer: { name: "Chioma Eze", phone: "0816 555 0177", email: "chioma@example.com" },
    isGift: false,
    cardMessage: "Season's greetings!",
    fulfilment: "delivery",
    location: { lat: 7.5112, lng: 4.5368 },
    distanceKm: 2.6,
    address: "Faculty of Pharmacy, OAU campus, Ile-Ife",
    date: "2026-12-15",
  },
];
