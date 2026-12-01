import { useState, type FormEvent } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { API_MODE } from "../../api/config";
import { isApiError, messageOf } from "../../api/http";
import { useStore } from "../../store";
import { Logomark, WordmarkStacked } from "../../components/Brand";
import { ModeButton } from "../../components/ModeButton";
import { OfflineNote } from "../../components/OfflineNote";

const MIN_PASSWORD = 8; // the API's rule for a new password: 8 to 64 characters
const MAX_PASSWORD = 64;

export function AdminLogin() {
  const { isAdmin, mustChangePassword, signIn, changePassword, signOut, signedOutNote } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState(API_MODE ? "" : "owner@queensgallery.ng");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // The temporary password she just signed in with is the "current" one; after a reload it must be typed again.
  const [haveCurrent, setHaveCurrent] = useState(false);

  if (isAdmin && !mustChangePassword) return <Navigate to="/admin/orders" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { mustChangePassword: mustChange } = await signIn(email, password);
      if (!mustChange) navigate("/admin/orders");
      else setHaveCurrent(true);
    } catch (x) {
      setError(messageOf(x));
    }
    setBusy(false);
  };

  // API mode, first sign-in: the temporary password must be changed before anything else works.
  const submitChange = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (newPassword.length < MIN_PASSWORD || newPassword.length > MAX_PASSWORD) return setError(`Use ${MIN_PASSWORD} to ${MAX_PASSWORD} characters for the new password.`);
    if (newPassword !== confirmPassword) return setError("The two new passwords don't match.");
    setBusy(true);
    setError("");
    try {
      await changePassword(password, newPassword);
      setPassword("");
      navigate("/admin/orders");
    } catch (x) {
      setError(messageOf(x));
      if (isApiError(x) && x.code === "86") {
        // "Your current password isn't right": let her type it.
        setHaveCurrent(false);
        setPassword("");
      }
    }
    setBusy(false);
  };

  const busyButton = (rest: string, doing: string) => (
    <button className={"btn btn--primary btn--block" + (busy ? " is-busy" : "")} type="submit" disabled={busy}>
      <span className="btn__rest">{rest}</span>
      {busy && <span className="btn__busy"><i className="spin" />{doing}</span>}
    </button>
  );

  return (
    <main className="admin-login room">
      <div className="room__wall" aria-hidden="true" />
      <div className="room__vig" aria-hidden="true" />
      <ModeButton />
      {isAdmin && mustChangePassword ? (
        <form className="panel admin-login__box" onSubmit={submitChange} noValidate>
          <div>
            <WordmarkStacked title="Queensgallery" />
            <p className="small muted admin-login__tag">Choose your own password</p>
          </div>
          <p className="small muted">You signed in with a temporary password. Choose a new one of {MIN_PASSWORD} to {MAX_PASSWORD} characters to continue.</p>
          {!haveCurrent && (
            <div className="field"><label htmlFor="al-current">Temporary password</label><input id="al-current" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          )}
          <div className="field"><label htmlFor="al-new">New password</label><input id="al-new" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} maxLength={MAX_PASSWORD} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></div>
          <div className="field"><label htmlFor="al-confirm">New password again</label><input id="al-confirm" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} /></div>
          {error && <p className="field-error" role="alert">{error}</p>}
          {busyButton("Save and continue", "Saving…")}
          <button type="button" className="link small" onClick={() => { signOut(); setPassword(""); setHaveCurrent(false); setError(""); }}>Sign out</button>
        </form>
      ) : (
        <form className="panel admin-login__box" onSubmit={submit}>
          <div>
            <WordmarkStacked title="Queensgallery" />
            <p className="small muted admin-login__tag">Shop admin</p>
          </div>
          {signedOutNote && <p className="small muted" role="status">{signedOutNote}</p>}
          <div className="field"><label htmlFor="al-email">Email</label><input id="al-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="field"><label htmlFor="al-password">Password</label><input id="al-password" type="password" autoComplete="current-password" required={API_MODE} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={API_MODE ? undefined : "Any password works in the demo"} /></div>
          {error && <p className="field-error" role="alert">{error}</p>}
          {API_MODE ? busyButton("Sign in", "Signing in…") : <button className="btn btn--primary btn--block" type="submit">Sign in</button>}
          <Link className="link small" to="/">Back to the shop</Link>
        </form>
      )}
    </main>
  );
}

export function AdminLayout() {
  const { isAdmin, mustChangePassword, signOut, resetDemo, orders } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Signed out (or the session ended: the store signs her out on a 107), or still on the temporary password.
  if (!isAdmin || mustChangePassword) return <Navigate to="/admin" replace />;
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
            {!API_MODE && (
              <button
                type="button"
                className="adminbar__btn"
                onClick={() => { if (confirm("Reset the demo? Orders and product edits go back to the samples.")) resetDemo(); }}
              >Reset demo</button>
            )}
            <button type="button" className="adminbar__btn" onClick={() => { signOut(); navigate("/admin"); }}>Sign out</button>
          </div>
        </div>
      </header>
      <OfflineNote admin />
      <main key={pathname} className="wrap page page-in"><Outlet /></main>
    </>
  );
}
