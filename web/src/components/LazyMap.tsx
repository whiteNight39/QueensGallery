import { lazy, Suspense } from "react";
import type { MapPickerProps } from "./OsmMap"; // type-only: does not pull Leaflet in
export const MAP_HAS_SEARCH = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
const Inner = lazy(() => import("./MapPicker").then((m) => ({ default: m.MapPicker })));
export function MapPicker(props: MapPickerProps) {
  return (
    <Suspense fallback={<MapFallback />}>
      <Inner {...props} />
    </Suspense>
  );
}

// With a Google key the real picker has a place-search input above the map; reserve its room so nothing drops when the chunk arrives.
function MapFallback() {
  const load = <div className="map-load" role="status"><i className="spin" />Loading the map</div>;
  if (!MAP_HAS_SEARCH) return load;
  return (
    <div className="map-picker">
      <div className="place-search-hold skel" aria-hidden="true" />
      {load}
    </div>
  );
}
