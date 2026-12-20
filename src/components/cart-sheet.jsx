import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { FoodImage } from "@/components/food-image";
import { useCart } from "@/lib/cart.jsx";
import { formatNaira } from "@/lib/format";

export function CartSheet({ open, onOpenChange }) {
  const { items, increment, decrement, remove, subtotal } = useCart();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border px-6 py-5 text-left">
          <SheetTitle className="font-display text-2xl">Your order</SheetTitle>
          <SheetDescription>
            Review your items before heading to checkout.
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag className="h-8 w-8 text-muted-foreground/60" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-medium text-foreground">Your cart is empty</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Pick something from the menu to get started.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="rounded-md">
              <Link to="/menu" onClick={() => onOpenChange(false)}>
                Explore our menu
              </Link>
            </Button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li key={item.id} className="flex gap-3.5 py-4 first:pt-1">
                  <div className="h-18 w-18 shrink-0 overflow-hidden rounded-md bg-muted">
                    <FoodImage src={item.image_url} alt={item.name} />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => remove(item.id)}
                        className="shrink-0 p-0.5 text-muted-foreground transition-colors hover:text-destructive"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                      {formatNaira(item.price)} each
                    </p>
                    <div className="mt-auto flex items-center gap-2 pt-2">
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-8 w-8 rounded-md"
                        onClick={() => decrement(item.id)}
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                      <span className="w-6 text-center text-sm font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-8 w-8 rounded-md"
                        onClick={() => increment(item.id)}
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                      <span className="ml-auto text-sm font-semibold tabular-nums text-foreground">
                        {formatNaira(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <SheetFooter className="flex-col gap-3 border-t border-border bg-card px-6 py-5 sm:flex-col">
          <div className="flex w-full items-center justify-between">
            <span className="text-sm text-muted-foreground">Subtotal</span>
            <span className="text-lg font-semibold tabular-nums text-foreground">
              {formatNaira(subtotal)}
            </span>
          </div>
          {items.length > 0 ? (
            <Button asChild className="h-11 w-full rounded-md font-medium">
              <Link to="/checkout" onClick={() => onOpenChange(false)}>
                Proceed to checkout
              </Link>
            </Button>
          ) : (
            <Button disabled className="h-11 w-full rounded-md font-medium">
              Proceed to checkout
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}