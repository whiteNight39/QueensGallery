import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  adminChangePassword, adminLogin, adminLogout, adminMe, createOrder, createProduct, listOrders, listProducts,
  payOrder, readOrder, readSetting, updateOrder, updateProduct, updateSetting, uploadSignature, uploadToCloudinary, verifyOrder,
} from "./api/endpoints";
import { ApiError, isApiError, messageOf } from "./api/http";
import { fromCheckout, fromDelivery, fromProduct, fromStatus, lagosIso, toDelivery, toOrder, toProduct } from "./api/map";
import { DEFAULT_DELIVERY, type DeliverySettings, type Order, type Product } from "./data";
import { Ctx, load, useCartState, type LoadState, type Store } from "./storeContext";

// The real shop: everything comes from and goes to the API (built with VITE_API_URL set).

/**
 * The owner's session token lives in localStorage under this key, with its expiry and whether her password is
 * still the temporary one. localStorage, not sessionStorage, because the API's sessions are made to last 30 days
 * on her phone during the rush; signing out (or changing her password elsewhere) ends it on the server, and the
 * server keeps only its hash. The site loads no third-party script that could read it except Google Maps, and
 * nothing here ever logs it. Nothing else about her (no password) is kept.
 * localStorage is shared by every page on the same origin, so the real shop needs an origin of its own (its own
 * domain, not a shared *.github.io one where other projects' pages could read it). docs/api-connect.md says more.
 */
const OWNER_KEY = "qg.owner";
const CART_KEY = "qg.api.cart"; // not the demo's key, so a demo cart never meets real products

interface OwnerSession {
  token: string;
  mustChangePassword: boolean;
  expiresAt?: string;
}

function readSession(): OwnerSession | null {
  const s = load<OwnerSession | null>(OWNER_KEY, null);
  if (!s || typeof s.token !== "string" || !s.token) return null;
  if (s.expiresAt && Date.parse(lagosIso(s.expiresAt)) <= Date.now()) {
    writeSession(null);
    return null;
  }
  return s;
}

function writeSession(s: OwnerSession | null) {
  try {
    if (s) localStorage.setItem(OWNER_KEY, JSON.stringify(s));
    else localStorage.removeItem(OWNER_KEY);
  } catch {
    /* private window: the session lasts as long as the page */
  }
}

// Until the settings arrive nothing is shown that uses them (screens wait on useReady), but the header, the season bar
// and the cart drawer render at once: an empty shape keeps them from flashing the demo's dates and contact.
const EMPTY_DELIVERY: DeliverySettings = { shop: DEFAULT_DELIVERY.shop, pickupAddress: "", bands: [], zones: [], noticeDays: 0, contact: {} };

const SESSION_ENDED = "Your session has ended. Please sign in again.";

