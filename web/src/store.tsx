import { useContext, useEffect, useState, type ReactNode } from "react";
import { API_MODE } from "./api/config";
import { ApiStoreProvider } from "./apiStore";
import {
  DEFAULT_DELIVERY, DEFAULT_PRODUCTS, SAMPLE_ORDERS,
  type DeliverySettings, type Order, type Product,
} from "./data";
import { Ctx, load, save, useCartState, type Store } from "./storeContext";

export type { CartLine } from "./storeContext";

// Demo-only state, kept in the browser so an order placed in the shop shows up in the admin.
// Bump the version when a shape changes so old browsers start from the new samples.
const KEYS = {
  products: "qg.v6.products", orders: "qg.v6.orders", cart: "qg.v6.cart",
  delivery: "qg.v6.delivery", admin: "qg.v6.admin",
};

const notInDemo = () => Promise.reject(new Error("Not available in the demo"));
const ALWAYS_READY: Store["status"] = { shop: "ready", admin: "ready" };

/** The localStorage demo: what the GitHub Pages site runs (built without VITE_API_URL). */
function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() => load(KEYS.products, DEFAULT_PRODUCTS));
  const [orders, setOrders] = useState<Order[]>(() => load(KEYS.orders, SAMPLE_ORDERS));
  // Settings saved before delivery places existed have no zones: take the defaults.
  const [delivery, setDelivery] = useState<DeliverySettings>(() => {
    const d = load(KEYS.delivery, DEFAULT_DELIVERY);
    return d.zones ? d : { ...d, zones: DEFAULT_DELIVERY.zones };
  });
  const cartState = useCartState(products, KEYS.cart);
  const [isAdmin, setIsAdmin] = useState<boolean>(() => load(KEYS.admin, false, () => sessionStorage));

  useEffect(() => void save(KEYS.orders, orders), [orders]);
  useEffect(() => void save(KEYS.delivery, delivery), [delivery]);

  const saveProduct = (p: Product) => {
    const next = products.some((x) => x.id === p.id)
      ? products.map((x) => (x.id === p.id ? p : x))
      : [...products, p];
    // A large photo can exceed browser storage; keep it for this visit anyway.
    const stored = save(KEYS.products, next);
    setProducts(next);
    return Promise.resolve(stored);
  };

  const placeOrder: Store["placeOrder"] = (o) => {
    const order: Order = {
      ...o,
      ref: "QG-" + Math.floor(25000 + Math.random() * 9000),
      createdAt: new Date().toISOString(),
      status: "Paid",
    };
    setOrders((list) => [order, ...list]);
    cartState.setCart([]);
    return order;
  };

  const setOrderStatus: Store["setOrderStatus"] = (ref, status) => {
    setOrders((list) => list.map((o) => (o.ref === ref ? { ...o, status } : o)));
    return Promise.resolve();
  };

  const setAdmin = (v: boolean) => {
    save(KEYS.admin, v, () => sessionStorage);
    setIsAdmin(v);
  };

  const resetDemo = () => {
    try {
      Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
    } catch {
      /* storage unavailable: state below still resets */
    }
    setProducts(DEFAULT_PRODUCTS);
    setOrders(SAMPLE_ORDERS);
    setDelivery(DEFAULT_DELIVERY);
    cartState.setCart([]);
  };

  const { cart, addToCart, setQty, clearCart, cartOpen, setCartOpen, lastAdded } = cartState;
  return (
    <Ctx.Provider
      value={{
        products, saveProduct, uploadPhoto: notInDemo,
        delivery, saveDelivery: (d) => { setDelivery(d); return Promise.resolve(d); },
        cart, addToCart, setQty, clearCart, cartOpen, setCartOpen, lastAdded,
        orders, placeOrder, startCheckout: notInDemo, payAgain: notInDemo, findOrder: notInDemo,
        setOrderStatus, refreshOrders: () => {},
        isAdmin, mustChangePassword: false,
        // Any password works in the demo.
        signIn: () => { setAdmin(true); return Promise.resolve({ mustChangePassword: false }); },
        changePassword: () => Promise.resolve(),
        signOut: () => setAdmin(false),
        signedOutNote: "",
        resetDemo,
        status: ALWAYS_READY, loadError: "", retryLoad: () => {}, reloadCatalogue: () => {},
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

/** Chosen at build time: the API when VITE_API_URL is set, else the localStorage demo. */
export const StoreProvider = API_MODE ? ApiStoreProvider : DemoStoreProvider;

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

// Cart lines joined with their product and option, skipping anything since removed or hidden.
export function useCartDetails() {
  const { cart, products } = useStore();
  const lines = cart.flatMap((l) => {
    const product = products.find((p) => p.id === l.productId && p.visible);
    const option = product?.options.find((o) => o.id === l.optionId);
    return product && option ? [{ ...l, product, option, lineTotal: option.price * l.qty }] : [];
  });
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  return { lines, subtotal, count };
}
