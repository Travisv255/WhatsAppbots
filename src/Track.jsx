import React, { useState } from "react";
import { BrandLogo, StatusBadge, tzs } from "./ui.jsx";

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const STEPS = ["pending", "confirmed", "preparing", "ready", "completed"];

export default function Track() {
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function find(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setOrder(null);
    try {
      const r = await fetch(`${URL_}/rest/v1/rpc/track_order`, {
        method: "POST",
        headers: {
          apikey: KEY,
          Authorization: `Bearer ${KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_number: number, p_phone: phone }),
      });
      if (!r.ok) throw new Error();
      const data = await r.json();
      setOrder(data);
      setMsg(data ? "" : "No order matches that number and phone.");
    } catch {
      setMsg("Tracking is unavailable. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const activeStep = order ? STEPS.indexOf(order.status) : -1;

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="border-b border-neutral-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <a href="#" className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
            <BrandLogo />
          </a>
          <a
            href="#"
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:border-neutral-300 hover:bg-neutral-50"
          >
            ← Back to menu
          </a>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-ink">
              📦 Live status
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Track your order</h1>
            <p className="mt-1.5 text-sm text-muted">
              Enter your order number and the phone number used at checkout.
            </p>
          </div>

          <form onSubmit={find} className="space-y-4">
            <div>
              <label htmlFor="track-number" className="mb-1.5 block text-sm font-medium text-ink">
                Order number
              </label>
              <input
                id="track-number"
                required
                placeholder="e.g. TR-10025"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="track-phone" className="mb-1.5 block text-sm font-medium text-ink">
                Phone number
              </label>
              <input
                id="track-phone"
                required
                type="tel"
                placeholder="e.g. +255712345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <button
              disabled={busy}
              className="w-full rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50"
            >
              {busy ? "Searching…" : "Track order"}
            </button>
          </form>

          {msg && (
            <div
              role="alert"
              className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
            >
              {msg}
            </div>
          )}

          {order && (
            <div className="mt-6 rounded-2xl border border-neutral-200 bg-ivory/70 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-200/80 pb-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-muted">Order</p>
                  <p className="text-lg font-bold tracking-tight text-ink">{order.order_number}</p>
                  <p className="text-xs text-muted">{order.date}</p>
                </div>
                <StatusBadge status={order.status} />
              </div>

              {order.status === "cancelled" ? (
                <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                  This order was cancelled. Message us on WhatsApp if you need help.
                </p>
              ) : (
                <div className="mt-4">
                  <div className="grid grid-cols-5 gap-1.5">
                    {STEPS.map((step, i) => {
                      const done = activeStep >= i;
                      return (
                        <div key={step} className="flex flex-col items-center gap-1.5">
                          <div
                            className={`h-2 w-full rounded-full transition-colors ${
                              done ? "bg-gold" : "bg-neutral-200"
                            }`}
                          />
                          <span
                            className={`text-[11px] font-medium capitalize ${
                              done ? "text-ink" : "text-muted"
                            }`}
                          >
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-5 space-y-1.5 border-t border-neutral-200/80 pt-4 text-sm">
                {(order.items || []).map((item) => (
                  <p key={item} className="flex items-center justify-between text-ink">
                    <span>{item}</span>
                  </p>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/80 pt-3">
                <span className="text-xs font-medium text-muted">Demo payment</span>
                <span className="text-base font-bold text-ink">{tzs(order.total)}</span>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
