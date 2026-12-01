// What checkout keeps in sessionStorage. Same tab only, so it survives the trip to Paystack and back
// (and a reload) but not a new device or a closed tab.

// What the buyer has typed survives a reload, or the phone dropping the tab while they check WhatsApp.
export const DRAFT_KEY = "qg.v6.checkout";
// API mode: the order just placed and the email it was placed with, so the confirmation page can look it up
// (GET order/{ref} needs the order's email or phone).
const PENDING_KEY = "qg.api.pending";

/** The form, and (API mode) the order it placed: done with once paid. */
export function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
    sessionStorage.removeItem(PLACED_KEY);
  } catch {
    /* nothing saved */
  }
}

export function rememberPending(ref: string, contact: string) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ ref, contact }));
  } catch {
    /* private mode: the confirmation page asks Paystack's reference instead */
  }
}

// API mode: the order the checkout form last placed, with a key of what was in the form and cart. Paying again with
// nothing changed (back from Paystack, even after a reload) pays this order instead of placing another.
const PLACED_KEY = "qg.api.placed";

export function savePlaced<T>(placed: T) {
  try {
    sessionStorage.setItem(PLACED_KEY, JSON.stringify(placed));
  } catch {
    /* private mode: a reload then places a new order */
  }
}

export function loadPlaced<T>(): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(PLACED_KEY) ?? "null") as T | null;
  } catch {
    return null;
  }
}

/** The contact for this order ref, if this tab placed it. */
export function pendingContact(ref: string): string | undefined {
  try {
    const p = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? "null") as { ref?: string; contact?: string } | null;
    return p && p.ref === ref ? p.contact : undefined;
  } catch {
    return undefined;
  }
}
