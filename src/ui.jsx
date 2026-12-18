import React from "react";

export const tzs = (n) => `TZS ${Number(n || 0).toLocaleString("en-US")}`;

export const CATEGORY_ICONS = {
  Burgers: "🍔",
  Pizza: "🍕",
  Chicken: "🍗",
  "Main Dishes": "🍛",
  Drinks: "🥤",
};

export const ORDER_STATUS_META = {
  pending: {
    label: "Pending",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  confirmed: {
    label: "Confirmed",
    badge: "bg-sky-50 text-sky-800 border-sky-200",
    dot: "bg-sky-500",
  },
  preparing: {
    label: "Preparing",
    badge: "bg-violet-50 text-violet-800 border-violet-200",
    dot: "bg-violet-500",
  },
  ready: {
    label: "Ready",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
  },
  completed: {
    label: "Completed",
    badge: "bg-neutral-100 text-neutral-700 border-neutral-200",
    dot: "bg-neutral-500",
  },
  cancelled: {
    label: "Cancelled",
    badge: "bg-rose-50 text-rose-800 border-rose-200",
    dot: "bg-rose-500",
  },
};

export function StatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || {
    label: status || "Unknown",
    badge: "bg-neutral-100 text-neutral-700 border-neutral-200",
    dot: "bg-neutral-400",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${meta.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function BrandLogo({ light = false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-base font-bold shadow-sm ${
          light ? "bg-gold text-ink" : "bg-ink text-gold"
        }`}
        aria-hidden="true"
      >
        T
      </span>
      <span className="flex flex-col leading-tight">
        <span className={`text-base font-semibold tracking-tight ${light ? "text-white" : "text-ink"}`}>
          Tasty Restaurant
        </span>
        <span className={`text-[11px] font-medium ${light ? "text-white/60" : "text-muted"}`}>
          Dar es Salaam
        </span>
      </span>
    </span>
  );
}
