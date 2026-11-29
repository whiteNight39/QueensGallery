import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { CartDrawer } from "./components/CartDrawer";
import { ModeButton } from "./components/ModeButton";
import { AddedToast, CartFab, DemoBanner, SiteFooter, SiteHeader } from "./components/SiteHeader";
import { Checkout } from "./pages/Checkout";
import { Confirmation } from "./pages/Confirmation";
import { Shop } from "./pages/Shop";
import { AdminDelivery } from "./pages/admin/AdminDelivery";
import { AdminLayout, AdminLogin } from "./pages/admin/AdminLayout";
import { AdminOrderDetail, AdminOrders } from "./pages/admin/AdminOrders";
import { AdminProducts } from "./pages/admin/AdminProducts";
import { StoreProvider } from "./store";
import "./styles.css";
import "./styles/index.css";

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
      </HashRouter>
    </StoreProvider>
  </StrictMode>,
);
