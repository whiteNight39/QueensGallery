import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { LatLng } from "../data";

// OpenStreetMap through Leaflet: free and no API key, fine for the demo.
// The fallback when no Google Maps key is set, or Google refuses the key.

const icon = (cls: string, label: string) =>
  L.divIcon({
    className: "",
    html: `<div class="map-pin ${cls}"><span>${label}</span></div>`,
    iconSize: [34, 44],
    iconAnchor: [17, 44],
  });

export interface MapPickerProps {
  center: LatLng; // where the map opens
  pin?: LatLng; // the draggable point (customer's spot, or the shop on the admin page)
  pinLabel: string;
  onPin: (p: LatLng) => void;
  fixed?: LatLng; // a non-draggable marker (the shop, on checkout)
  radiusKm?: number; // delivery area circle around `fixed`, or around `pin` when there is no `fixed`
}

export function OsmMap({ center, pin, pinLabel, onPin, fixed, radiusKm }: MapPickerProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pinMarker = useRef<L.Marker | null>(null);
  const fixedMarker = useRef<L.Marker | null>(null);
  const circle = useRef<L.Circle | null>(null);
  const onPinRef = useRef(onPin);
  onPinRef.current = onPin;

  useEffect(() => {
    const m = L.map(el.current!, { center: [center.lat, center.lng], zoom: 13, scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    m.on("click", (e: L.LeafletMouseEvent) => onPinRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
    map.current = m;
    return () => {
      m.remove();
      map.current = pinMarker.current = fixedMarker.current = circle.current = null;
    };
    // The map is created once; later prop changes move markers instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!fixed) {
      fixedMarker.current?.remove();
      fixedMarker.current = null;
      return;
    }
    if (!fixedMarker.current) {
      fixedMarker.current = L.marker([fixed.lat, fixed.lng], { icon: icon("map-pin--shop", "Shop"), interactive: false }).addTo(m);
    } else {
      fixedMarker.current.setLatLng([fixed.lat, fixed.lng]);
    }
  }, [fixed?.lat, fixed?.lng]);

  useEffect(() => {
    const m = map.current;
    const c = fixed ?? pin;
    if (!m) return;
    circle.current?.remove();
    circle.current = null;
    if (!c || !radiusKm) return;
    circle.current = L.circle([c.lat, c.lng], {
      radius: radiusKm * 1000, color: "#532029", weight: 1.5, fillColor: "#532029", fillOpacity: 0.05, dashArray: "6 6", interactive: false,
    }).addTo(m);
  }, [fixed?.lat, fixed?.lng, fixed ? 0 : pin?.lat, fixed ? 0 : pin?.lng, radiusKm]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!pin) {
      pinMarker.current?.remove();
      pinMarker.current = null;
      return;
    }
    if (!pinMarker.current) {
      const marker = L.marker([pin.lat, pin.lng], { draggable: true, autoPan: true, icon: icon("map-pin--you", pinLabel) }).addTo(m);
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        onPinRef.current({ lat: p.lat, lng: p.lng });
      });
      pinMarker.current = marker;
    } else {
      pinMarker.current.setLatLng([pin.lat, pin.lng]);
    }
    if (!m.getBounds().pad(-0.1).contains([pin.lat, pin.lng])) m.panTo([pin.lat, pin.lng]);
  }, [pin?.lat, pin?.lng, pinLabel]);

  return <div ref={el} className="map" role="application" aria-label="Map: tap to place the pin" />;
}
