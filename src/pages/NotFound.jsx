import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <div className="max-w-sm text-center">
        <p className="font-display text-7xl font-extrabold tabular-nums text-primary">404</p>
        <h1 className="mt-3 font-display text-2xl font-bold text-foreground">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex h-10 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.97]"
          >
            Go home
          </Link>
          <Link
            to="/menu"
            className="inline-flex h-10 items-center rounded-full bg-secondary px-6 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Explore menu
          </Link>
        </div>
      </div>
    </div>
  );
}