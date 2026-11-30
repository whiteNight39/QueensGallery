import { AdvancedMarker, Map, useMap, useMapsLibrary, type MapMouseEvent } from "@vis.gl/react-google-maps";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { LatLng } from "../data";
import type { MapPickerProps } from "./OsmMap";

// Google Maps with a place search, so customers can find landmarks they know ("GLT church", "Mayfair").
// Costs nothing under Google's monthly free usage: one map load per checkout, plus searches.

const MAP_ID = import.meta.env.VITE_GOOGLE_MAP_ID || "DEMO_MAP_ID";

const toLatLng = (p: google.maps.LatLng): LatLng => ({ lat: p.lat(), lng: p.lng() });

function Pin({ label, shop }: { label: string; shop?: boolean }) {
  return (
    <div className="map-pin-anchor">
      <div className={`map-pin ${shop ? "map-pin--shop" : "map-pin--you"}`}><span>{label}</span></div>
    </div>
  );
}

export function GoogleMap({ center, pin, pinLabel, onPin, fixed, radiusKm }: MapPickerProps) {
  const map = useMap();
  const circleAt = fixed ?? pin;

  // google.maps has no React circle; draw it on the map instance.
  useEffect(() => {
    if (!map || !circleAt || !radiusKm) return;
    const circle = new google.maps.Circle({
      map, center: circleAt, radius: radiusKm * 1000, clickable: false,
      strokeColor: "#532029", strokeOpacity: 0.7, strokeWeight: 1.5, fillColor: "#532029", fillOpacity: 0.05,
    });
    return () => circle.setMap(null);
  }, [map, circleAt?.lat, circleAt?.lng, radiusKm]);

  // Keep the pin in view when it moves from outside the map (current location, the admin's shop).
  useEffect(() => {
    if (map && pin && !map.getBounds()?.contains(pin)) map.panTo(pin);
  }, [map, pin?.lat, pin?.lng]);

  const goTo = (p: LatLng) => {
    onPin(p);
    map?.panTo(p);
    map?.setZoom(17);
  };

  return (
    <div className="map-picker">
      <PlaceSearch near={fixed ?? center} onPick={goTo} />
      <Map
        className="map"
        mapId={MAP_ID}
        defaultCenter={center}
        defaultZoom={13}
        gestureHandling="cooperative"
        clickableIcons={false}
        streetViewControl={false}
        fullscreenControl={false}
        onClick={(e: MapMouseEvent) => { if (e.detail.latLng) onPin(e.detail.latLng); }}
      >
        {fixed && <AdvancedMarker position={fixed} clickable={false}><Pin label="Shop" shop /></AdvancedMarker>}
        {pin && (
          <AdvancedMarker
            position={pin}
            draggable
            onDragEnd={(e: google.maps.MapMouseEvent) => { if (e.latLng) onPin(toLatLng(e.latLng)); }}
          >
            <Pin label={pinLabel} shop={pinLabel === "Shop"} />
          </AdvancedMarker>
        )}
      </Map>
    </div>
  );
}

// Our own input over Places Autocomplete (New), so it matches the site and Enter can't submit the checkout form.
function PlaceSearch({ near, onPick }: { near: LatLng; onPick: (p: LatLng) => void }) {
  const places = useMapsLibrary("places");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<google.maps.places.PlacePrediction[]>([]);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  // One token per search, ended by the place lookup, so Google bills it as one session.
  const token = useRef<google.maps.places.AutocompleteSessionToken>();
  const latest = useRef(0);
  const picked = useRef(""); // the chosen place's name, put in the box: not a new search

  useEffect(() => {
    if (!places || query.trim().length < 2 || query === picked.current) {
      setResults([]);
      return;
    }
    const n = ++latest.current;
    const t = setTimeout(async () => {
      if (!token.current) token.current = new places.AutocompleteSessionToken();
      try {
        const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: query, sessionToken: token.current, includedRegionCodes: ["ng"],
          locationBias: { center: near, radius: 20000 },
        });
        if (n !== latest.current) return;
        setResults(suggestions.flatMap((s) => (s.placePrediction ? [s.placePrediction] : [])));
        setActive(-1);
        setNote("");
      } catch {
        if (n === latest.current) setResults([]);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [places, query, near.lat, near.lng]);

  const pick = async (p: google.maps.places.PlacePrediction) => {
    picked.current = p.text.text;
    setQuery(p.text.text);
    setOpen(false);
    setResults([]);
    latest.current++;
    try {
      const place = p.toPlace();
      await place.fetchFields({ fields: ["location"] });
      if (place.location) onPick(toLatLng(place.location));
      setNote("Now drag the pin to your exact gate.");
    } catch {
      setNote("We couldn't find that place. Tap the map instead.");
    } finally {
      token.current = undefined;
    }
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault(); // inside the checkout form: never submit it from here
      const p = results[active] ?? results[0];
      if (p) void pick(p);
    } else if (e.key === "ArrowDown" && results.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length) {
      e.preventDefault();
      setActive((a) => (a <= 0 ? results.length - 1 : a - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const showList = open && results.length > 0;
  return (
    <div className="place-search">
      <input
        type="search"
        role="combobox"
        aria-label="Search for a place"
        aria-expanded={showList}
        aria-controls="place-search-list"
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `place-${active}` : undefined}
        placeholder="Search a place, e.g. GLT church or Mayfair"
        autoComplete="off"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKey}
      />
      {showList && (
        <ul id="place-search-list" role="listbox" className="place-search__list">
          {results.map((p, i) => (
            <li
              key={p.placeId}
              id={`place-${i}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? "is-active" : ""}
              onMouseDown={(e) => { e.preventDefault(); void pick(p); }}
            >
              <strong>{p.mainText?.text ?? p.text.text}</strong>
              {p.secondaryText && <span>{p.secondaryText.text}</span>}
            </li>
          ))}
        </ul>
      )}
      {note && <p className="muted small place-search__note">{note}</p>}
    </div>
  );
}
