import { statusLabel } from "@/lib/format";

const styles = {
  pending: "bg-secondary text-foreground border border-border/70",
  preparing: "bg-amber-50 text-amber-900 border border-amber-200/80 dark:bg-amber-950/55 dark:text-amber-200 dark:border-amber-800/60",
  ready: "bg-orange-50 text-orange-900 border border-orange-200/80 dark:bg-orange-950/55 dark:text-orange-200 dark:border-orange-800/60",
  out_for_delivery: "bg-primary text-primary-foreground border border-primary",
  completed: "bg-emerald-50 text-emerald-900 border border-emerald-200/80 dark:bg-emerald-950/55 dark:text-emerald-200 dark:border-emerald-800/60",
  cancelled: "bg-red-50 text-red-900 border border-red-200/80 dark:bg-red-950/55 dark:text-red-200 dark:border-red-800/60",
};

export function OrderStatusBadge({ status }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status] ?? "bg-secondary text-foreground border border-border/70"}`}
    >
      {statusLabel(status)}
    </span>
  );
}