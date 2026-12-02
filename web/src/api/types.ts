// The API's shapes, exactly as the Kotlin models in api/src/main/kotlin/com/queensgallery/model send and expect them.
// Money is naira as a number, dates are yyyy-MM-dd, phones come back as +234…
// Map them to the site's own types in map.ts, nowhere else.

/** Every response: HTTP 200, success only when responseCode is "00". */
export interface ApiEnvelope<T> {
  responseCode: string;
  responseMessage: string;
  data?: T;
}

// ---- Owner sign-in (AdminAuthController) ----

export interface ApiAdmin {
  adminId: number | null;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
}

export interface ApiLoginRequest {
  email: string;
  password: string;
}

export interface ApiLoginResponse {
  token: string;
  expiresAt: string | null;
  mustChangePassword: boolean;
  admin: ApiAdmin;
}

export interface ApiPasswordChangeRequest {
  currentPassword: string;
  newPassword: string; // 8 to 64 characters
}

// ---- Products (ProductController) ----

export interface ApiProductOption {
  productOptionId: number | null;
  code: string | null;
  label: string | null;
  price: number | null;
}

export interface ApiProduct {
  productId: number | null;
  code: string | null;
  name: string | null;
  category: string | null;
  blurb: string | null;
  art: string | null;
  imageUrl: string | null;
  visible: boolean | null;
  options: ApiProductOption[];
  contents: string[];
}

export interface ApiProductOptionRequest {
  code?: string; // send it back to edit an existing size in place; leave it out for a new size
  label: string;
  price: number;
}

export interface ApiProductCreateRequest {
  name: string;
  category: string;
  blurb: string | null;
  art: "cake" | "hamper" | "basket" | null;
  imageUrl: string | null; // only https://res.cloudinary.com/<our cloud>/… is accepted
  visible: boolean;
  options: ApiProductOptionRequest[];
  contents: string[];
}

export interface ApiProductUpdateRequest extends ApiProductCreateRequest {
  productId: number;
}

/** POST product/upload-signature: post these, with the file, straight to uploadUrl. */
export interface ApiUploadSignature {
  uploadUrl: string;
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
}

// ---- Settings (SettingController) ----

export interface ApiDeliveryBand {
  upToKm: number | null;
  fee: number | null;
}

export interface ApiSetting {
  shopLatitude: number | null;
  shopLongitude: number | null;
  pickupAddress: string | null;
  noticeDays: number | null;
  orderDeadline: string | null;
  lastDate: string | null;
  whatsapp: string | null;
  phone: string | null;
  instagram: string | null;
  tiktok: string | null;
  bands: ApiDeliveryBand[];
  zones: ApiDeliveryZone[];
}

export interface ApiDeliveryZone {
  code: string | null;
  name: string | null;
  fee: number | null;
  byDistance: boolean | null;
  offered: boolean | null;
}

export interface ApiSettingUpdateRequest {
  shopLatitude: number;
  shopLongitude: number;
  pickupAddress: string;
  noticeDays: number;
  orderDeadline: string | null;
  lastDate: string | null;
  whatsapp: string | null;
  phone: string | null;
  instagram: string | null;
  tiktok: string | null;
  bands: { upToKm: number; fee: number }[];
  zones: { code: string | null; name: string; fee: number | null; byDistance: boolean }[];
}

// ---- Orders (OrderController) ----

export type ApiOrderStatus =
  | "AWAITING_PAYMENT" | "PAID" | "OUT_FOR_DELIVERY" | "DELIVERED" | "READY_FOR_PICKUP" | "COLLECTED" | "CANCELLED";

export interface ApiOrderItem {
  productId: number | null;
  productOptionId: number | null;
  name: string | null;
  optionLabel: string | null;
  price: number | null;
  quantity: number | null;
  lineTotal: number | null;
}

export interface ApiOrder {
  orderId: number | null;
  ref: string | null;
  status: ApiOrderStatus | null;
  fulfilment: "DELIVERY" | "PICKUP" | null;
  date: string | null;
  customerName: string | null;
  customerPhone: string | null;
  customerEmail: string | null;
  isGift: boolean | null;
  recipientName: string | null;
  recipientPhone: string | null;
  surprise: boolean | null;
  cardMessage: string | null;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
  address: string | null;
  deliveryZone: string | null;
  notes: string | null;
  subtotal: number | null;
  deliveryFee: number | null;
  total: number | null;
  paidAt: string | null;
  createdAt: string | null;
  items: ApiOrderItem[];
  /**
   * order/create: Paystack's page, send the buyer here. null when Paystack wouldn't start the payment: the order is
   * placed all the same, so keep its ref and pay it through order/pay. Absent elsewhere.
   */
  paymentUrl: string | null;
}

/** order/pay: only the ref and a fresh Paystack page, never the order's details. */
export interface ApiOrderPayment {
  ref: string | null;
  paymentUrl: string | null;
}

/** Checkout. Never prices or totals: the server works them out. */
export interface ApiOrderCreateRequest {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  isGift: boolean;
  recipientName: string | null;
  recipientPhone: string | null;
  surprise: boolean;
  cardMessage: string | null;
  fulfilment: "DELIVERY" | "PICKUP";
  zone: string | null; // delivery: the place's code
  latitude: number | null; // pickup: null
  longitude: number | null;
  address: string | null;
  notes: string | null;
  date: string;
  items: { productId: number; productOptionId: number; quantity: number }[];
}

export interface ApiOrderUpdateRequest {
  orderId: number;
  status: ApiOrderStatus;
}
