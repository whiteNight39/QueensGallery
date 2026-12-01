import { useState, type FormEvent } from "react";
import { API_MODE } from "../../api/config";
import { messageOf } from "../../api/http";
import { Frame } from "../../components/Frame";
import { Skel } from "../../components/Skel";
import { useReady } from "../../loading";
import type { Product } from "../../data";
import { naira } from "../../format";
import { useStore } from "../../store";

// Shrinks a photo to at most `max` px on its long side. The demo keeps it in browser storage; with the API it is what
// goes to Cloudinary, so a phone photo uploads quickly on a poor connection.
function drawScaled(file: File, max: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

const resizeImage = async (file: File, max = 900) => (await drawScaled(file, max)).toDataURL("image/jpeg", 0.82);

// 1200 px: sharp enough for the largest frame (the stand-ins top out at 880 px), small enough to upload on a slow
// connection. The shop then asks Cloudinary for a 900 px WebP/AVIF copy (photos.ts).
const resizeForUpload = async (file: File, max = 1200) => {
  const canvas = await drawScaled(file, max);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/jpeg", 0.85));
};

const blank = (): Product => ({
  id: "p-" + Date.now(),
  name: "",
  category: "Cakes",
  blurb: "",
  options: [{ id: "std", label: "Standard", price: 0 }],
  art: "cake",
  visible: false,
});

function ProductEditor({ initial, onClose }: { initial: Product; onClose: () => void }) {
  const { saveProduct, uploadPhoto } = useStore();
  const [p, setP] = useState<Product>(initial);
  const [contents, setContents] = useState((initial.contents ?? []).join("\n"));
  const [warn, setWarn] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const isNew = !initial.name;

  const setOption = (i: number, patch: Partial<Product["options"][number]>) =>
    setP({ ...p, options: p.options.map((o, n) => (n === i ? { ...o, ...patch } : o)) });

  const onPhoto = async (file?: File) => {
    if (!file) return;
    if (!API_MODE) {
      try {
        setP({ ...p, image: await resizeImage(file) });
      } catch {
        setWarn("That file couldn't be read as an image.");
      }
      return;
    }
    // With the API: signed by the API, sent straight to Cloudinary, and its URL saved on the product with Save.
    setUploading(true);
    setWarn("");
    try {
      let image: Blob = file;
      let name = file.name || "photo.jpg";
      try {
        image = await resizeForUpload(file);
        name = "photo.jpg";
      } catch {
        /* the browser can't draw it (e.g. HEIC outside Safari): send the original, Cloudinary accepts it */
      }
      const url = await uploadPhoto(image, name);
      setP((cur) => ({ ...cur, image: url }));
    } catch (x) {
      setWarn(messageOf(x));
    }
    setUploading(false);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || uploading) return;
    const items = contents.split("\n").map((s) => s.trim()).filter(Boolean);
    setSaving(true);
    setWarn("");
    try {
      const stored = await saveProduct({ ...p, name: p.name.trim(), contents: items.length ? items : undefined });
      if (!stored) {
        alert("Saved for this visit, but the photo is too large for the demo to remember after a refresh.");
      }
      onClose();
    } catch (x) {
      setWarn(messageOf(x));
      setSaving(false);
    }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={isNew ? "New product" : `Edit ${initial.name}`}>
      <form className="modal__box modal__box--wide" onSubmit={submit}>
        <h2>{isNew ? "New product" : `Edit ${initial.name}`}</h2>

        <div className="editor">
          <div className="editor__photo">
            <Frame product={p} alt="" className="editor__art" sizes="220px" />
            {p.category === "Cakes" && (
              <p className="small muted">For the round frame, photograph the cake from directly above, in the middle of the picture.</p>
            )}
            <label className={"btn btn--ghost btn--block file-btn" + (uploading ? " is-busy" : "")} aria-busy={uploading || undefined}>
              <span className="btn__rest">{p.image ? "Change photo" : "Upload photo"}</span>
              {uploading && <span className="btn__busy"><i className="spin" />Uploading…</span>}
              <input type="file" accept="image/*" disabled={uploading} onChange={(e) => { void onPhoto(e.target.files?.[0]); if (API_MODE) e.target.value = ""; }} />
            </label>
            {p.image && <button type="button" className="link small" onClick={() => setP({ ...p, image: undefined })}>Remove photo</button>}
            {warn && <p className="small editor__warn" role="alert">{warn}</p>}
          </div>

          <div className="editor__fields">
            <div className="field"><label htmlFor="pe-name">Name</label><input id="pe-name" required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></div>
            <div className="field">
              <label htmlFor="pe-section">Section</label>
              <select id="pe-section" value={p.category} onChange={(e) => setP({ ...p, category: e.target.value as Product["category"], art: e.target.value === "Cakes" ? "cake" : "hamper" })}>
                <option>Cakes</option><option>Hampers</option>
              </select>
            </div>
            <div className="field"><label htmlFor="pe-blurb">Short description</label><textarea id="pe-blurb" rows={2} value={p.blurb} onChange={(e) => setP({ ...p, blurb: e.target.value })} /></div>

            <div className="field" role="group" aria-labelledby="pe-sizes">
              <span id="pe-sizes">Sizes and prices</span>
              {p.options.map((o, i) => (
                <div key={o.id} className="option-row">
                  <input aria-label="Size name" value={o.label} onChange={(e) => setOption(i, { label: e.target.value })} required />
                  <div className="money"><span>&#8358;</span><input aria-label="Price" type="number" min={0} step={500} value={o.price} onChange={(e) => setOption(i, { price: Number(e.target.value) })} required /></div>
                  {p.options.length > 1 && (
                    <button type="button" className="icon-btn" aria-label="Remove size" onClick={() => setP({ ...p, options: p.options.filter((_, n) => n !== i) })}>&times;</button>
                  )}
                </div>
              ))}
              <button type="button" className="link small" onClick={() => setP({ ...p, options: [...p.options, { id: "o-" + Date.now(), label: "", price: 0 }] })}>+ Add a size</button>
            </div>

            <div className="field">
              <label htmlFor="pe-contents">What's inside <em>(one per line, for hampers)</em></label>
              <textarea id="pe-contents" rows={5} value={contents} onChange={(e) => setContents(e.target.value)} />
            </div>

            <label className="check">
              <input type="checkbox" checked={p.visible} onChange={(e) => setP({ ...p, visible: e.target.checked })} />
              <span>Show in the shop</span>
            </label>
          </div>
        </div>

        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className={"btn btn--primary" + (saving ? " is-busy" : "")} disabled={saving || uploading}>
            <span className="btn__rest">Save</span>
            {saving && <span className="btn__busy"><i className="spin" />Saving…</span>}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AdminProducts() {
  const { products, saveProduct } = useStore();
  const [editing, setEditing] = useState<Product | null>(null);
  const ready = useReady("admin");
  // Hide/show: with the API a round trip, so one at a time per product and a refusal shown.
  const [toggling, setToggling] = useState<string | null>(null);
  const [toggleError, setToggleError] = useState("");
  const toggle = async (p: Product) => {
    if (toggling) return;
    setToggling(p.id);
    setToggleError("");
    try {
      await saveProduct({ ...p, visible: !p.visible });
    } catch (e) {
      setToggleError(messageOf(e));
    }
    setToggling(null);
  };

  return (
    <>
      <div className="page__head page__head--bar">
        <h1>Products</h1>
        <button className="btn btn--primary" onClick={() => setEditing(blank())} disabled={!ready}>New product</button>
      </div>
      <p className="muted">Only products marked <strong>Live</strong> appear in the shop.</p>
      {toggleError && <p className="panel settings-error" role="alert">{toggleError}</p>}

      {!ready ? (
        <div className="admin-products" aria-busy="true">
          {[0, 1, 2].map((n) => (
            <article key={n} className="admin-product panel panel--skel">
              <Skel w={76} h={76} r="50%" />
              <div className="admin-product__body">
                <Skel w="60%" h="1.5rem" />
                <Skel w="35%" h="1.3rem" />
                <Skel w="80%" h="1.3rem" />
                <Skel w={150} h={44} r={999} />
              </div>
            </article>
          ))}
        </div>
      ) : (

      <div className="admin-products">
        {products.map((p) => (
          <article key={p.id} className="admin-product panel">
            <Frame product={p} shape="thumb" alt="" />
            <div className="admin-product__body">
              <div className="admin-product__top">
                <h3>{p.name}</h3>
                <span className={"pill " + (p.visible ? "pill--done" : "pill--off")}>{p.visible ? "Live" : "Hidden"}</span>
              </div>
              <p className="muted small">{p.category}{!p.image && ", no photo yet"}</p>
              <p className="small">{p.options.map((o, i) => (
                <span key={i}>{i > 0 && ", "}<span className="admin-product__opt">{p.options.length > 1 ? `${o.label} ${naira(o.price)}` : naira(o.price)}</span></span>
              ))}</p>
              <div className="admin-product__actions">
                <button className="btn btn--ghost btn--sm" onClick={() => setEditing(p)}>Edit</button>
                <button className="link small" disabled={toggling !== null} aria-busy={toggling === p.id || undefined} onClick={() => void toggle(p)}>{p.visible ? "Hide from shop" : "Show in shop"}</button>
              </div>
            </div>
          </article>
        ))}
      </div>
      )}

      {editing && <ProductEditor key={editing.id} initial={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
