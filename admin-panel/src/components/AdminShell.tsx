"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Box,
  ChevronDown,
  ChevronRight,
  Globe,
  Home,
  LogOut,
  Menu,
  Settings,
  ShoppingBag,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { getAdminMe, logoutAdmin, type AdminAccount } from "@/lib/admin-api";
import { CheriyalLogo } from "./CheriyalMotif";

interface AdminSessionContextValue {
  admin: AdminAccount;
  reloadAdmin: () => Promise<void>;
}

const AdminSessionContext = createContext<AdminSessionContextValue | null>(null);

export function useAdminSession(): AdminSessionContextValue {
  const ctx = useContext(AdminSessionContext);
  if (!ctx) {
    throw new Error("useAdminSession must be used inside AdminShell");
  }
  return ctx;
}

interface NavSubItem {
  label: string;
  href?: string;
  action?: "logout";
}

interface NavSection {
  id: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  children?: NavSubItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: Home,
    href: "/dashboard",
  },
  {
    id: "products",
    label: "Products",
    icon: Box,
    children: [
      { label: "All Products", href: "/products" },
      { label: "Add Product", href: "/products/new" },
      { label: "Categories", href: "/products/categories" },
      { label: "Artists", href: "/products/artists" },
    ],
  },
  {
    id: "orders",
    label: "Orders",
    icon: ShoppingBag,
    children: [
      { label: "All Orders", href: "/orders" },
      { label: "Payments", href: "/orders/payments" },
    ],
  },
  {
    id: "customers",
    label: "Customers",
    icon: Users,
    children: [
      { label: "All Customers", href: "/customers" },
      { label: "Reviews", href: "/customers/reviews" },
    ],
  },
  {
    id: "website",
    label: "Website",
    icon: Globe,
    children: [
      { label: "Home Page", href: "/website" },
      { label: "Banners", href: "/website/banners" },
      { label: "Blog", href: "/website/blog" },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    icon: BarChart3,
    children: [
      { label: "Sales", href: "/reports/sales" },
      { label: "Products", href: "/reports/products" },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    children: [
      { label: "Profile", href: "/settings/profile" },
      { label: "Admin Users", href: "/settings/admins" },
      { label: "Audit Trail", href: "/audit-logs" },
      { label: "Logout", action: "logout" },
    ],
  },
];

function getInitialOpenSection(pathname: string): Record<string, boolean> {
  const open: Record<string, boolean> = {};
  for (const section of NAV_SECTIONS) {
    if (section.children?.some((child) => child.href && pathname.startsWith(child.href))) {
      open[section.id] = true;
    }
  }
  if (pathname.startsWith("/security")) {
    open.settings = true;
  }
  return open;
}

function getHeaderMeta(pathname: string): { title: string; subtitle: string } {
  if (pathname === "/dashboard") {
    return { title: "Dashboard", subtitle: "Welcome back, Admin" };
  }
  if (pathname === "/products/new") {
    return { title: "Add Product", subtitle: "Publish a new Cheriyal painting or mask" };
  }
  if (pathname === "/products/categories") {
    return { title: "Categories", subtitle: "Organize scrolls, frames, and masks" };
  }
  if (pathname === "/products/artists") {
    return { title: "Artists", subtitle: "Manage Nakashi artisans and creators" };
  }
  if (pathname.startsWith("/products")) {
    return { title: "All Products", subtitle: "Cheriyal paintings & traditional masks inventory" };
  }
  if (pathname === "/orders/payments") {
    return { title: "Payments", subtitle: "Transaction settlements and payment records" };
  }
  if (pathname.startsWith("/orders")) {
    return { title: "All Orders", subtitle: "Track processing, shipping, and deliveries" };
  }
  if (pathname === "/customers/reviews") {
    return { title: "Reviews", subtitle: "Moderate collector ratings and feedback" };
  }
  if (pathname.startsWith("/customers")) {
    return { title: "All Customers", subtitle: "Registered collector accounts" };
  }
  if (pathname === "/website/banners") {
    return { title: "Banners", subtitle: "Manage storefront hero & promotional banners" };
  }
  if (pathname === "/website/blog") {
    return { title: "Blog", subtitle: "Stories on Cheriyal Nakashi heritage" };
  }
  if (pathname.startsWith("/website")) {
    return { title: "Home Page", subtitle: "Curate featured storefront sections" };
  }
  if (pathname === "/reports/products") {
    return { title: "Product Reports", subtitle: "Best-sellers, margins, and stock alerts" };
  }
  if (pathname.startsWith("/reports")) {
    return { title: "Sales Reports", subtitle: "Revenue trends across daily, weekly, and monthly views" };
  }
  if (pathname === "/audit-logs") {
    return { title: "Audit Trail", subtitle: "Security and authentication activity logs" };
  }
  if (pathname === "/settings/profile") {
    return { title: "Profile", subtitle: "Manage your admin credentials and password" };
  }
  if (pathname === "/settings/admins" || pathname === "/security") {
    return { title: "Admin Users", subtitle: "Onboard and govern studio administrators" };
  }
  return { title: "Dashboard", subtitle: "Welcome back, Admin" };
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() =>
    getInitialOpenSection(pathname)
  );

  const loadSession = useCallback(async () => {
    try {
      const account = await getAdminMe();
      setAdmin(account);
    } catch {
      router.replace("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    getAdminMe()
      .then((account) => {
        if (active) setAdmin(account);
      })
      .catch(() => {
        if (active) router.replace("/login");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    setSigningOut(true);
    setProfileMenuOpen(false);
    try {
      await logoutAdmin();
    } finally {
      router.replace("/login");
    }
  };

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading || !admin) {
    return (
      <div className="flex min-h-screen bg-canvas">
        <aside className="hidden w-64 shrink-0 bg-[#3B2118] p-5 lg:flex lg:flex-col lg:justify-between">
          <div>
            <div className="flex items-center gap-3 pb-6">
              <div className="h-10.5 w-10.5 animate-pulse rounded-full bg-white/15" />
              <div className="space-y-2">
                <div className="h-3.5 w-28 animate-pulse rounded-md bg-white/20" />
                <div className="h-2.5 w-18 animate-pulse rounded-md bg-white/10" />
              </div>
            </div>
            <div className="space-y-2.5">
              <div className="h-10 w-full animate-pulse rounded-xl bg-crimson/55" />
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-10 w-full animate-pulse rounded-xl bg-white/8"
                />
              ))}
            </div>
          </div>
          <div className="h-13 w-full animate-pulse rounded-xl bg-white/8" />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="border-b border-border/70 bg-canvas/90 px-4 py-4 sm:px-7">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="h-6 w-36 animate-pulse rounded-lg bg-parchment" />
                <div className="h-3.5 w-44 animate-pulse rounded-md bg-parchment/80" />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-full bg-parchment" />
                <div className="h-10 w-24 animate-pulse rounded-full bg-parchment" />
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-7">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-5"
                >
                  <div className="h-12 w-12 shrink-0 animate-pulse rounded-xl bg-parchment" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-20 animate-pulse rounded bg-parchment" />
                    <div className="h-6 w-24 animate-pulse rounded bg-parchment/80" />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              <div className="h-72 animate-pulse rounded-2xl border border-border bg-surface lg:col-span-8" />
              <div className="h-72 animate-pulse rounded-2xl border border-border bg-surface lg:col-span-4" />
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface lg:col-span-6" />
              <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface lg:col-span-6" />
            </div>
          </main>
        </div>
      </div>
    );
  }

  const headerMeta = getHeaderMeta(pathname);
  const adminInitial = admin.email.charAt(0).toUpperCase() || "A";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#3B2118] text-[#F8F0E3]">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-5 pt-6 pb-5">
          <Link
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3"
          >
            <CheriyalLogo size={42} className="h-10.5 w-10.5 shrink-0 ring-1 ring-[#D6A64F]/45" />
            <div className="min-w-0">
              <p className="font-heading truncate text-base leading-tight font-bold tracking-wide text-[#F8F0E3] uppercase">
                Cheriyal Canvas
              </p>
              <p className="mt-0.5 text-xs text-[#F8F0E3]/70">Admin Panel</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-[#F8F0E3]/75 hover:bg-white/10 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 py-2">
          <ul className="space-y-1.5">
            {NAV_SECTIONS.map((section) => {
              const Icon = section.icon;
              const isDirectActive =
                section.href !== undefined &&
                (pathname === section.href || pathname.startsWith(`${section.href}/`));
              const isChildActive =
                section.children?.some(
                  (child) =>
                    child.href &&
                    (pathname === child.href || pathname.startsWith(`${child.href}/`))
                ) ?? false;
              const isOpen = Boolean(openSections[section.id]);

              if (section.href && !section.children) {
                return (
                  <li key={section.id}>
                    <Link
                      href={section.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                        isDirectActive
                          ? "bg-crimson text-[#F8F0E3] shadow-sm"
                          : "text-[#F8F0E3]/85 hover:bg-white/8 hover:text-[#F8F0E3]"
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5 shrink-0" />
                      <span>{section.label}</span>
                    </Link>
                  </li>
                );
              }

              return (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    aria-expanded={isOpen}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isChildActive
                        ? "bg-crimson/85 text-[#F8F0E3]"
                        : "text-[#F8F0E3]/85 hover:bg-white/8 hover:text-[#F8F0E3]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4.5 w-4.5 shrink-0" />
                      <span>{section.label}</span>
                    </span>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#F8F0E3]/70" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#F8F0E3]/70" />
                    )}
                  </button>

                  {isOpen && section.children && (
                    <ul className="mt-1 ml-4 space-y-1 border-l border-[#F8F0E3]/15 pl-3">
                      {section.children.map((child) => {
                        if (child.action === "logout") {
                          return (
                            <li key={child.label}>
                              <button
                                type="button"
                                onClick={handleLogout}
                                disabled={signingOut}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs font-medium text-[#F5B7AF] transition hover:bg-white/8 disabled:opacity-60"
                              >
                                <LogOut className="h-3.5 w-3.5" />
                                <span>{signingOut ? "Signing out..." : child.label}</span>
                              </button>
                            </li>
                          );
                        }

                        const active =
                          child.href === pathname ||
                          (child.href === "/settings/admins" && pathname === "/security");

                        return (
                          <li key={child.label}>
                            <Link
                              href={child.href!}
                              onClick={() => setMobileOpen(false)}
                              className={`block rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                                active
                                  ? "bg-white/15 text-[#D6A64F]"
                                  : "text-[#F8F0E3]/75 hover:bg-white/8 hover:text-[#F8F0E3]"
                              }`}
                            >
                              {child.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="border-t border-[#F8F0E3]/10 px-4 py-4">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-[#F8F0E3]">
              {admin.email}
            </p>
            <p className="text-[11px] text-[#D6A64F]">Active Studio Admin</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            title="Sign out"
            className="rounded-lg p-1.5 text-[#F8F0E3]/75 transition hover:bg-white/10 hover:text-[#F8F0E3]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <AdminSessionContext.Provider value={{ admin, reloadAdmin: loadSession }}>
      <div className="flex min-h-screen bg-canvas">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-0 h-screen">{sidebarContent}</div>
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 h-full w-68 shadow-2xl">
              {sidebarContent}
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-border/70 bg-canvas/90 px-4 py-4 backdrop-blur-md sm:px-7">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="rounded-xl border border-border bg-surface p-2 text-ink hover:bg-parchment lg:hidden"
                  aria-label="Open navigation"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <h1 className="font-heading truncate text-2xl font-bold text-ink sm:text-[26px]">
                    {headerMeta.title}
                  </h1>
                  <p className="truncate text-xs text-muted sm:text-sm">
                    {headerMeta.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href="/audit-logs"
                  aria-label="View audit alerts"
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-ink transition hover:bg-parchment"
                >
                  <Bell className="h-4.5 w-4.5" />
                  <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-crimson ring-2 ring-surface" />
                </Link>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    className="flex items-center gap-2.5 rounded-full border border-border bg-surface py-1.5 pr-3 pl-1.5 text-sm font-medium text-ink transition hover:bg-parchment"
                  >
                    <span className="flex h-7.5 w-7.5 items-center justify-center rounded-full bg-crimson-soft text-xs font-bold text-crimson">
                      {adminInitial}
                    </span>
                    <span className="hidden sm:inline">Admin</span>
                    <ChevronDown className="h-4 w-4 text-muted" />
                  </button>

                  {profileMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-border bg-surface p-2 shadow-lg">
                      <div className="border-b border-border px-3 py-2">
                        <p className="truncate text-xs font-semibold text-ink">
                          {admin.email}
                        </p>
                        <p className="text-[11px] text-muted">Studio Administrator</p>
                      </div>
                      <div className="mt-1 space-y-0.5 text-xs">
                        <Link
                          href="/settings/profile"
                          onClick={() => setProfileMenuOpen(false)}
                          className="block rounded-lg px-3 py-2 font-medium text-ink hover:bg-parchment"
                        >
                          Profile &amp; Password
                        </Link>
                        <Link
                          href="/settings/admins"
                          onClick={() => setProfileMenuOpen(false)}
                          className="block rounded-lg px-3 py-2 font-medium text-ink hover:bg-parchment"
                        >
                          Admin Users
                        </Link>
                        <Link
                          href="/audit-logs"
                          onClick={() => setProfileMenuOpen(false)}
                          className="block rounded-lg px-3 py-2 font-medium text-ink hover:bg-parchment"
                        >
                          Audit Trail
                        </Link>
                        <button
                          type="button"
                          onClick={handleLogout}
                          disabled={signingOut}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold text-crimson hover:bg-crimson-soft"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>{signingOut ? "Signing out..." : "Logout"}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-7">
            {children}
          </main>
        </div>
      </div>
    </AdminSessionContext.Provider>
  );
}
