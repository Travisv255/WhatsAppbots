import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Admin from "./Admin.jsx";
import Track from "./Track.jsx";

const URL_ = import.meta.env.VITE_SUPABASE_URL, KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const FEE = 3000; // keep equal to the fee in the SQL function
const tzs = (n) => `TZS ${Number(n).toLocaleString("en-US")}`;
const icons = { Burgers: "🍔", Pizza: "🍕", Chicken: "🍗", "Main Dishes": "🍛", Drinks: "🥤" };
const btn = "rounded-full bg-ink px-5 py-3 font-semibold text-white disabled:opacity-40";
const session = new URLSearchParams(location.search).get("session");
const isOrderPage = Boolean(session);

function load() { try { return JSON.parse(localStorage.getItem("cart")) || {}; } catch { return {}; } }

function App() {
  const [menu, setMenu] = useState(null), [error, setError] = useState("");
  const [cat, setCat] = useState("All"), [cart, setCart] = useState(load);
  const [form, setForm] = useState({ name: "", contact: "", type: "delivery", address: "", notes: "" });
  const [detail, setDetail] = useState(null), [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false), [order, setOrder] = useState(null);

  useEffect(() => {
    fetch(`${URL_}/rest/v1/products?select=slug,name,description,price,image_url,is_featured,categories(name)&order=name`, { headers })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setMenu)
      .catch(() => setError("The menu could not load. Check your connection and refresh."));
  }, []);
  useEffect(() => { try { localStorage.setItem("cart", JSON.stringify(cart)); } catch {} }, [cart]);

  const add = (slug, d) => setCart((c) => {
    const q = Math.min(20, (c[slug] || 0) + d), next = { ...c, [slug]: q };
    if (q <= 0) delete next[slug];
    return next;
  });
  const lines = (menu || []).filter((p) => cart[p.slug]);
  const subtotal = lines.reduce((s, p) => s + p.price * cart[p.slug], 0);
  const fee = form.type === "delivery" ? FEE : 0;

  async function pay(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const r = await fetch(`${URL_}/functions/v1/create-order`, {
        method: "POST", headers,
        body: JSON.stringify({ session, ...form, items: lines.map((p) => ({ slug: p.slug, qty: cart[p.slug] })) }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setOrder({ ...data, lines: lines.map((p) => `${cart[p.slug]} × ${p.name}`), name: form.name });
      setCart({});
    } catch (x) { setError(x.message || "The order was not sent. Try again."); }
    setBusy(false);
  }

  if (order) return (
    <main className="mx-auto max-w-md p-6 text-center">
      <p className="text-5xl">✅</p>
      <h1 className="my-3 text-2xl font-semibold">Order {order.order_number} confirmed</h1>
      <p>Thank you, {order.name}.</p>
      {order.lines.map((l) => <p key={l}>{l}</p>)}
      <p className="my-3 text-xl font-semibold">{tzs(order.total)}</p>
      <p className="text-muted">Demo payment only. No money was transferred. To track this order, reply 2 on WhatsApp.</p>
      {!order.whatsapp_sent && <p className="mt-3 text-red-600">The WhatsApp confirmation could not be sent. Keep your order number.</p>}
    </main>
  );

  const set = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  return (
    <>
      {isOrderPage ? (
        <header className="bg-gradient-to-br from-ink via-ink to-neutral-800 px-5 py-7 text-white sm:px-8 sm:py-10">
          <div className="mx-auto max-w-6xl">
            <div className="flex items-center justify-between gap-4">
              <p className="font-semibold text-gold">Tasty Restaurant</p>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium">WhatsApp order</span>
            </div>
            <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">Choose your favourite meal</h1>
            <p className="mt-2 max-w-lg text-sm text-white/70 sm:text-base">Pick your dishes, add them to your order, then confirm your delivery details.</p>
          </div>
        </header>
      ) : (
        <>
          <header className="bg-ink px-5 py-10 text-white">
            <div className="mx-auto max-w-5xl">
              <nav className="flex flex-wrap items-center gap-x-4 gap-y-2"><p className="w-full font-semibold text-gold sm:w-auto sm:flex-1">Tasty Restaurant</p><a href="#menu">Menu</a><a href="#track">Track</a><a href="#contact">Contact</a></nav>
              <h1 className="my-3 max-w-lg text-4xl font-semibold">Dinner is one message away.</h1>
              <a href="#menu" className="inline-block rounded-full bg-gold px-6 py-3 font-semibold text-ink">Order now</a>
            </div>
          </header>
          <section className="mx-auto max-w-5xl p-5">
            <p className="mb-6">Fresh Tanzanian favourites and classics, ordered straight from WhatsApp.</p>
            <h2 className="mb-2 text-xl font-semibold">Featured meals</h2>
            <div className="flex gap-3 overflow-x-auto">
              {(menu || []).filter((p) => p.is_featured).map((p) => <button key={p.slug} className="min-w-[10rem] rounded-2xl bg-white p-4 text-left" onClick={() => { setDetail(p); setQty(1); }}><span className="text-4xl">{icons[p.categories.name]}</span><br />{p.name}<br /><b>{tzs(p.price)}</b></button>)}
            </div>
            <p className="mt-4 rounded-2xl bg-gold/20 p-4">Sample offer: ask about our weekend family platter.</p>
          </section>
        </>
      )}
      {detail && (
        <div role="dialog" aria-modal="true" aria-label={detail.name} className="fixed inset-0 z-10 flex items-end justify-center bg-black/60 sm:items-center">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5 sm:max-h-[85dvh] sm:p-6">
            <button className="float-right underline" onClick={() => setDetail(null)}>Close</button>
            {detail.image_url ? <img src={detail.image_url} alt={detail.name} className="mt-8 w-full rounded-2xl" /> : <p className="text-8xl">{icons[detail.categories.name]}</p>}
            <h2 className="text-2xl font-semibold">{detail.name}</h2>
            <p className="text-muted">{detail.description}</p>
            <p className="my-3 font-semibold">{tzs(detail.price)}</p>
            <div className="mb-3 flex items-center gap-4">
              <button aria-label="Less" className="h-10 w-10 rounded-full border" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><b>{qty}</b>
              <button aria-label="More" className="h-10 w-10 rounded-full border" onClick={() => setQty(Math.min(20, qty + 1))}>+</button>
            </div>
            <button className={`${btn} w-full`} onClick={() => { add(detail.slug, qty); setDetail(null); }}>Add to cart</button>
          </div>
        </div>
      )}
      <main id="menu" className={`mx-auto grid gap-6 p-4 sm:p-6 ${isOrderPage ? "max-w-6xl lg:grid-cols-[minmax(0,1fr)_380px]" : "max-w-5xl gap-8 lg:grid-cols-[1fr_360px]"}`}>
        <section>
          {isOrderPage && <h2 className="mb-1 text-xl font-semibold">Our menu</h2>}
          {isOrderPage && <p className="mb-4 text-sm text-muted">Tap a meal to see details or add it straight to your order.</p>}
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
            {["All", ...Object.keys(icons)].map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition ${cat === c ? "border-ink bg-ink text-white shadow-sm" : "border-neutral-200 bg-white text-ink"}`}>{c}</button>
            ))}
          </div>
          {!menu && !error && <p className="animate-pulse text-muted">Loading menu…</p>}
          <div className={`grid gap-4 ${isOrderPage ? "sm:grid-cols-2 xl:grid-cols-3" : "sm:grid-cols-2"}`}>
            {(menu || []).filter((p) => cat === "All" || p.categories.name === cat).map((p) => (
              <article key={p.slug} className={`min-w-0 overflow-hidden rounded-3xl border border-neutral-100 bg-white shadow-sm ${isOrderPage ? "flex sm:block" : ""}`}>
                <div className={`grid shrink-0 place-items-center bg-gradient-to-br from-neutral-100 to-neutral-200 text-5xl ${isOrderPage ? "h-28 w-28 sm:h-40 sm:w-full" : "h-36 w-full"}`}>
                  {p.image_url ? <img src={p.image_url} alt={p.name} className={`h-full w-full object-cover ${isOrderPage ? "sm:h-40" : "h-36"}`} /> : icons[p.categories.name]}
                </div>
                <div className={`min-w-0 flex-1 p-4 ${isOrderPage ? "sm:p-5" : ""}`}>
                  <h2><button className="text-left font-semibold hover:underline" onClick={() => { setDetail(p); setQty(1); }}>{p.name}</button></h2>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{p.description}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <b>{tzs(p.price)}</b>
                    <button className={`${btn} px-4 py-2 text-sm`} onClick={() => add(p.slug, 1)}>Add</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
        <aside className={isOrderPage ? "rounded-3xl bg-white p-5 shadow-sm lg:sticky lg:top-5 lg:self-start" : ""}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Your order</h2>
            {lines.length > 0 && <span className="rounded-full bg-gold/20 px-3 py-1 text-sm font-semibold">{lines.reduce((s, p) => s + cart[p.slug], 0)} items</span>}
          </div>
          {!lines.length && <p className="text-muted">Your cart is empty. Add a dish to start.</p>}
          {lines.map((p) => (
            <div key={p.slug} className="mb-2 flex items-center gap-3">
              <span className="min-w-0 flex-1 break-words">{p.name}</span>
              <button aria-label={`Remove one ${p.name}`} className="h-9 w-9 rounded-full border" onClick={() => add(p.slug, -1)}>−</button>
              <b>{cart[p.slug]}</b>
              <button aria-label={`Add one ${p.name}`} className="h-9 w-9 rounded-full border" onClick={() => add(p.slug, 1)}>+</button>
            </div>
          ))}
          {lines.length > 0 && (
            <form onSubmit={pay} className="mt-4 space-y-3">
              <input required minLength={2} placeholder="Your name" {...set("name")} />
              <input required pattern="\+?[0-9]{9,15}" placeholder="WhatsApp number, e.g. +255712345678" {...set("contact")} />
              <select {...set("type")}><option value="delivery">Delivery</option><option value="pickup">Pickup</option></select>
              {form.type === "delivery" && <textarea required placeholder="Delivery address" {...set("address")} />}
              <textarea placeholder="Extra instructions (optional)" maxLength={300} {...set("notes")} />
              <p>Subtotal {tzs(subtotal)}<br />Delivery {tzs(fee)}<br /><b>Total {tzs(subtotal + fee)}</b></p>
              <p className="text-sm text-muted">Demonstration checkout: no real money is charged.</p>
              {!session && <p className="text-sm text-red-600">Send “Hi” to our WhatsApp and choose 1 to get your ordering link.</p>}
              <button className={`${btn} w-full`} disabled={busy || !session}>{busy ? "Sending…" : "Simulate successful payment"}</button>
              <button type="button" className="w-full py-2 underline" onClick={() => setError("Demo payment failed. No order was placed; your cart is saved.")}>Simulate failed payment</button>
            </form>
          )}
          {error && <p role="alert" className="mt-3 text-red-600">{error}</p>}
        </aside>
      </main>
      {!isOrderPage && (
        <>
          <section className="mx-auto grid max-w-5xl gap-4 p-5 sm:grid-cols-3">
            <div><h2 className="font-semibold">Why us</h2><p>Order on WhatsApp, no app to install. Delivery or pickup.</p></div>
            <div><h2 className="font-semibold">Sample reviews</h2><p>“Ordering took two minutes.” (sample)</p><p>“The pilau arrived hot.” (sample)</p></div>
            <div id="contact"><h2 className="font-semibold">Contact</h2><p>Dar es Salaam. Message us on WhatsApp.</p></div>
          </section>
          <footer className="p-6 text-center text-sm text-muted">Tasty Restaurant demo. <a href="#admin" className="underline">Admin</a></footer>
        </>
      )}
    </>
  );
}
function Root() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const f = () => setHash(location.hash);
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return hash === "#admin" ? <Admin /> : hash === "#track" ? <Track /> : <App />;
}
createRoot(document.getElementById("root")).render(<Root />);
