import { ApiError, call, fetchWithTimeout } from "./http";
import type {
  ApiAdmin, ApiLoginResponse, ApiOrder, ApiOrderCreateRequest, ApiOrderPayment, ApiOrderUpdateRequest, ApiProduct,
  ApiProductCreateRequest, ApiProductUpdateRequest, ApiSetting, ApiSettingUpdateRequest, ApiUploadSignature,
} from "./types";

// One function per route, named after it. Routes and fields are from the controllers and models in
// api/src/main/kotlin/com/queensgallery; api/docs/fe/README.md describes them.
// `token` is the owner's session; public routes take it too, because the API then includes hidden products
// and lets her read any order.

type Token = string | null | undefined;

// ---- Owner sign-in ----
export const adminLogin = (email: string, password: string) =>
  call<ApiLoginResponse>("admin/login", { body: { email, password } });
export const adminLogout = (token: string) => call<void>("admin/logout", { method: "POST", token, retries: 0 });
export const adminMe = (token: string) => call<ApiAdmin>("admin/me", { token });
export const adminChangePassword = (token: string, currentPassword: string, newPassword: string) =>
  call<void>("admin/password", { body: { currentPassword, newPassword }, token });

// ---- Products ----
export const listProducts = (token?: Token) => call<ApiProduct[]>("product", { token });
export const createProduct = (token: string, body: ApiProductCreateRequest) => call<ApiProduct>("product/create", { body, token });
export const updateProduct = (token: string, body: ApiProductUpdateRequest) => call<ApiProduct>("product/update", { body, token });
export const uploadSignature = (token: string) => call<ApiUploadSignature>("product/upload-signature", { method: "POST", token });

// ---- Settings ----
export const readSetting = () => call<ApiSetting>("setting");
export const updateSetting = (token: string, body: ApiSettingUpdateRequest) => call<ApiSetting>("setting/update", { body, token });

// ---- Orders ----
// Creating an order also starts the Paystack payment on the server, so give it longer.
export const createOrder = (body: ApiOrderCreateRequest) => call<ApiOrder>("order/create", { body, timeoutMs: 30000 });
// Refs are guessable, so paying again needs the order's email or phone too (the owner's token needs none).
export const payOrder = (orderRef: string, contact?: string, token?: Token) =>
  call<ApiOrderPayment>("order/pay", { body: { orderRef, contact }, token, timeoutMs: 30000 });
export const verifyOrder = (reference: string) => call<ApiOrder>("order/verify", { body: { reference }, timeoutMs: 30000 });
export const readOrder = (ref: string, contact?: string, token?: Token) =>
  call<ApiOrder>(`order/${encodeURIComponent(ref)}`, { query: { contact }, token });
export const listOrders = (token: string) => call<ApiOrder[]>("order", { token });
export const updateOrder = (token: string, body: ApiOrderUpdateRequest) => call<ApiOrder>("order/update", { body, token });

// ---- Cloudinary (not our API) ----

/**
 * Step 2 of a photo upload: the file goes straight from the browser to Cloudinary with the signed fields,
 * exactly as the API gave them (it signs allowed_formats, folder and timestamp). Returns Cloudinary's secure_url.
 */
export async function uploadToCloudinary(sig: ApiUploadSignature, file: Blob, filename = "photo.jpg"): Promise<string> {
  const form = new FormData();
  form.append("file", file, filename);
  form.append("api_key", sig.apiKey);
  form.append("timestamp", String(sig.timestamp));
  form.append("folder", sig.folder);
  form.append("allowed_formats", sig.allowedFormats);
  form.append("signature", sig.signature);
  const res = await fetchWithTimeout(sig.uploadUrl, { method: "POST", body: form, credentials: "omit" }, 90000);
  let body: { secure_url?: string; error?: { message?: string } } | undefined;
  try {
    body = await res.json();
  } catch {
    body = undefined;
  }
  if (!res.ok || !body?.secure_url) {
    // Cloudinary's own words, e.g. "Invalid image file" or "Stale request": not secrets, fine to show.
    const why = body?.error?.message;
    throw new ApiError(`CLOUDINARY_${res.status}`, why ? `The photo didn't upload: ${why}` : "The photo didn't upload. Please try again.");
  }
  return body.secure_url;
}
