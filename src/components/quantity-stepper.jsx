import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const sizeStyles = {
  sm: {
    container: "h-8 px-1 gap-0.5",
    button: "h-6 w-6",
    icon: "h-3 w-3",
    value: "min-w-[1.5rem] text-xs",
  },
  md: {
    container: "h-9 px-1 gap-0.5",
    button: "h-7 w-7",
    icon: "h-3.5 w-3.5",
    value: "min-w-[1.6rem] text-sm",
  },
  lg: {
    container: "h-11 px-1.5 gap-1",
    button: "h-8 w-8",
    icon: "h-4 w-4",
    value: "min-w-[2rem] text-sm",
  },
};

const toneStyles = {
  primary: {
    container: "bg-primary text-primary-foreground shadow-sm",
    button: "hover:bg-primary-foreground/15 active:scale-90 text-primary-foreground",
  },
  subtle: {
    container: "bg-secondary text-secondary-foreground",
    button: "hover:bg-background active:scale-90 text-foreground",
  },
};

export function QuantityStepper({
  quantity,
  onIncrement,
  onDecrement,
  size = "md",
  tone = "subtle",
  itemName = "item",
  showTrashOnOne = false,
  min = 0,
  className,
}) {
  const s = sizeStyles[size] ?? sizeStyles.md;
  const t = toneStyles[tone] ?? toneStyles.subtle;
  const isRemoving = showTrashOnOne && quantity <= 1;
  const disableDec = !showTrashOnOne && quantity <= min;

  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center rounded-full transition-colors",
        s.container,
        t.container,
        className
      )}
      role="group"
      aria-label={`Quantity for ${itemName}`}
    >
      <button
        type="button"
        disabled={disableDec}
        onClick={onDecrement}
        aria-label={isRemoving ? `Remove ${itemName}` : `Decrease quantity of ${itemName}`}
        className={cn(
          "grid shrink-0 place-items-center rounded-full transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 disabled:pointer-events-none",
          s.button,
          t.button
        )}
      >
        {isRemoving ? (
          <Trash2 className={s.icon} />
        ) : (
          <Minus className={s.icon} />
        )}
      </button>

      <span
        className={cn(
          "relative inline-flex items-center justify-center overflow-hidden text-center font-semibold tabular-nums leading-none",
          s.value
        )}
        aria-live="polite"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={quantity}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="inline-block"
          >
            {quantity}
          </motion.span>
        </AnimatePresence>
      </span>

      <button
        type="button"
        onClick={onIncrement}
        aria-label={`Increase quantity of ${itemName}`}
        className={cn(
          "grid shrink-0 place-items-center rounded-full transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          s.button,
          t.button
        )}
      >
        <Plus className={s.icon} />
      </button>
    </div>
  );
}
