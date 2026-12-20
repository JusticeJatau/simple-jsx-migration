import { statusLabel } from "@/lib/format";

const styles = {
  pending: "bg-secondary text-secondary-foreground",
  preparing: "bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
  ready: "bg-orange-50 text-orange-900 dark:bg-orange-950/60 dark:text-orange-200",
  out_for_delivery: "bg-primary text-primary-foreground",
  completed: "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200",
  cancelled: "bg-red-50 text-red-900 dark:bg-red-950/60 dark:text-red-200",
};

export function OrderStatusBadge({ status }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${styles[status] ?? "bg-secondary text-secondary-foreground"}`}
    >
      {statusLabel(status)}
    </span>
  );
}