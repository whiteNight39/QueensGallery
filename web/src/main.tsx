import { lazy, StrictMode, Suspense, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { CartDrawer } from "./components/CartDrawer";
import { Logomark } from "./components/Brand";
import { ModeButton } from "./components/ModeButton";
import { OfflineNote } from "./components/OfflineNote";
import { AddedToast, CartFab, DemoBanner, SiteFooter, SiteHeader } from "./components/SiteHeader";
import { Checkout } from "./pages/Checkout";
import { Confirmation } from "./pages/Confirmation";
import { Shop } from "./pages/Shop";
import { StoreProvider } from "./store";
import "./styles.css";
import "./styles/index.css";

const AdminDelivery = lazy(() => import("./pages/admin/AdminDelivery").then((m) => ({ default: m.AdminDelivery })));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout").then((m) => ({ default: m.AdminLayout })));
const AdminLogin = lazy(() => import("./pages/admin/AdminLayout").then((m) => ({ default: m.AdminLogin })));
const AdminOrderDetail = lazy(() => import("./pages/admin/AdminOrders").then((m) => ({ default: m.AdminOrderDetail })));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders").then((m) => ({ default: m.AdminOrders })));
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts").then((m) => ({ default: m.AdminProducts })));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" }); // newer Chrome returns a promise here; it must not become the effect's cleanup
  }, [pathname]);
  return null;
}

function ShopLayout() {
  return (
    <>
      <ModeButton /> {/* temporary: Task 2.1 moves it into the header */}
      <DemoBanner />
      <SiteHeader />
      <OfflineNote />
      <Outlet />
      <SiteFooter />
      <CartFab />
      <AddedToast />
      <CartDrawer />
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StoreProvider>
      <HashRouter>
        <ScrollToTop />
        <Suspense fallback={<div className="boot" role="status" aria-label="Loading"><Logomark /></div>}>
        <Routes>
          <Route element={<ShopLayout />}>
            <Route path="/" element={<Shop />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order/:ref" element={<Confirmation />} />
            <Route path="*" element={<Shop />} />
          </Route>
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="orders" element={<AdminOrders />} />
            <Route path="orders/:ref" element={<AdminOrderDetail />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="settings" element={<AdminDelivery />} />
            <Route path="delivery" element={<Navigate to="/admin/settings" replace />} />
          </Route>
        </Routes>
        </Suspense>
      </HashRouter>
    </StoreProvider>
  </StrictMode>,
);
