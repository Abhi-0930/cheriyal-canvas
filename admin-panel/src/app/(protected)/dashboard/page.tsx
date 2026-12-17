"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Box,
  IndianRupee,
  ShoppingBag,
  Users,
} from "lucide-react";
import { ArtworkThumb, type ThumbVariant } from "@/components/ArtworkThumb";

type TimeRange = "daily" | "weekly" | "monthly";

interface SalesPoint {
  label: string;
  value: number;
}

const SALES_SERIES: Record<TimeRange, { max: number; points: SalesPoint[] }> = {
  daily: {
    max: 8000,
    points: [
      { label: "Mon", value: 2700 },
      { label: "Tue", value: 4150 },
      { label: "Wed", value: 2400 },
      { label: "Thu", value: 5900 },
      { label: "Fri", value: 5000 },
      { label: "Sat", value: 7100 },
      { label: "Sun", value: 5900 },
    ],
  },
  weekly: {
    max: 40000,
    points: [
      { label: "W1", value: 18500 },
      { label: "W2", value: 24200 },
      { label: "W3", value: 21400 },
      { label: "W4", value: 33800 },
      { label: "W5", value: 29600 },
      { label: "W6", value: 37400 },
    ],
  },
  monthly: {
    max: 160000,
    points: [
      { label: "Jul", value: 74000 },
      { label: "Aug", value: 89000 },
      { label: "Sep", value: 81000 },
      { label: "Oct", value: 118000 },
      { label: "Nov", value: 134000 },
      { label: "Dec", value: 146000 },
    ],
  },
};

const LOW_STOCK_ITEMS: { name: string; left: number; thumb: ThumbVariant }[] = [
  { name: "Ramayana Painting", left: 1, thumb: "ramayana" },
  { name: "Hanuman Mask", left: 2, thumb: "hanuman-mask" },
  { name: "Village Scene Painting", left: 3, thumb: "village" },
];

type OrderStatus = "Processing" | "Delivered" | "Pending" | "Shipped";

const RECENT_ORDERS: {
  id: string;
  customer: string;
  amount: string;
  status: OrderStatus;
}[] = [
  { id: "#CH101", customer: "Rahul Kumar", amount: "₹2,500", status: "Processing" },
  { id: "#CH102", customer: "Priya Sharma", amount: "₹3,500", status: "Delivered" },
  { id: "#CH103", customer: "Anil Reddy", amount: "₹1,800", status: "Pending" },
  { id: "#CH104", customer: "Sneha Devi", amount: "₹4,000", status: "Shipped" },
  { id: "#CH105", customer: "Vikram Rao", amount: "₹2,200", status: "Processing" },
];

const STATUS_BADGE: Record<OrderStatus, string> = {
  Processing: "bg-[#FBECC8] text-[#8B5D14]",
  Delivered: "bg-[#DCEAD8] text-[#2F5A29]",
  Pending: "bg-[#F8D8D4] text-[#9B3D2F]",
  Shipped: "bg-[#D9E8F6] text-[#22588A]",
};

const BEST_SELLING: {
  name: string;
  price: string;
  unitsSold: number;
  thumb: ThumbVariant;
}[] = [
  { name: "Krishna Leela Painting", price: "₹5,000", unitsSold: 24, thumb: "krishna" },
  { name: "Cheriyal Horse Painting", price: "₹3,500", unitsSold: 18, thumb: "horse" },
  { name: "Traditional Dance Mask", price: "₹2,800", unitsSold: 15, thumb: "dance-mask" },
];

