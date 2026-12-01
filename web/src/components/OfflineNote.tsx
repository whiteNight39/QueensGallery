import { useEffect, useState } from "react";
import { useStore } from "../store";

/** `admin`: also report the owner's orders failing to load (the admin pages pass it; the shop doesn't). */
export function OfflineNote({ admin = false }: { admin?: boolean }) {
  const [online, setOnline] = useState(() => navigator.onLine);
  const { loadError, status, retryLoad } = useStore();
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
  if (!online) {
    return (
      <p className="offline is-on" role="status">
        You are offline. Your cart is saved on this phone, and you can pay when you are back online.
      </p>
    );
  }
  // With the API: the catalogue, settings or orders failed to load. The screens keep their skeletons underneath.
  // Never shown in the demo, whose loads can't fail.
  if (status.shop === "error" || (admin && status.admin === "error")) {
    return (
      <p className="offline is-on" role="alert">
        {loadError || "We couldn't load the shop."}{" "}
        <button type="button" className="link" onClick={retryLoad}>Try again</button>
      </p>
    );
  }
  return null;
}