export function ApiStoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [delivery, setDelivery] = useState<DeliverySettings>(EMPTY_DELIVERY);
  const [orders, setOrders] = useState<Order[]>([]);
  const [session, setSessionState] = useState<OwnerSession | null>(readSession);
  const [shop, setShop] = useState<LoadState>("loading");
  const [admin, setAdmin] = useState<LoadState>(() => (session && !session.mustChangePassword ? "loading" : "idle"));
  const [loadError, setLoadError] = useState("");
  const [signedOutNote, setSignedOutNote] = useState("");
  const cartState = useCartState(products, CART_KEY);

  // Async work reads these, not the render's values, so a reply that lands late sees the current state.
  const sessionRef = useRef(session);
  const productsRef = useRef(products);
  productsRef.current = products;
  const generation = useRef(0); // bumped on sign-in and sign-out, so a reply for the old session is dropped

  const setSession = useCallback((s: OwnerSession | null) => {
    sessionRef.current = s;
    writeSession(s);
    setSessionState(s);
  }, []);

  /** Products and settings. `quiet` keeps what's shown while it refreshes, and stays quiet if it fails. */
  const loadShop = useCallback(async (quiet = false) => {
    if (!quiet) setShop("loading");
    const g = generation.current;
    try {
      const [ps, s] = await Promise.all([listProducts(sessionRef.current?.token), readSetting()]);
      // If she signed in meanwhile, her own load brings the full list: don't replace it with the public one.
      if (g === generation.current || !sessionRef.current) setProducts(ps.map(toProduct));
      setDelivery(toDelivery(s));
      setShop("ready");
    } catch (e) {
      if (!quiet) {
        setShop("error");
        setLoadError(messageOf(e));
      }
    }
  }, []);

  /** Signed out without asking: an ended or expired session. Back to the public catalogue. */
  const expire = useCallback((note: string) => {
    generation.current += 1;
    setSession(null);
    setOrders([]);
    setAdmin("idle");
    setSignedOutNote(note);
    setProducts((list) => list.filter((p) => p.visible));
    void loadShop(true);
  }, [setSession, loadShop]);

  /**
   * After an owner call fails with 107: it means either "signed out" or "change your temporary password first".
   * admin/me works with the temporary password, so it tells them apart. A network failure here changes nothing.
   */
  const ownerFailed = useCallback(async (e: unknown, token: string) => {
    if (!(isApiError(e) && e.isAuth)) return;
    let valid: boolean | null = null;
    try {
      await adminMe(token);
      valid = true;
    } catch (x) {
      valid = isApiError(x) && x.isAuth ? false : null;
    }
    const now = sessionRef.current;
    if (!now || now.token !== token) return;
    if (valid === false) expire(SESSION_ENDED);
    else if (valid === true && !now.mustChangePassword) {
      setSession({ ...now, mustChangePassword: true });
      setAdmin("idle");
    }
  }, [expire, setSession]);

  /** Runs an owner-only call with the session token; treats an auth failure as signed out (or must-change). */
  const owner = useCallback(async function owner<T>(fn: (token: string) => Promise<T>): Promise<T> {
    const s = sessionRef.current;
    if (!s) {
      expire(SESSION_ENDED);
      throw new ApiError("107", "Please sign in again.");
    }
    try {
      return await fn(s.token);
    } catch (e) {
      await ownerFailed(e, s.token);
      throw e;
    }
  }, [expire, ownerFailed]);

  /** The owner's orders and full product list (hidden ones too). Checks the saved token first. */
  const loadAdmin = useCallback(async (quiet = false) => {
    const s = sessionRef.current;
    if (!s || s.mustChangePassword) return;
    const g = generation.current;
    if (!quiet) setAdmin("loading");
    try {
      const [ps, os] = await owner(async (token) => {
        await adminMe(token); // a public product list ignores a dead token, so ask first
        return Promise.all([listProducts(token), listOrders(token)]);
      });
      if (g !== generation.current) return;
      const mapped = ps.map(toProduct);
      setProducts(mapped);
      setOrders(os.map((o) => toOrder(o, mapped)));
      setAdmin("ready");
    } catch (e) {
      if (g !== generation.current || !sessionRef.current || sessionRef.current.mustChangePassword) return;
      if (!quiet) {
        setAdmin("error");
        setLoadError(messageOf(e));
      }
    }
  }, [owner]);

  useEffect(() => {
    void loadShop();
    void loadAdmin();
  }, [loadShop, loadAdmin]);

  // Back online after a failed load: try again by itself.
  useEffect(() => {
    const again = () => {
      if (shop === "error") void loadShop();
      if (admin === "error") void loadAdmin();
    };
    window.addEventListener("online", again);
    return () => window.removeEventListener("online", again);
  }, [shop, admin, loadShop, loadAdmin]);

  const signIn: Store["signIn"] = async (email, password) => {
    const r = await adminLogin(email.trim(), password);
    generation.current += 1;
    setSession({ token: r.token, mustChangePassword: r.mustChangePassword === true, expiresAt: r.expiresAt ?? undefined });
    setSignedOutNote("");
    if (r.mustChangePassword) setAdmin("idle");
    else void loadAdmin();
    return { mustChangePassword: r.mustChangePassword === true };
  };

  const changePassword: Store["changePassword"] = async (current, next) => {
    await owner((token) => adminChangePassword(token, current, next));
    const s = sessionRef.current;
    if (s) setSession({ ...s, mustChangePassword: false });
    void loadAdmin();
  };

  const signOut = () => {
    const s = sessionRef.current;
    if (s) adminLogout(s.token).catch(() => { /* the session ends here either way; the server's lapses in 30 days */ });
    expire("");
  };

  const refreshOrders = () => {
    const s = sessionRef.current;
    if (!s || s.mustChangePassword) return;
    const g = generation.current;
    owner(listOrders)
      .then((os) => {
        if (g === generation.current) setOrders(os.map((o) => toOrder(o, productsRef.current)));
      })
      .catch(() => { /* quiet: the list on screen stays; an ended session is handled by owner() */ });
  };

  const setOrderStatus: Store["setOrderStatus"] = async (ref, status) => {
    const order = orders.find((o) => o.ref === ref);
    if (order?.id === undefined) throw new ApiError("25", "Order not found.");
    try {
      const updated = await owner((token) => updateOrder(token, { orderId: order.id!, status: fromStatus(status) }));
      setOrders((list) => list.map((o) => (o.ref === ref ? toOrder(updated, productsRef.current) : o)));
    } catch (e) {
      // "This order changed while you were looking at it": show her what it is now.
      if (isApiError(e) && e.code === "106") refreshOrders();
      throw e;
    }
  };

  const saveProduct: Store["saveProduct"] = async (p) => {
    const body = fromProduct(p);
    const saved = toProduct(
      await owner((token) => (p.apiId !== undefined ? updateProduct(token, { ...body, productId: p.apiId }) : createProduct(token, body))),
    );
    setProducts((list) =>
      list.some((x) => x.apiId === saved.apiId) ? list.map((x) => (x.apiId === saved.apiId ? saved : x)) : [...list, saved],
    );
    return true;
  };

  const uploadPhoto: Store["uploadPhoto"] = async (image, filename) => {
    const sig = await owner(uploadSignature);
    return uploadToCloudinary(sig, image, filename);
  };

  const saveDelivery: Store["saveDelivery"] = async (d) => {
    const saved = toDelivery(await owner((token) => updateSetting(token, fromDelivery(d))));
    setDelivery(saved);
    return saved;
  };

  const startCheckout: Store["startCheckout"] = async (draft) => {
    let body;
    try {
      body = fromCheckout(draft);
    } catch {
      throw new ApiError("106", "Something in your cart is no longer available. Please check your cart.");
    }
    const o = await createOrder(body);
    // The order is placed even when Paystack didn't start (paymentUrl null): the checkout keeps its ref and pays it
    // through payAgain, never by placing another.
    const paymentUrl = o.paymentUrl && /^https:\/\//.test(o.paymentUrl) ? o.paymentUrl : null;
    return { order: toOrder(o, productsRef.current), paymentUrl };
  };

  const payAgain: Store["payAgain"] = async (ref, contact) => {
    const o = await payOrder(ref, contact, sessionRef.current?.token);
    if (!o.paymentUrl || !/^https:\/\//.test(o.paymentUrl)) throw new ApiError("22", "We couldn't start the payment. Please try again.");
    return o.paymentUrl;
  };

  const findOrder: Store["findOrder"] = async (ref, by) => {
    const o = by.reference
      ? await verifyOrder(by.reference) // asks Paystack, marks it PAID if the money arrived
      : await readOrder(ref, by.contact, sessionRef.current?.token);
    // order/verify says this in its responseMessage; call() returns only data, so it is repeated here.
    const message = by.reference && o.status === "AWAITING_PAYMENT" ? "We haven't received this payment yet." : "";
    return { order: toOrder(o, productsRef.current), message };
  };

  const placeOrder: Store["placeOrder"] = () => {
    throw new Error("placeOrder is the demo's; use startCheckout");
  };

  const { cart, addToCart, setQty, clearCart, cartOpen, setCartOpen, lastAdded } = cartState;
  return (
    <Ctx.Provider
      value={{
        products, saveProduct, uploadPhoto, delivery, saveDelivery,
        cart, addToCart, setQty, clearCart, cartOpen, setCartOpen, lastAdded,
        orders, placeOrder, startCheckout, payAgain, findOrder, setOrderStatus, refreshOrders,
        isAdmin: session !== null,
        mustChangePassword: session?.mustChangePassword === true,
        signIn, changePassword, signOut, signedOutNote,
        resetDemo: () => {},
        status: { shop, admin: session && !session.mustChangePassword ? admin : "idle" },
        loadError,
        retryLoad: () => {
          if (shop === "error") void loadShop();
          if (admin === "error") void loadAdmin();
        },
        reloadCatalogue: () => void loadShop(true),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
