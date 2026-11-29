import { lazy, Suspense } from "react";
import type { MapPickerProps } from "./OsmMap"; // type-only: does not pull Leaflet in
export const MAP_HAS_SEARCH = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
const Inner = lazy(() => import("./MapPicker").then((m) => ({ default: m.MapPicker })));
export function MapPicker(props: MapPickerProps) {
  return (
    <Suspense fallback={<div className="map-load" role="status"><i className="spin" />Loading the map</div>}>
      <Inner {...props} />
    </Suspense>
  );
}
