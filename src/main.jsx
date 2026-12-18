import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Admin from "./Admin.jsx";
import Track from "./Track.jsx";
import { BrandLogo, CATEGORY_ICONS, tzs } from "./ui.jsx";

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const headers = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  "Content-Type": "application/json",
};
const FEE = 3000; // keep equal to the fee in the SQL function
const btn =
  "rounded-full bg-ink px-5 py-3 font-semibold text-white transition hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-40 disabled:pointer-events-none";
const session = new URLSearchParams(location.search).get("session");
const isOrderPage = Boolean(session);

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem("cart")) || {};
  } catch {
    return {};
  }
}

function App() {
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState("");
  const [cat, setCat] = useState("All");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState(loadCart);
  const [form, setForm] = useState({
    name: "",
    contact: "",
    type: "delivery",
    address: "",
    notes: "",
  });
  const [detail, setDetail] = useState(null);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState(null);

  useEffect(() => {
    fetch(
      `${URL_}/rest/v1/products?select=slug,name,description,price,image_url,is_featured,categories(name)&order=name`,
      { headers }
    )
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setMenu)
      .catch(() =>
        setError("The menu could not load. Check your connection and refresh.")
      );
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("cart", JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    if (!detail) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setDetail(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detail]);

  const add = (slug, d) =>
    setCart((c) => {
      const q = Math.min(20, (c[slug] || 0) + d);
      const next = { ...c, [slug]: q };
      if (q <= 0) delete next[slug];
      return next;
    });

  const lines = (menu || []).filter((p) => cart[p.slug]);
  const itemCount = lines.reduce((s, p) => s + cart[p.slug], 0);
  const subtotal = lines.reduce((s, p) => s + p.price * cart[p.slug], 0);
  const fee = form.type === "delivery" ? FEE : 0;
  const total = subtotal + fee;

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (menu || []).filter((p) => {
      if (cat !== "All" && p.categories?.name !== cat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
      );
    });
  }, [menu, cat, search]);

  const featured = useMemo(
    () => (menu || []).filter((p) => p.is_featured),
    [menu]
  );

  async function pay(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`${URL_}/functions/v1/create-order`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          session,
          ...form,
          items: lines.map((p) => ({ slug: p.slug, qty: cart[p.slug] })),
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setOrder({
        ...data,
        lines: lines.map((p) => `${cart[p.slug]} × ${p.name}`),
        name: form.name,
      });
      setCart({});
    } catch (x) {
      setError(x.message || "The order was not sent. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (order) {
    return (
      <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-center px-4 py-10">
        <div className="rounded-3xl border border-neutral-200/80 bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-3xl">
            ✅
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Order confirmed
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
            {order.order_number}
          </h1>
          <p className="mt-1 text-sm text-muted">Thank you, {order.name}.</p>

          <div className="mt-5 space-y-2 rounded-2xl bg-ivory p-4 text-left text-sm">
            {order.lines.map((l) => (
              <p key={l} className="font-medium text-ink">
                {l}
              </p>
            ))}
            <div className="flex items-center justify-between border-t border-neutral-200/80 pt-2.5 text-base font-bold text-ink">
              <span>Total</span>
              <span>{tzs(order.total)}</span>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-muted">
            Demo payment only. No money was transferred. To track this order, reply{" "}
            <strong className="text-ink">2</strong> on WhatsApp or use the tracker below.
          </p>

          {!order.whatsapp_sent && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              The WhatsApp confirmation could not be sent. Keep your order number.
            </p>
          )}

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <a
              href="#track"
              className="flex-1 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
            >
              Track order
            </a>
            <button
              type="button"
              onClick={() => setOrder(null)}
              className="flex-1 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-neutral-50"
            >
              Back to menu
            </button>
          </div>
        </div>
      </main>
    );
  }

  const set = (k) => ({
    value: form[k],
    onChange: (e) => setForm({ ...form, [k]: e.target.value }),
  });

  return (
    <div className={`flex min-h-[100dvh] flex-col ${lines.length > 0 ? "pb-24 lg:pb-0" : ""}`}>
      {isOrderPage ? (
        <header className="bg-gradient-to-br from-ink via-ink to-neutral-800 text-white">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <BrandLogo light />
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  WhatsApp order
                </span>
                {itemCount > 0 && (
                  <a
                    href="#cart"
                    className="rounded-full bg-gold px-3.5 py-1 text-xs font-semibold text-ink lg:hidden"
                  >
                    Cart ({itemCount})
                  </a>
                )}
              </div>
            </div>
            <h1 className="mt-5 text-2xl font-bold tracking-tight sm:text-4xl">
              Choose your favourite meal
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-white/75 sm:text-base">
              Pick your dishes, add them to your order, then confirm your delivery or pickup details.
            </p>
          </div>
        </header>
      ) : (
        <>
          <header className="bg-gradient-to-br from-ink via-ink to-neutral-800 text-white">
            <div className="mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-6 sm:pb-16 sm:pt-6">
              <nav
                aria-label="Primary"
                className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4"
              >
                <a href="#" className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
                  <BrandLogo light />
                </a>

                <div className="flex flex-wrap items-center gap-2 text-sm sm:gap-5">
                  <a
                    href="#menu"
                    className="rounded-full px-3 py-1.5 text-white/85 transition hover:bg-white/10 hover:text-white"
                  >
                    Menu
                  </a>
                  <a
                    href="#track"
                    className="rounded-full px-3 py-1.5 text-white/85 transition hover:bg-white/10 hover:text-white"
                  >
                    Track
                  </a>
                  <a
                    href="#contact"
                    className="rounded-full px-3 py-1.5 text-white/85 transition hover:bg-white/10 hover:text-white"
                  >
                    Contact
                  </a>
                  {itemCount > 0 && (
                    <a
                      href="#cart"
                      className="rounded-full bg-gold px-3.5 py-1.5 text-xs font-semibold text-ink transition hover:brightness-105"
                    >
                      Order ({itemCount})
                    </a>
                  )}
                </div>
              </nav>

              <div className="mt-8 grid items-center gap-8 lg:mt-10 lg:grid-cols-[1fr_auto]">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/15 px-3.5 py-1 text-xs font-semibold text-gold">
                    ✨ Freshly prepared in Dar es Salaam
                  </span>
                  <h1 className="mt-4 max-w-xl text-3xl font-bold tracking-tight sm:text-5xl sm:leading-[1.1]">
                    Dinner is one message away.
                  </h1>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
                    Fresh Tanzanian favourites and grilled classics, ordered straight from WhatsApp
                    with fast delivery or pickup.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href="#menu"
                      className="inline-flex items-center justify-center rounded-full bg-gold px-6 py-3 text-sm font-semibold text-ink shadow-sm transition hover:brightness-105"
                    >
                      Browse menu
                    </a>
                    <a
                      href="#track"
                      className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                    >
                      Track an order
                    </a>
                  </div>
                </div>

                <div className="hidden rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm lg:block lg:w-72">
                  <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                    How it works
                  </p>
                  <ul className="mt-3 space-y-3 text-sm text-white/85">
                    <li className="flex items-start gap-2.5">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold">
                        1
                      </span>
                      <span>Message &ldquo;Hi&rdquo; on WhatsApp &amp; tap 1 for your link</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold">
                        2
                      </span>
                      <span>Pick your meals and confirm delivery or pickup</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold">
                        3
                      </span>
                      <span>Track live status anytime via WhatsApp or web</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </header>

          {featured.length > 0 && (
            <section className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
                  Featured meals
                </h2>
                <span className="text-xs font-medium text-muted">Chef&rsquo;s picks</span>
              </div>

              <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
                {featured.map((p) => (
                  <button
                    key={p.slug}
                    onClick={() => {
                      setDetail(p);
                      setQty(1);
                    }}
                    className="group flex min-w-[13.5rem] snap-start items-center gap-3 rounded-2xl border border-neutral-200/80 bg-white p-3.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-md sm:min-w-0"
                  >
                    <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-ivory text-3xl">
                      {p.image_url ? (
                        <img src={p.image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        CATEGORY_ICONS[p.categories?.name] || "🍽️"
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink group-hover:text-gold">
                        {p.name}
                      </p>
                      <p className="text-xs text-muted">{p.categories?.name}</p>
                      <p className="mt-1 text-sm font-bold text-ink">{tzs(p.price)}</p>
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3 text-sm text-ink">
                <p>
                  <strong className="font-semibold">Weekend family platter:</strong> Ask about our
                  sharing specials when you message us on WhatsApp.
                </p>
                <a href="#menu" className="text-xs font-semibold text-ink underline">
                  See dishes ↓
                </a>
              </div>
            </section>
          )}
        </>
      )}

      {detail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={detail.name}
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetail(null);
          }}
          className="fixed inset-0 z-30 flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5 shadow-xl sm:max-h-[85dvh] sm:rounded-3xl sm:p-6">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-200 sm:hidden" aria-hidden="true" />
            <div className="flex items-start justify-between gap-3">
              <span className="rounded-full bg-ivory px-3 py-1 text-xs font-semibold text-muted">
                {detail.categories?.name}
              </span>
              <button
                aria-label="Close"
                onClick={() => setDetail(null)}
                className="grid h-9 w-9 place-items-center rounded-full border border-neutral-200 text-lg text-ink transition hover:bg-neutral-100"
              >
                ×
              </button>
            </div>

            <div className="mt-3 grid h-48 w-full place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-neutral-100 to-neutral-200/80 text-7xl">
              {detail.image_url ? (
                <img src={detail.image_url} alt={detail.name} className="h-full w-full object-cover" />
              ) : (
                CATEGORY_ICONS[detail.categories?.name] || "🍽️"
              )}
            </div>

            <h2 className="mt-4 text-2xl font-bold tracking-tight text-ink">{detail.name}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{detail.description}</p>
            <p className="mt-3 text-lg font-bold text-ink">{tzs(detail.price)}</p>

            <div className="mt-5 flex items-center justify-between gap-4 border-t border-neutral-100 pt-4">
              <div className="flex items-center gap-3">
                <button
                  aria-label="Less"
                  className="grid h-10 w-10 place-items-center rounded-full border border-neutral-300 text-lg font-medium transition hover:bg-neutral-50"
                  onClick={() => setQty(Math.max(1, qty - 1))}
                >
                  −
                </button>
                <b className="w-6 text-center text-base">{qty}</b>
                <button
                  aria-label="More"
                  className="grid h-10 w-10 place-items-center rounded-full border border-neutral-300 text-lg font-medium transition hover:bg-neutral-50"
                  onClick={() => setQty(Math.min(20, qty + 1))}
                >
                  +
                </button>
              </div>
              <button
                className={`${btn} flex-1 text-sm`}
                onClick={() => {
                  add(detail.slug, qty);
                  setDetail(null);
                }}
              >
                Add · {tzs(detail.price * qty)}
              </button>
            </div>
          </div>
        </div>
      )}

      <main
        id="menu"
        className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8"
      >
        <section className="min-w-0">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Our menu</h2>
              <p className="mt-0.5 text-sm text-muted">
                Tap a meal for details or add it straight to your order.
              </p>
            </div>
            <div className="w-full sm:w-60">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes…"
                aria-label="Search menu"
                className="py-2 text-base sm:text-sm"
              />
            </div>
          </div>

          <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
            {["All", ...Object.keys(CATEGORY_ICONS)].map((c) => {
              const active = cat === c;
              return (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition ${
                    active
                      ? "border-ink bg-ink text-white shadow-sm"
                      : "border-neutral-200 bg-white text-ink hover:border-neutral-300"
                  }`}
                >
                  {CATEGORY_ICONS[c] && <span aria-hidden="true">{CATEGORY_ICONS[c]}</span>}
                  <span>{c}</span>
                </button>
              );
            })}
          </div>

          {!menu && !error && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="flex h-32 animate-pulse overflow-hidden rounded-3xl border border-neutral-200/70 bg-white sm:block sm:h-64"
                >
                  <div className="h-full w-28 bg-neutral-100 sm:h-36 sm:w-full" />
                  <div className="flex-1 space-y-2 p-4">
                    <div className="h-4 w-2/3 rounded bg-neutral-100" />
                    <div className="h-3 w-full rounded bg-neutral-100" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {menu && filteredMenu.length === 0 && (
            <div className="rounded-3xl border border-neutral-200/80 bg-white p-8 text-center">
              <p className="text-sm font-medium text-ink">No dishes match your filter.</p>
              <button
                type="button"
                onClick={() => {
                  setCat("All");
                  setSearch("");
                }}
                className="mt-3 rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-ink hover:bg-neutral-50"
              >
                Reset filters
              </button>
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredMenu.map((p) => {
              const inCart = cart[p.slug] || 0;
              return (
                <article
                  key={p.slug}
                  className="group flex min-w-0 overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-sm transition hover:border-neutral-300 hover:shadow-md sm:flex-col"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setDetail(p);
                      setQty(1);
                    }}
                    aria-label={`View ${p.name}`}
                    className="relative grid h-28 w-28 shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-neutral-100 to-neutral-200/70 text-5xl sm:h-40 sm:w-full"
                  >
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      CATEGORY_ICONS[p.categories?.name] || "🍽️"
                    )}
                    {p.is_featured && (
                      <span className="absolute left-2.5 top-2.5 hidden rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-ink shadow-sm sm:inline-flex">
                        Popular
                      </span>
                    )}
                  </button>

                  <div className="flex min-w-0 flex-1 flex-col justify-between p-3.5 sm:p-4">
                    <div>
                      <p className="text-[11px] font-medium text-muted sm:hidden">
                        {p.categories?.name}
                      </p>
                      <h3 className="text-base font-semibold leading-snug text-ink">
                        <button
                          className="text-left transition hover:text-gold"
                          onClick={() => {
                            setDetail(p);
                            setQty(1);
                          }}
                        >
                          {p.name}
                        </button>
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
                        {p.description}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                      <b className="text-sm font-bold text-ink sm:text-base">{tzs(p.price)}</b>
                      {inCart > 0 ? (
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-ivory p-1">
                          <button
                            aria-label={`Remove one ${p.name}`}
                            className="grid h-7 w-7 place-items-center rounded-full bg-white text-sm font-bold text-ink shadow-sm transition hover:bg-neutral-100"
                            onClick={() => add(p.slug, -1)}
                          >
                            −
                          </button>
                          <span className="min-w-[1.25rem] text-center text-xs font-bold text-ink">
                            {inCart}
                          </span>
                          <button
                            aria-label={`Add one ${p.name}`}
                            className="grid h-7 w-7 place-items-center rounded-full bg-ink text-sm font-bold text-white transition hover:bg-neutral-800"
                            onClick={() => add(p.slug, 1)}
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 sm:text-sm"
                          onClick={() => add(p.slug, 1)}
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <aside
          id="cart"
          className="scroll-mt-4 rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm sm:p-6 lg:sticky lg:top-6 lg:self-start"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-neutral-100 pb-3.5">
            <h2 className="text-xl font-bold tracking-tight text-ink">Your order</h2>
            {itemCount > 0 && (
              <span className="rounded-full bg-gold/20 px-3 py-1 text-xs font-bold text-ink">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </span>
            )}
          </div>

          {!lines.length ? (
            <div className="rounded-2xl bg-ivory/80 p-6 text-center">
              <p className="text-3xl" aria-hidden="true">
                🍽️
              </p>
              <p className="mt-2 text-sm font-medium text-ink">Your cart is empty</p>
              <p className="mt-1 text-xs text-muted">Add a dish from the menu to start your order.</p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {lines.map((p) => (
                <div key={p.slug} className="flex items-center gap-3 py-2.5 first:pt-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                    <p className="text-xs text-muted">{tzs(p.price * cart[p.slug])}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      aria-label={`Remove one ${p.name}`}
                      className="grid h-8 w-8 place-items-center rounded-full border border-neutral-200 text-sm font-semibold transition hover:bg-neutral-50"
                      onClick={() => add(p.slug, -1)}
                    >
                      −
                    </button>
                    <b className="w-5 text-center text-sm">{cart[p.slug]}</b>
                    <button
                      aria-label={`Add one ${p.name}`}
                      className="grid h-8 w-8 place-items-center rounded-full border border-neutral-200 text-sm font-semibold transition hover:bg-neutral-50"
                      onClick={() => add(p.slug, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {lines.length > 0 && (
            <form onSubmit={pay} className="mt-4 space-y-3.5 border-t border-neutral-100 pt-4">
              <div>
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Fulfilment
                </span>
                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-ivory p-1">
                  {[
                    ["delivery", "Delivery"],
                    ["pickup", "Pickup"],
                  ].map(([val, label]) => {
                    const active = form.type === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setForm({ ...form, type: val })}
                        className={`rounded-xl py-2 text-sm font-semibold transition ${
                          active
                            ? "bg-white text-ink shadow-sm"
                            : "text-muted hover:text-ink"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="cust-name" className="mb-1 block text-xs font-medium text-ink">
                  Your name
                </label>
                <input
                  id="cust-name"
                  required
                  minLength={2}
                  placeholder="e.g. Amina Juma"
                  {...set("name")}
                />
              </div>

              <div>
                <label htmlFor="cust-contact" className="mb-1 block text-xs font-medium text-ink">
                  WhatsApp number
                </label>
                <input
                  id="cust-contact"
                  required
                  type="tel"
                  pattern="\+?[0-9]{9,15}"
                  placeholder="e.g. +255712345678"
                  {...set("contact")}
                />
              </div>

              {form.type === "delivery" && (
                <div>
                  <label htmlFor="cust-address" className="mb-1 block text-xs font-medium text-ink">
                    Delivery address
                  </label>
                  <textarea
                    id="cust-address"
                    required
                    rows={2}
                    placeholder="Street, area, or landmark"
                    {...set("address")}
                  />
                </div>
              )}

              <div>
                <label htmlFor="cust-notes" className="mb-1 block text-xs font-medium text-ink">
                  Extra instructions (optional)
                </label>
                <textarea
                  id="cust-notes"
                  rows={2}
                  placeholder="Spice level, gate code, cutlery…"
                  maxLength={300}
                  {...set("notes")}
                />
              </div>

              <div className="space-y-1.5 rounded-2xl bg-ivory p-3.5 text-sm">
                <div className="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span>{tzs(subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Delivery fee</span>
                  <span>{fee === 0 ? "Free" : tzs(fee)}</span>
                </div>
                <div className="flex justify-between border-t border-neutral-200/80 pt-2 text-base font-bold text-ink">
                  <span>Total</span>
                  <span>{tzs(total)}</span>
                </div>
              </div>

              <p className="text-xs text-muted">
                Demonstration checkout: no real money is charged.
              </p>

              {!session && (
                <p className="rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                  Send &ldquo;Hi&rdquo; to our WhatsApp and choose <strong>1</strong> to get your ordering link.
                </p>
              )}

              <button className={`${btn} w-full text-sm`} disabled={busy || !session}>
                {busy ? "Sending…" : "Simulate successful payment"}
              </button>
              <button
                type="button"
                className="w-full rounded-full py-2 text-xs font-medium text-muted underline-offset-2 transition hover:text-ink hover:underline"
                onClick={() =>
                  setError(
                    "Demo payment failed. No order was placed; your cart is saved."
                  )
                }
              >
                Simulate failed payment
              </button>
            </form>
          )}

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </p>
          )}
        </aside>
      </main>

      {lines.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-neutral-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </p>
              <p className="text-base font-bold text-ink">{tzs(total)}</p>
            </div>
            <a
              href="#cart"
              className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
            >
              Review order →
            </a>
          </div>
        </div>
      )}

      {!isOrderPage && (
        <>
          <section className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold">Why us</p>
                <h2 className="mt-1.5 text-base font-bold text-ink">Effortless ordering</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Order on WhatsApp with no app to install. Choose fast delivery or pickup.
                </p>
              </div>
              <div className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                  Sample reviews
                </p>
                <h2 className="mt-1.5 text-base font-bold text-ink">Loved locally</h2>
                <p className="mt-1.5 text-sm text-muted">&ldquo;Ordering took two minutes.&rdquo;</p>
                <p className="mt-1 text-sm text-muted">&ldquo;The pilau arrived hot.&rdquo;</p>
              </div>
              <div
                id="contact"
                className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-gold">Contact</p>
                <h2 className="mt-1.5 text-base font-bold text-ink">Dar es Salaam</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Message us anytime on WhatsApp for orders, catering, or support.
                </p>
              </div>
            </div>
          </section>

          <footer className="border-t border-neutral-200/80 bg-white/60">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-muted sm:px-6">
              <p>Tasty Restaurant demo</p>
              <div className="flex items-center gap-4">
                <a href="#menu" className="hover:text-ink hover:underline">
                  Menu
                </a>
                <a href="#track" className="hover:text-ink hover:underline">
                  Track order
                </a>
                <a href="#admin" className="hover:text-ink hover:underline">
                  Admin
                </a>
              </div>
            </div>
          </footer>
        </>
      )}
    </div>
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
