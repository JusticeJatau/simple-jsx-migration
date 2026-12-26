import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-charcoal text-charcoal-foreground">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt=""
                className="h-9 w-9 rounded-full object-cover ring-1 ring-white/15"
              />
              <span className="font-display text-xl font-bold tracking-[-0.02em] text-charcoal-foreground">
                Tradish
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-charcoal-muted">
              Fresh Nigerian dishes cooked to order and delivered directly from our kitchen.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-charcoal-muted">
              <MapPin className="h-4 w-4 shrink-0 text-primary" />
              <span>Damaturu, Yobe State</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-12 sm:gap-20">
            <div>
              <h2 className="font-display text-sm font-semibold text-charcoal-foreground">
                Explore
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-charcoal-muted">
                <li>
                  <Link to="/" className="transition-colors hover:text-charcoal-foreground">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/menu" className="transition-colors hover:text-charcoal-foreground">
                    Menu
                  </Link>
                </li>
                <li>
                  <Link to="/#about" className="transition-colors hover:text-charcoal-foreground">
                    About
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-display text-sm font-semibold text-charcoal-foreground">
                Ordering
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-charcoal-muted">
                <li>
                  <Link to="/checkout" className="transition-colors hover:text-charcoal-foreground">
                    Checkout
                  </Link>
                </li>
                {/* Admin Login */}
                {/* <li>
                  <Link to="/auth" className="transition-colors hover:text-charcoal-foreground">
                    Staff sign in
                  </Link>
                </li> */}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-charcoal-border pt-6 text-xs text-charcoal-muted">
          © {new Date().getFullYear()} Tradish
        </div>
      </div>
    </footer>
  );
}
