import React, { useState } from "react";
const URL_ = import.meta.env.VITE_SUPABASE_URL, KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export default function Track() {
  const [number, setNumber] = useState(""), [phone, setPhone] = useState("");
  const [order, setOrder] = useState(null), [msg, setMsg] = useState("");
  async function find(e) {
    e.preventDefault(); setMsg("Searching…"); setOrder(null);
    try {
      const r = await fetch(`${URL_}/rest/v1/rpc/track_order`, {
        method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ p_number: number, p_phone: phone }),
      });
      if (!r.ok) throw new Error();
      const data = await r.json();
      setOrder(data); setMsg(data ? "" : "No order matches that number and phone.");
    } catch { setMsg("Tracking is unavailable. Try again."); }
  }
  return (
    <main className="mx-auto max-w-md space-y-3 p-6">
      <a href="#" className="underline">Back to menu</a>
      <h1 className="text-2xl font-semibold">Track your order</h1>
      <form onSubmit={find} className="space-y-3">
        <input required placeholder="Order number, e.g. TR-10025" value={number} onChange={(e) => setNumber(e.target.value)} />
        <input required placeholder="Phone used at checkout" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <button className="w-full rounded-full bg-ink py-3 font-semibold text-white">Track order</button>
      </form>
      {msg && <p>{msg}</p>}
      {order && (
        <div className="rounded-2xl bg-white p-4">
          <b>{order.order_number}</b> ({order.date})
          {order.items.map((i) => <p key={i}>{i}</p>)}
          <p>TZS {Number(order.total).toLocaleString("en-US")}, demo payment</p>
          <p className="font-semibold capitalize text-gold">{order.status}</p>
        </div>
      )}
    </main>
  );
}
