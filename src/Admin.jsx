import React, { useEffect, useState } from "react";
const URL_ = import.meta.env.VITE_SUPABASE_URL, KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const STATUSES = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];
const tzs = (n) => `TZS ${Number(n).toLocaleString("en-US")}`;

export default function Admin() {
  const [token, setToken] = useState(""), [tab, setTab] = useState("Overview");
  const [data, setData] = useState(null), [msg, setMsg] = useState("");

  async function login(e) {
    e.preventDefault(); setMsg("");
    const f = new FormData(e.target);
    try {
      const r = await fetch(`${URL_}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(f)) });
      if (!r.ok) return setMsg("Wrong email or password.");
      setToken((await r.json()).access_token);
    } catch { setMsg("Login is unavailable. Try again."); }
  }
  async function api(path, patch) {
    const r = await fetch(`${URL_}/rest/v1/${path}`, {
      method: patch ? "PATCH" : "GET",
      headers: { apikey: KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: patch && JSON.stringify(patch),
    });
    if (r.status === 401) { setToken(""); setData(null); }
    if (!r.ok) throw new Error();
    return patch ? null : r.json();
  }
  async function refresh() {
    try {
      const [orders, products, support] = await Promise.all([
        api("orders?select=*,order_items(product_name,quantity)&order=created_at.desc&limit=200"),
        api("products?select=*,categories(name)&order=name"),
        api("support_requests?select=*&order=created_at.desc&limit=100"),
      ]);
      setData({ orders, products, support }); setMsg("");
    } catch { setMsg("Could not load data."); }
  }
  const save = async (path, patch) => { try { await api(path, patch); await refresh(); } catch { setMsg("Change not saved."); } };
  useEffect(() => { if (token) refresh(); }, [token]);

  if (!token) return (
    <form onSubmit={login} className="mx-auto max-w-sm space-y-3 p-6">
      <h1 className="text-2xl font-semibold">Admin login</h1>
      <input name="email" type="email" required placeholder="Email" />
      <input name="password" type="password" required placeholder="Password" />
      <button className="w-full rounded-full bg-ink py-3 text-white">Log in</button>
      <p className="text-red-600">{msg}</p>
    </form>
  );
  const count = (s) => data.orders.filter((o) => o.order_status === s).length;
  return (
    <main className="mx-auto max-w-4xl space-y-3 p-3 sm:p-4">
      <nav className="flex flex-wrap gap-2">
        {["Overview", "Orders", "Menu", "Support"].map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-full border px-4 py-2 ${tab === t ? "bg-ink text-white" : "bg-white"}`}>{t}</button>)}
        <button onClick={refresh} className="underline">Refresh</button>
        <button onClick={() => { setToken(""); setData(null); }} className="underline">Log out</button>
      </nav>
      <p className="text-red-600">{msg}</p>
      {!data ? <p>Loading…</p> : tab === "Overview" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[["Total orders", data.orders.length], ["Pending", count("pending")], ["Confirmed", count("confirmed")], ["Completed", count("completed")],
            ["Demo revenue (not real money)", tzs(data.orders.filter((o) => o.order_status !== "cancelled").reduce((s, o) => s + Number(o.total), 0))]]
            .map(([k, v]) => <div key={k} className="rounded-2xl bg-white p-4"><p className="text-muted">{k}</p><b className="text-2xl">{v}</b></div>)}
          <p className="text-sm text-muted sm:col-span-2">Based on the latest 200 orders.</p>
        </div>
      ) : tab === "Orders" ? data.orders.map((o) => (
        <div key={o.id} className="rounded-2xl bg-white p-4">
          <b>{o.order_number}</b> {new Date(o.created_at).toLocaleString()}
          <p>{o.customer_name}, {o.customer_phone}</p>
          <p className="text-sm">{o.order_items.map((i) => `${i.quantity} × ${i.product_name}`).join(", ")}</p>
          <p>{o.delivery_type} {o.delivery_address}. {o.notes}</p>
          <p className="mb-2">{tzs(o.total)}, {o.payment_status}</p>
          <select aria-label={`Status of ${o.order_number}`} value={o.order_status} onChange={(e) => save(`orders?id=eq.${o.id}`, { order_status: e.target.value })}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      )) : tab === "Menu" ? data.products.map((p) => (
        <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-white p-3">
          {p.image_url && <img src={p.image_url} alt="" className="h-12 w-12 rounded-lg object-cover" />}
          <span className="flex-1">{p.name}<br /><small className="text-muted">{p.categories.name}, {tzs(p.price)}</small></span>
          <button className="underline" onClick={() => { save(`products?id=eq.${p.id}`, { is_available: !p.is_available }); }}>{p.is_available ? "Available" : "Sold out"}</button>
        </div>
      )) : data.support.map((s) => (
        <div key={s.id} className="rounded-2xl bg-white p-4">
          <b>{s.wa_phone}</b> {new Date(s.created_at).toLocaleString()}
          <p>{s.message}</p>
          <button className="underline" onClick={() => save(`support_requests?id=eq.${s.id}`, { status: s.status === "open" ? "resolved" : "open" })}>{s.status}</button>
        </div>
      ))}
    </main>
  );
}
