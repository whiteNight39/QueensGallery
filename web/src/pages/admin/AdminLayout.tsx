import { useState, type FormEvent } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../../store";
import { Logomark, WordmarkStacked } from "../../components/Brand";
import { ModeButton } from "../../components/ModeButton";
import { OfflineNote } from "../../components/OfflineNote";

export function AdminLogin() {
  const { isAdmin, setAdmin } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState("owner@queensgallery.ng");
  const [password, setPassword] = useState("");

  if (isAdmin) return <Navigate to="/admin/orders" replace />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setAdmin(true);
    navigate("/admin/orders");
  };

  return (
    <main className="admin-login room">
      <div className="room__wall" aria-hidden="true" />
      <div className="room__vig" aria-hidden="true" />
      <ModeButton />
      <form className="panel admin-login__box" onSubmit={submit}>
        <div>
          <WordmarkStacked title="Queensgallery" />
          <p className="small muted admin-login__tag">Shop admin</p>
        </div>
        <div className="field"><label htmlFor="al-email">Email</label><input id="al-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="field"><label htmlFor="al-password">Password</label><input id="al-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Any password works in the demo" /></div>
        <button className="btn btn--primary btn--block" type="submit">Sign in</button>
        <Link className="link small" to="/">Back to the shop</Link>
      </form>
    </main>
  );
}

export function AdminLayout() {
  const { isAdmin, setAdmin, resetDemo, orders } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (!isAdmin) return <Navigate to="/admin" replace />;
  const toDeliver = orders.filter((o) => o.status === "Paid").length;

  return (
    <>
      <header className="adminbar">
        <div className="wrap adminbar__in">
          <Link to="/admin/orders" className="adminbar__logo" aria-label="Shop admin">
            <Logomark />
            <span className="adminbar__name">Shop admin</span>
          </Link>
          <nav aria-label="Admin">
            <NavLink to="/admin/orders">Orders{toDeliver > 0 && <span className="count">{toDeliver}</span>}</NavLink>
            <NavLink to="/admin/products">Products</NavLink>
            <NavLink to="/admin/settings">Settings</NavLink>
            <Link to="/" target="_blank" rel="noreferrer">View shop</Link>
          </nav>
          <div className="adminbar__actions">
            <ModeButton />
            <button
              type="button"
              className="adminbar__btn"
              onClick={() => { if (confirm("Reset the demo? Orders and product edits go back to the samples.")) resetDemo(); }}
            >Reset demo</button>
            <button type="button" className="adminbar__btn" onClick={() => { setAdmin(false); navigate("/admin"); }}>Sign out</button>
          </div>
        </div>
      </header>
      <OfflineNote />
      <main key={pathname} className="wrap page page-in"><Outlet /></main>
    </>
  );
}
