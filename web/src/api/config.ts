// Which mode the site was built in. Vite replaces these at build time, so the demo build carries no API code paths.
//   VITE_API_URL unset  = the localStorage demo (GitHub Pages).
//   VITE_API_URL set    = the real shop, talking to the API at that address (no trailing slash needed).
//   VITE_API_STAGE      = the API's {stage} route prefix, "dev" or "prod" (default "prod"). It must match the API's app.stage,
//                         or every call gets a 404 (StageEnforcementFilter).

export const API_URL = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");
export const API_STAGE = (import.meta.env.VITE_API_STAGE ?? "").trim() || "prod";
// Written so the build can fold it to a constant: the demo build then leaves the API code out altogether.
export const API_MODE = !!import.meta.env.VITE_API_URL;
