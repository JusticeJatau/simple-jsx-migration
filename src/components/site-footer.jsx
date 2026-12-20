import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-card text-foreground">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt=""
                className="h-8 w-8 rounded-md object-cover"
              />
              <span className="font-display text-xl text-foreground">Tradish</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Fresh Nigerian dishes cooked to order and delivered directly from our kitchen.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 shrink-0 text-primary" />
              <span>Damaturu, Yobe State</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:gap-16">
            <div>
              <h2 className="font-sans text-sm font-semibold text-foreground">Explore</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                <li>
                  <Link to="/" className="transition-colors hover:text-foreground">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/menu" className="transition-colors hover:text-foreground">
                    Menu
                  </Link>
                </li>
                <li>
                  <Link to="/#about" className="transition-colors hover:text-foreground">
                    About
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-sm font-semibold text-foreground">Ordering</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                <li>
                  <Link to="/checkout" className="transition-colors hover:text-foreground">
                    Checkout
                  </Link>
                </li>
                <li>
                  <Link to="/auth" className="transition-colors hover:text-foreground">
                    Staff sign in
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} Tradish
        </div>
      </div>
    </footer>
  );
}
