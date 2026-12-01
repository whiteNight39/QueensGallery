import { createContext, useEffect, useState } from "react";
import type { CheckoutDraft } from "./api/map";
import type { DeliverySettings, Order, OrderStatus, Product } from "./data";

// What every screen reads, the same in both modes. store.tsx has the demo (localStorage) provider,
// apiStore.tsx the one that talks to the API; store.tsx picks one at build time.

export interface CartLine {
  productId: string;
  optionId: string;
  qty: number;
}

/** "idle" = nothing to load (no owner signed in). Screens wait for "ready" through useReady(). */
export type LoadState = "idle" | "loading" | "ready" | "error";

/**
 * An order just created through the API, and Paystack's page to pay it on: null when Paystack didn't start, in which
 * case the order is placed all the same and is paid through payAgain.
 */
export interface PlacedOrder {
  order: Order;
  paymentUrl: string | null;
}

/** An order looked up by the confirmation page, with the API's message (e.g. "We haven't received this payment yet."). */
export interface FoundOrder {
  order: Order;
  message: string;
}

export interface Store {
  products: Product[];
  /** Demo: resolves false when the photo was too big to keep after a refresh. API: resolves true, or rejects with an ApiError. */
  saveProduct: (p: Product) => Promise<boolean>;
  /** API only: signs the upload, sends the photo straight to Cloudinary, resolves its https URL. */
  uploadPhoto: (image: Blob, filename: string) => Promise<string>;
  delivery: DeliverySettings;
  /** Resolves the settings as saved (the API tidies phones and the Instagram handle). */
  saveDelivery: (d: DeliverySettings) => Promise<DeliverySettings>;
  cart: CartLine[];
  addToCart: (productId: string, optionId: string, qty?: number) => void;
  setQty: (productId: string, optionId: string, qty: number) => void;
  clearCart: () => void;
  cartOpen: boolean;
  lastAdded: { n: number; text: string } | null; // drives the "Added to cart" toast
  setCartOpen: (open: boolean) => void;
  orders: Order[];
  /** Demo only: records a paid order in the browser. */
  placeOrder: (o: Omit<Order, "ref" | "createdAt" | "status">) => Order;
  /** API only: creates the order (the server prices it) and starts its Paystack payment. */
  startCheckout: (d: CheckoutDraft) => Promise<PlacedOrder>;
  /** API only: a fresh Paystack page for an order still awaiting payment. `contact` is the order's email or phone. */
  payAgain: (ref: string, contact: string | undefined) => Promise<string>;
  /** API only: the confirmation page's lookup. With Paystack's `reference` it verifies the payment first. */
  findOrder: (ref: string, by: { reference?: string; contact?: string }) => Promise<FoundOrder>;
  setOrderStatus: (ref: string, status: OrderStatus) => Promise<void>;
  /** API: fetches the owner's orders again, quietly. Demo: nothing to do. */
  refreshOrders: () => void;
  isAdmin: boolean;
  /** API: signed in with the temporary password, which must be changed before anything else works. */
  mustChangePassword: boolean;
  signIn: (email: string, password: string) => Promise<{ mustChangePassword: boolean }>;
  changePassword: (current: string, next: string) => Promise<void>;
  signOut: () => void;
  /** Why the owner was signed out without asking (an ended or expired session); "" otherwise. */
  signedOutNote: string;
  resetDemo: () => void;
  /** shop = products and settings; admin = the owner's orders and full product list. Always ready in the demo. */
  status: { shop: LoadState; admin: LoadState };
  /** The last failed load, for the "couldn't load" note. */
  loadError: string;
  retryLoad: () => void;
  /** Fetches products and settings again, quietly (e.g. after checkout found a price changed). */
  reloadCatalogue: () => void;
}

export const Ctx = createContext<Store | null>(null);

export function load<T>(key: string, fallback: T, storage: () => Storage = () => localStorage): T {
  try {
    const raw = storage().getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown, storage: () => Storage = () => localStorage): boolean {
  try {
    storage().setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** The cart, its drawer and the "Added" toast: the same in both modes, kept in localStorage under `key`. */
export function useCartState(products: Product[], key: string) {
  const [cart, setCart] = useState<CartLine[]>(() => load(key, []));
  const [cartOpen, setCartOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<Store["lastAdded"]>(null);

  useEffect(() => void save(key, cart), [key, cart]);

  const addToCart = (productId: string, optionId: string, qty = 1) => {
    setCart((c) => {
      const hit = c.find((l) => l.productId === productId && l.optionId === optionId);
      return hit
        ? c.map((l) => (l === hit ? { ...l, qty: l.qty + qty } : l))
        : [...c, { productId, optionId, qty }];
    });
    // Stay on the page: the toast and the cart badges confirm it; the drawer opens only on request.
    const product = products.find((p) => p.id === productId);
    const option = product?.options.find((o) => o.id === optionId);
    if (product) {
      const text = product.name + (option && product.options.length > 1 ? `, ${option.label}` : "");
      setLastAdded((prev) => ({ n: (prev?.n ?? 0) + 1, text }));
    }
  };

  const setQty = (productId: string, optionId: string, qty: number) =>
    setCart((c) =>
      qty <= 0
        ? c.filter((l) => !(l.productId === productId && l.optionId === optionId))
        : c.map((l) => (l.productId === productId && l.optionId === optionId ? { ...l, qty } : l)),
    );

  return { cart, setCart, cartOpen, setCartOpen, lastAdded, addToCart, setQty, clearCart: () => setCart([]) };
}
