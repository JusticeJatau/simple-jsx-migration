import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  ClipboardList,
  ExternalLink,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Sun,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useAuthUser } from "@/components/protected-route";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { OrdersPanel } from "@/components/admin/orders-panel";
import { MenuPanel } from "@/components/admin/menu-panel";
import { DeliveryPanel } from "@/components/admin/delivery-panel";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    id: "orders",
    label: "Orders",
    description: "Track and update incoming paid orders.",
    icon: ClipboardList,
  },
  {
    id: "menu",
    label: "Menu",
    description: "Add dishes, update prices, photos, and availability.",
    icon: UtensilsCrossed,
  },
  {
    id: "delivery",
    label: "Delivery",
    description: "Configure active regions, areas, and delivery fees.",
    icon: MapPin,
  },
];

function useDarkMode() {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === "undefined") return false;
    const savedTheme = localStorage.getItem("tradish-theme");
    return savedTheme
      ? savedTheme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("tradish-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  return [darkMode, setDarkMode];
}

function SidebarContent({ activeSection, onSelect, email, onSignOut, onClose }) {
  return (
    <div className="flex h-full flex-col bg-charcoal text-charcoal-foreground">
      <div className="flex h-16 items-center justify-between border-b border-charcoal-border px-5">
        <Link to="/" className="flex items-center gap-2.5" onClick={onClose}>
          <img
            src="/logo.png"
            alt="Tradish"
            className="h-8 w-8 rounded-full object-cover ring-1 ring-white/15"
          />
          <div className="leading-tight">
            <span className="block font-display text-base font-bold tracking-tight text-charcoal-foreground">
              Tradish
            </span>
            <span className="block text-[11px] font-medium text-charcoal-muted">
              Kitchen admin
            </span>
          </div>
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="grid h-8 w-8 place-items-center rounded-full text-charcoal-muted hover:bg-white/10 hover:text-charcoal-foreground lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1.5 px-3 py-5" aria-label="Admin navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onClose?.();
              }}
              className={cn(
                "relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-white/10 text-charcoal-foreground"
                  : "text-charcoal-muted hover:bg-white/5 hover:text-charcoal-foreground"
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary"
                />
              )}
              <Icon className={cn("h-4 w-4 shrink-0", active && "text-primary")} />
              <span>{item.label}</span>
            </button>
          );
        })}

        <div className="my-4 border-t border-charcoal-border" />

        <Link
          to="/"
          onClick={onClose}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-charcoal-muted transition-colors hover:bg-white/5 hover:text-charcoal-foreground"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          <span>View storefront</span>
        </Link>
      </nav>

      <div className="border-t border-charcoal-border p-4">
        <div className="mb-3 px-1">
          <p className="text-[11px] font-medium uppercase tracking-wider text-charcoal-muted">
            Signed in as
          </p>
          <p className="mt-0.5 truncate text-xs font-medium text-charcoal-foreground">
            {email}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-charcoal-border bg-white/5 px-4 py-2 text-xs font-medium text-charcoal-foreground transition-colors hover:bg-white/10"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );
}

function AdminPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = useAuthUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useDarkMode();

  const paramSection = searchParams.get("section");
  const activeSection = NAV_ITEMS.some((item) => item.id === paramSection)
    ? paramSection
    : "orders";

  const setActiveSection = (section) => {
    setSearchParams({ section }, { replace: true });
  };

  useEffect(() => {
    document.title = "Kitchen Admin - Tradish";
  }, []);

  const { data: roleData, isLoading: roleLoading } = useQuery({
    queryKey: ["role", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);
      return (data ?? []).map((r) => r.role);
    },
  });

  if (!user) return null;

  const isAdmin = roleData?.includes("admin");

  const signOut = async () => {
    await supabase.auth.signOut();
    qc.clear();
    navigate("/auth");
  };

  if (roleLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-charcoal-border bg-charcoal text-charcoal-foreground">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="Tradish"
                className="h-8 w-8 rounded-full object-cover ring-1 ring-white/15"
              />
              <span className="font-display text-base font-bold">Tradish - Admin</span>
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDarkMode((v) => !v)}
                aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                className="grid h-9 w-9 place-items-center rounded-full border border-charcoal-border text-charcoal-foreground transition-colors hover:bg-white/10"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <Button
                size="sm"
                variant="ghost"
                onClick={signOut}
                className="rounded-full text-charcoal-foreground hover:bg-white/10"
              >
                <LogOut className="mr-1.5 h-4 w-4" />
                Sign out
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-lg px-4 py-20 text-center">
          <h1 className="font-display text-3xl font-bold text-foreground">Awaiting access</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Your account <span className="font-medium text-foreground">{user.email}</span> is
            signed in, but does not have an admin role yet.
          </p>
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-5 text-left text-sm shadow-card">
            <p className="font-medium text-foreground">
              To grant admin access, ask the site owner to run:
            </p>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-charcoal p-4 text-xs text-charcoal-foreground">
{`INSERT INTO public.user_roles (user_id, role)
VALUES ('${user.id}', 'admin');`}
            </pre>
          </div>
          <Button className="mt-6 rounded-full px-6" onClick={signOut}>
            Sign out
          </Button>
        </main>
      </div>
    );
  }

  const currentNav = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop charcoal sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-charcoal-border lg:block">
        <SidebarContent
          activeSection={activeSection}
          onSelect={setActiveSection}
          email={user.email}
          onSignOut={signOut}
        />
      </aside>

      {/* Mobile slide-over charcoal sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="fixed inset-y-0 left-0 z-50 w-72 max-w-[82vw] border-r border-charcoal-border lg:hidden"
            >
              <SidebarContent
                activeSection={activeSection}
                onSelect={setActiveSection}
                email={user.email}
                onSignOut={signOut}
                onClose={() => setMobileOpen(false)}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border/80 bg-background/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold text-foreground sm:text-xl">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => setDarkMode((value) => !value)}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="grid h-9 w-9 place-items-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
              {currentNav.label}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{currentNav.description}</p>
          </div>

          {activeSection === "orders" && <OrdersPanel />}
          {activeSection === "menu" && <MenuPanel />}
          {activeSection === "delivery" && <DeliveryPanel />}
        </main>
      </div>
    </div>
  );
}

export default AdminPage;
