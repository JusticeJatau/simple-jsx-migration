import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FoodImage } from "@/components/food-image";
import { QuantityStepper } from "@/components/quantity-stepper";
import { useCart } from "@/lib/cart.jsx";
import { formatNaira } from "@/lib/format";

export function CartSheet({ open, onOpenChange }) {
  const { items, increment, decrement, remove, subtotal, totalItems } = useCart();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 border-l border-border/60 bg-background p-0 sm:max-w-[420px]">
        <SheetHeader className="border-b border-border/60 px-6 pb-4 pt-6 text-left">
          <SheetTitle className="font-display text-2xl text-foreground">
            Your order
          </SheetTitle>
          <SheetDescription className="text-sm text-muted-foreground tabular-nums">
            {totalItems === 0
              ? "Add dishes from the menu to begin."
              : `${totalItems} ${totalItems === 1 ? "item" : "items"} ready for checkout.`}
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-secondary text-muted-foreground">
              <ShoppingBag className="h-6 w-6" strokeWidth={1.6} />
            </div>
            <div className="space-y-1">
              <p className="text-base font-medium text-foreground">Your cart is empty</p>
              <p className="text-sm text-muted-foreground">
                Explore the menu and pick something you feel like eating.
              </p>
            </div>
            <Link
              to="/menu"
              onClick={() => onOpenChange(false)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 active:scale-[0.97]"
            >
              Explore our menu
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <ul className="space-y-4">
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.li
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -16, transition: { duration: 0.16 } }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="flex gap-4 rounded-xl bg-card p-3 shadow-card"
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                      <FoodImage src={item.image_url} alt={item.name} />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                            {formatNaira(item.price)} each
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(item.id)}
                          aria-label={`Remove ${item.name} from cart`}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-3 pt-2.5">
                        <QuantityStepper
                          quantity={item.quantity}
                          onIncrement={() => increment(item.id)}
                          onDecrement={() => decrement(item.id)}
                          size="sm"
                          tone="subtle"
                          itemName={item.name}
                          showTrashOnOne
                        />
                        <span className="text-sm font-semibold tabular-nums text-foreground">
                          {formatNaira(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        )}

        {items.length > 0 && (
          <SheetFooter className="flex-col gap-4 border-t border-border/60 bg-card px-6 py-5 sm:flex-col">
            <div className="w-full space-y-1.5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-muted-foreground">Subtotal</span>
                <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-foreground">
                  {formatNaira(subtotal)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Delivery fee is calculated when you pick your area at checkout.
              </p>
            </div>

            <Link
              to="/checkout"
              onClick={() => onOpenChange(false)}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Proceed to checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}