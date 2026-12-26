import { AnimatePresence, motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Menu, Moon, ShoppingBag, Sun, X } from "lucide-react";

import { CartSheet } from "@/components/cart-sheet";
import { useCart } from "@/lib/cart.jsx";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/", label: "Home" },
  { to: "/menu", label: "Menu" },
  { to: "/#about", label: "About" },
  // Admin login is commented out for now, as it is not needed for the public site. It can be uncommented when needed.
  // { to: "/auth", label: "Sign in" },
];

export function SiteHeader({ onOpenCart }) {
  const { totalItems } = useCart();
  const location = useLocation();
  const [internalCartOpen, setInternalCartOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === "undefined") return false;
    const savedTheme = localStorage.getItem("tradish-theme");
    return savedTheme ? savedTheme === "dark" : false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("tradish-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleOpenCart = () => {
    if (onOpenCart) onOpenCart();
    else setInternalCartOpen(true);
  };

  const isActive = (to) => {
    if (to === "/") return location.pathname === "/" && !location.hash;
    if (to === "/#about") return location.pathname === "/" && location.hash === "#about";
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  const handleNavClick = (to) => {
    setMobileOpen(false);
    if (to === "/#about" && location.pathname === "/") {
      const el = document.getElementById("about");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      <header
        className={cn(
          "sticky inset-x-0 top-0 z-40 transition-all duration-300",
          scrolled
            ? "border-b border-border/60 bg-background/88 shadow-sm backdrop-blur-lg"
            : "border-b border-transparent bg-background/75 backdrop-blur-sm"
        )}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
            aria-label="Tradish home"
          >
            <img
              src="/logo.png"
              alt=""
              className="h-8 w-8 shrink-0 rounded-full object-cover shadow-sm"
            />
            <span className="font-display text-xl font-bold tracking-[-0.025em] text-foreground">
              Tradish
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
            {navItems.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => handleNavClick(item.to)}
                  className={cn(
                    "relative py-1 text-sm whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded",
                    active ? "font-medium text-foreground" : "text-muted-foreground"
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="header-active-nav"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-primary"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setDarkMode((value) => !value)}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {darkMode ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleOpenCart}
              aria-label={`Open cart (${totalItems} items)`}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-colors duration-150 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <AnimatePresence mode="popLayout" initial={false}>
                {totalItems > 0 && (
                  <motion.span
                    key={totalItems}
                    initial={{ scale: 0.65, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.65, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 28 }}
                    className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-primary-foreground/20 px-1.5 text-[11px] font-semibold tabular-nums leading-none text-primary-foreground"
                  >
                    {totalItems}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="grid h-10 w-10 place-items-center rounded-full text-foreground transition-colors duration-150 hover:bg-secondary active:scale-95 md:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {mobileOpen && (
            <motion.nav
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="border-t border-border/60 bg-background/95 px-5 py-4 backdrop-blur-lg md:hidden"
              aria-label="Mobile navigation"
            >
              <div className="flex flex-col gap-1">
                {navItems.map((item) => {
                  const active = isActive(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => handleNavClick(item.to)}
                      className={cn(
                        "rounded-full px-4 py-2.5 text-sm transition-colors",
                        active
                          ? "bg-secondary font-medium text-foreground"
                          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {!onOpenCart && (
        <CartSheet open={internalCartOpen} onOpenChange={setInternalCartOpen} />
      )}
    </>
  );
}
