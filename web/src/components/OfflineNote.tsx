import { useEffect, useState } from "react";

export function OfflineNote() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  if (online) return null;
  return (
    <p className="offline is-on" role="status">
      You are offline. Your cart is saved on this phone, and you can pay when you are back online.
    </p>
  );
}