function SalesChart({ range }: { range: TimeRange }) {
  const { max, points } = SALES_SERIES[range];
  const width = 620;
  const height = 220;
  const padLeft = 56;
  const padRight = 22;
  const padTop = 18;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = points.map((pt, index) => {
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (index / (points.length - 1)) * plotW;
    const y = padTop + plotH - (pt.value / max) * plotH;
    return { ...pt, x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
    padTop + plotH
  ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(max * ratio),
    y: padTop + plotH - ratio * plotH,
  }));

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mt-4 h-56 w-full overflow-visible">
      <defs>
        <linearGradient id="cheriyalSalesArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9B3D2F" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#9B3D2F" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {yTicks.map((tick) => (
        <g key={tick.value}>
          <line
            x1={padLeft}
            y1={tick.y}
            x2={width - padRight}
            y2={tick.y}
            stroke="#E2D2BA"
            strokeDasharray={tick.value === 0 ? undefined : "3 3"}
            strokeOpacity={0.65}
          />
          <text
            x={padLeft - 10}
            y={tick.y + 4}
            textAnchor="end"
            className="fill-[#725548] text-[11px]"
          >
            ₹{tick.value.toLocaleString("en-IN")}
          </text>
        </g>
      ))}

      <path d={areaPath} fill="url(#cheriyalSalesArea)" />
      <path
        d={linePath}
        fill="none"
        stroke="#9B3D2F"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {coords.map((pt) => (
        <g key={pt.label}>
          <circle
            cx={pt.x}
            cy={pt.y}
            r="4.2"
            fill="#9B3D2F"
            stroke="#FFFDF9"
            strokeWidth="1.8"
          />
          <text
            x={pt.x}
            y={height - 8}
            textAnchor="middle"
            className="fill-[#725548] text-[11px] font-medium"
          >
            {pt.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function DashboardPage() {
  const [range, setRange] = useState<TimeRange>("daily");

  return (
    <div className="space-y-6">
      {/* Row 1: 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-crimson-soft text-crimson">
            <IndianRupee className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">Total Sales</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-heading text-2xl font-bold text-ink">
                ₹45,000
              </span>
              <span className="rounded-full bg-[#E5F1DF] px-2 py-0.5 text-[11px] font-semibold text-accent">
                ↑ +12%
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-crimson-soft text-crimson">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">Total Orders</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-heading text-2xl font-bold text-ink">
                128
              </span>
              <span className="rounded-full bg-[#E5F1DF] px-2 py-0.5 text-[11px] font-semibold text-accent">
                ↑ +8%
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-crimson-soft text-crimson">
            <Box className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">Total Products</p>
            <p className="mt-1 font-heading text-2xl font-bold text-ink">86</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-crimson-soft text-crimson">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">Customers</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-heading text-2xl font-bold text-ink">
                240
              </span>
              <span className="rounded-full bg-[#E5F1DF] px-2 py-0.5 text-[11px] font-semibold text-accent">
                ↑ +15%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Sales Overview + Low Stock Products */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-ink">
              Sales Overview
            </h2>
            <div className="inline-flex rounded-full border border-border bg-canvas p-1 text-xs font-medium">
              {(["daily", "weekly", "monthly"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setRange(option)}
                  className={`rounded-full px-3.5 py-1 capitalize transition ${
                    range === option
                      ? "bg-crimson text-surface shadow-xs"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <SalesChart range={range} />
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-ink">
              Low Stock Products
            </h2>
            <Link
              href="/products"
              className="text-xs font-semibold text-crimson hover:underline"
            >
              Manage
            </Link>
          </div>

          <div className="mt-4 divide-y divide-border/80">
            {LOW_STOCK_ITEMS.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <ArtworkThumb variant={item.thumb} />
                  <p className="truncate text-sm font-medium text-ink">
                    {item.name}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#F8DFDB] px-2.5 py-1 text-xs font-semibold text-crimson">
                  {item.left} left
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 3: Recent Orders + Best-Selling Products */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-ink">
              Recent Orders
            </h2>
            <Link
              href="/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-crimson hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="rounded-lg bg-crimson-soft/75 text-xs font-semibold text-muted">
                  <th className="rounded-l-lg px-3 py-2.5">Order ID</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Amount</th>
                  <th className="rounded-r-lg px-3 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/75">
                {RECENT_ORDERS.map((order) => (
                  <tr key={order.id}>
                    <td className="px-3 py-3 font-mono text-xs font-medium text-ink">
                      {order.id}
                    </td>
                    <td className="px-3 py-3 text-sm text-ink">
                      {order.customer}
                    </td>
                    <td className="px-3 py-3 text-sm font-medium text-ink">
                      {order.amount}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[order.status]}`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-ink">
              Best-Selling Products
            </h2>
            <Link
              href="/reports/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-crimson hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-crimson-soft/75 text-xs font-semibold text-muted">
                  <th className="rounded-l-lg px-3 py-2.5">Product</th>
                  <th className="px-3 py-2.5">Price</th>
                  <th className="rounded-r-lg px-3 py-2.5 text-right">
                    Units Sold
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/75">
                {BEST_SELLING.map((product) => (
                  <tr key={product.name}>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <ArtworkThumb variant={product.thumb} />
                        <span className="font-medium text-ink">
                          {product.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-medium text-ink">
                      {product.price}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-ink">
                      {product.unitsSold}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <p className="text-right text-[11px] text-muted">
        Preview studio metrics shown · Live figures will stream automatically as Products &amp; Orders modules are connected.
      </p>
    </div>
  );
}
