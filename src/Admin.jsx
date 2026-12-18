import React, { useEffect, useMemo, useState } from "react";
import { BrandLogo, CATEGORY_ICONS, StatusBadge, tzs } from "./ui.jsx";

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const STATUSES = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];

export default function Admin() {
  const [token, setToken] = useState("");
  const [tab, setTab] = useState("Overview");
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [savingKey, setSavingKey] = useState("");
  const [orderFilter, setOrderFilter] = useState("All");
  const [query, setQuery] = useState("");

  async function login(e) {
    e.preventDefault();
    setMsg("");
    setBusy(true);
    const f = new FormData(e.target);
    try {
      const r = await fetch(`${URL_}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { apikey: KEY, "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(f)),
      });
      if (!r.ok) {
        const response = await r.json().catch(() => null);
        if (response?.error_code === "email_not_confirmed") {
          setMsg("This email is not confirmed. Confirm the user in Supabase Authentication → Users.");
        } else if (response?.error_code === "invalid_credentials") {
          setMsg("Wrong email or password.");
        } else if (r.status === 429) {
          setMsg("Too many login attempts. Wait a moment and try again.");
        } else {
          setMsg(response?.msg || "Login failed. Check your Supabase configuration.");
        }
        return;
      }
      setToken((await r.json()).access_token);
    } catch {
      setMsg("Login is unavailable. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function api(path, patch) {
    const r = await fetch(`${URL_}/rest/v1/${path}`, {
      method: patch ? "PATCH" : "GET",
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: patch && JSON.stringify(patch),
    });
    if (r.status === 401) {
      setToken("");
      setData(null);
    }
    if (!r.ok) throw new Error();
    return patch ? null : r.json();
  }

  async function refresh() {
    setBusy(true);
    try {
      const [orders, products, support] = await Promise.all([
        api("orders?select=*,order_items(product_name,quantity)&order=created_at.desc&limit=200"),
        api("products?select=*,categories(name)&order=name"),
        api("support_requests?select=*&order=created_at.desc&limit=100"),
      ]);
      setData({ orders, products, support });
      setMsg("");
    } catch {
      setMsg("Could not load data.");
    } finally {
      setBusy(false);
    }
  }

  const save = async (key, path, patch) => {
    setSavingKey(key);
    try {
      await api(path, patch);
      await refresh();
    } catch {
      setMsg("Change not saved.");
    } finally {
      setSavingKey("");
    }
  };

  useEffect(() => {
    if (token) refresh();
  }, [token]);

  const filteredOrders = useMemo(() => {
    if (!data?.orders) return [];
    const q = query.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (orderFilter !== "All" && o.order_status !== orderFilter) return false;
      if (!q) return true;
      return (
        o.order_number?.toLowerCase().includes(q) ||
        o.customer_name?.toLowerCase().includes(q) ||
        o.customer_phone?.toLowerCase().includes(q) ||
        o.wa_phone?.toLowerCase().includes(q)
      );
    });
  }, [data, orderFilter, query]);

  if (!token) {
    return (
      <div className="flex min-h-[100dvh] flex-col">
        <header className="border-b border-neutral-200/80 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <a href="#" className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
              <BrandLogo />
            </a>
            <a
              href="#"
              className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-neutral-50"
            >
              ← Back to site
            </a>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 sm:px-6">
          <form
            onSubmit={login}
            className="space-y-4 rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-sm sm:p-8"
          >
            <div>
              <span className="inline-flex rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-ink">
                Staff portal
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight">Admin login</h1>
              <p className="mt-1 text-sm text-muted">Sign in to manage orders, menu availability, and support.</p>
            </div>

            <div>
              <label htmlFor="admin-email" className="mb-1.5 block text-sm font-medium text-ink">
                Email
              </label>
              <input id="admin-email" name="email" type="email" required placeholder="admin@example.com" />
            </div>

            <div>
              <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-ink">
                Password
              </label>
              <input id="admin-password" name="password" type="password" required placeholder="••••••••" />
            </div>

            <button
              disabled={busy}
              className="w-full rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50"
            >
              {busy ? "Signing in…" : "Log in"}
            </button>

            {msg && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {msg}
              </p>
            )}
          </form>
        </main>
      </div>
    );
  }

  const count = (s) => data.orders.filter((o) => o.order_status === s).length;
  const openSupportCount = data ? data.support.filter((s) => s.status === "open").length : 0;
  const revenue = data
    ? data.orders
        .filter((o) => o.order_status !== "cancelled")
        .reduce((s, o) => s + Number(o.total), 0)
    : 0;

  const tabs = [
    { id: "Overview", label: "Overview" },
    { id: "Orders", label: "Orders", badge: data?.orders.length },
    { id: "Menu", label: "Menu", badge: data?.products.length },
    { id: "Support", label: "Support", badge: openSupportCount || data?.support.length },
  ];

  return (
    <div className="min-h-[100dvh] bg-ivory pb-12">
      <header className="sticky top-0 z-20 border-b border-neutral-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-ink">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="#"
              className="rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium text-ink transition hover:bg-neutral-50 sm:text-sm"
            >
              View site
            </a>
            <button
              onClick={refresh}
              disabled={busy}
              className="rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium text-ink transition hover:bg-neutral-50 disabled:opacity-50 sm:text-sm"
            >
              {busy ? "Refreshing…" : "Refresh"}
            </button>
            <button
              onClick={() => {
                setToken("");
                setData(null);
              }}
              className="rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 sm:text-sm"
            >
              Log out
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 pb-3 sm:px-6">
          <nav className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Admin sections">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                    active
                      ? "border-ink bg-ink text-white shadow-sm"
                      : "border-neutral-200 bg-white text-ink hover:border-neutral-300"
                  }`}
                >
                  <span>{t.label}</span>
                  {t.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        active ? "bg-white/20 text-white" : "bg-neutral-100 text-neutral-700"
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5 sm:px-6">
        {msg && (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {msg}
          </div>
        )}

        {!data ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl border border-neutral-200/70 bg-white p-5" />
            ))}
          </div>
        ) : tab === "Overview" ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Total orders", data.orders.length, "Latest 200 orders"],
                ["Pending", count("pending"), "Awaiting confirmation"],
                ["Confirmed", count("confirmed"), "Queued for kitchen"],
                ["Completed", count("completed"), "Fulfilled orders"],
                ["Demo revenue", tzs(revenue), "Excludes cancelled (not real money)"],
              ].map(([label, value, hint]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-sm"
                >
                  <p className="text-xs font-medium uppercase tracking-wider text-muted">{label}</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{value}</p>
                  <p className="mt-1 text-xs text-muted">{hint}</p>
                </div>
              ))}
            </div>

            <section className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-ink">Recent orders</h2>
                <button
                  onClick={() => setTab("Orders")}
                  className="text-sm font-medium text-gold hover:underline"
                >
                  View all →
                </button>
              </div>
              {data.orders.length === 0 ? (
                <p className="text-sm text-muted">No orders yet.</p>
              ) : (
                <div className="divide-y divide-neutral-100">
                  {data.orders.slice(0, 5).map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">
                          {o.order_number}{" "}
                          <span className="font-normal text-muted">· {o.customer_name}</span>
                        </p>
                        <p className="truncate text-xs text-muted">
                          {o.order_items.map((i) => `${i.quantity} × ${i.product_name}`).join(", ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-ink">{tzs(o.total)}</span>
                        <StatusBadge status={o.order_status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : tab === "Orders" ? (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="sm:w-72">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search order #, name, or phone…"
                  aria-label="Search orders"
                />
              </div>
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                {["All", ...STATUSES].map((s) => (
                  <button
                    key={s}
                    onClick={() => setOrderFilter(s)}
                    className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      orderFilter === s
                        ? "border-ink bg-ink text-white"
                        : "border-neutral-200 bg-ivory text-ink hover:border-neutral-300"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-3xl border border-neutral-200/80 bg-white p-8 text-center text-sm text-muted">
                No orders match the current filter.
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {filteredOrders.map((o) => (
                  <article
                    key={o.id}
                    className="flex flex-col justify-between rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-neutral-100 pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <b className="text-base font-bold text-ink">{o.order_number}</b>
                            <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium capitalize text-neutral-700">
                              {o.delivery_type}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-muted">
                            {new Date(o.created_at).toLocaleString()}
                          </p>
                        </div>
                        <StatusBadge status={o.order_status} />
                      </div>

                      <div className="mt-3 space-y-2 text-sm">
                        <p className="font-medium text-ink">
                          {o.customer_name} · <span className="text-muted">{o.customer_phone}</span>
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {o.order_items.map((i, idx) => (
                            <span
                              key={`${i.product_name}-${idx}`}
                              className="rounded-lg bg-ivory px-2.5 py-1 text-xs font-medium text-ink"
                            >
                              {i.quantity} × {i.product_name}
                            </span>
                          ))}
                        </div>

                        {o.delivery_address && (
                          <p className="text-xs text-muted">
                            <strong className="font-medium text-ink">Address:</strong> {o.delivery_address}
                          </p>
                        )}
                        {o.notes && (
                          <p className="rounded-xl bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
                            <strong className="font-medium">Note:</strong> {o.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3">
                      <div>
                        <p className="text-base font-bold text-ink">{tzs(o.total)}</p>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
                          {o.payment_status}
                        </p>
                      </div>
                      <div className="w-40">
                        <select
                          aria-label={`Status of ${o.order_number}`}
                          value={o.order_status}
                          disabled={savingKey === `order-${o.id}`}
                          onChange={(e) =>
                            save(`order-${o.id}`, `orders?id=eq.${o.id}`, {
                              order_status: e.target.value,
                            })
                          }
                          className="py-2 text-base capitalize sm:text-sm"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : tab === "Menu" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {data.products.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3.5 rounded-2xl border border-neutral-200/80 bg-white p-3.5 shadow-sm"
              >
                <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-ivory text-2xl">
                  {p.image_url ? (
                    <img src={p.image_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    CATEGORY_ICONS[p.categories?.name] || "🍽️"
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold text-ink">{p.name}</p>
                    {p.is_featured && (
                      <span className="shrink-0 rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold text-ink">
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted">
                    {p.categories?.name} · <strong className="font-semibold text-ink">{tzs(p.price)}</strong>
                  </p>
                </div>
                <button
                  disabled={savingKey === `prod-${p.id}`}
                  onClick={() =>
                    save(`prod-${p.id}`, `products?id=eq.${p.id}`, {
                      is_available: !p.is_available,
                    })
                  }
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                    p.is_available
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100"
                  }`}
                >
                  {p.is_available ? "Available" : "Sold out"}
                </button>
              </div>
            ))}
          </div>
        ) : data.support.length === 0 ? (
          <div className="rounded-3xl border border-neutral-200/80 bg-white p-8 text-center text-sm text-muted">
            No support requests yet.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {data.support.map((s) => (
              <div
                key={s.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <b className="text-sm font-bold text-ink">{s.wa_phone}</b>
                    <span className="text-xs text-muted">{new Date(s.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-ink">{s.message}</p>
                </div>
                <div className="flex justify-end border-t border-neutral-100 pt-3">
                  <button
                    disabled={savingKey === `sup-${s.id}`}
                    onClick={() =>
                      save(`sup-${s.id}`, `support_requests?id=eq.${s.id}`, {
                        status: s.status === "open" ? "resolved" : "open",
                      })
                    }
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition disabled:opacity-50 ${
                      s.status === "open"
                        ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    }`}
                  >
                    {s.status}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
