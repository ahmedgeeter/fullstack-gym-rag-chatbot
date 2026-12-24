"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { PriceDisplay } from "@/components/products/PriceDisplay";
import { QuantitySelector } from "@/components/products/QuantitySelector";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { callApi } from "@/lib/utils/client";
import type { ProductSummary } from "@/types/catalog";

type Cart = {
  subtotal: number;
  items: Array<{ id: string; quantity: number; product: ProductSummary }>;
};
type Order = { orderNumber: string; total: number; guestEmail: string };
type CartViewProps = {
  shippingMethods: Array<{ id: string; name: string; price: number; etaDays: number }>;
  paymentMethods: Array<{ id: string; name: string }>;
};

const addressFields = [
  { name: "fullName", label: "Full name", autoComplete: "name", minLength: 2 },
  { name: "line1", label: "Address", autoComplete: "address-line1", minLength: 2 },
  { name: "city", label: "City", autoComplete: "address-level2", minLength: 2 },
  { name: "postalCode", label: "Postal code", autoComplete: "postal-code", minLength: 3 },
  { name: "country", label: "Country", autoComplete: "country-name", minLength: 2 },
];

const selectClasses =
  "h-11 w-full rounded-[var(--radius-sm)] border border-border bg-surface px-3 text-sm";

export const CartView = ({ shippingMethods, paymentMethods }: CartViewProps) => {
  const [cart, setCart] = useState<Cart | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [shippingId, setShippingId] = useState(shippingMethods[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    callApi<Cart>("/api/cart", "POST")
      .then(setCart)
      .catch((reason: Error) => setError(reason.message));
  }, []);

  const checkout = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();

    void run(async () => {
      setOrder(
        await callApi<Order>("/api/checkout", "POST", {
          email: value("email"),
          shippingAddress: Object.fromEntries(
            addressFields.map(({ name }) => [name, value(name)])
          ),
          shippingMethodId: shippingId,
          paymentMethodId: value("paymentMethodId"),
        })
      );
    });
  };

  if (order) {
    return (
      <div className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-8">
        <h3 className="text-xl font-semibold">Order {order.orderNumber} saved</h3>
        <PriceDisplay price={order.total} size="lg" />
        <p className="text-sm text-muted">
          This is a demo store: nothing was charged, no email is sent and nothing will ship.
        </p>
        <Link href="/shop" className={buttonClasses("primary", "md")}>
          Back to the shop
        </Link>
      </div>
    );
  }

  if (!cart) {
    return error ? (
      <EmptyState title="The cart could not be loaded" description={error} />
    ) : (
      <EmptyState title="Loading your cart" />
    );
  }

  if (!cart.items.length) {
    return (
      <div className="space-y-6 text-center">
        <EmptyState title="Your cart is empty" description="Add equipment from the shop." />
        <Link href="/shop" className={buttonClasses("primary", "md")}>
          Shop equipment
        </Link>
      </div>
    );
  }

  const shippingPrice = shippingMethods.find(({ id }) => id === shippingId)?.price ?? 0;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <ul className="space-y-4">
        {cart.items.map(({ id, quantity, product }) => (
          <li
            key={id}
            className="flex flex-wrap items-center gap-4 rounded-[var(--radius-lg)] border border-border bg-surface p-4"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.images[0]?.url ?? "/images/fallback/product.jpg"}
              alt=""
              className="h-20 w-20 rounded-[var(--radius-sm)] object-cover"
            />
            <div className="min-w-40 flex-1 space-y-1">
              <Link href={`/products/${product.slug}`} className="text-sm font-semibold">
                {product.name}
              </Link>
              <PriceDisplay price={product.price * quantity} size="sm" />
            </div>
            <fieldset disabled={busy} className="flex items-center gap-3">
              <QuantitySelector
                value={quantity}
                onChange={(next) =>
                  void run(async () =>
                    setCart(
                      await callApi<Cart>("/api/cart", "PATCH", {
                        productId: product.id,
                        quantity: next,
                      })
                    )
                  )
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  void run(async () =>
                    setCart(await callApi<Cart>(`/api/cart/items/${id}`, "DELETE"))
                  )
                }
              >
                Remove
              </Button>
            </fieldset>
          </li>
        ))}
      </ul>

      <form
        onSubmit={checkout}
        className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5"
      >
        <p className="rounded-[var(--radius-md)] bg-accent-soft p-3 text-xs">
          Demo checkout: use made-up details. Nothing is charged or shipped.
        </p>
        <div className="space-y-1">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required autoComplete="email" />
        </div>
        {addressFields.map(({ name, label, ...input }) => (
          <div key={name} className="space-y-1">
            <Label htmlFor={name}>{label}</Label>
            <Input id={name} name={name} required {...input} />
          </div>
        ))}
        <div className="space-y-1">
          <Label htmlFor="shippingMethodId">Delivery</Label>
          <select
            id="shippingMethodId"
            value={shippingId}
            onChange={(event) => setShippingId(event.target.value)}
            className={selectClasses}
          >
            {shippingMethods.map((method) => (
              <option key={method.id} value={method.id}>
                {method.name} (€{method.price}, {method.etaDays} days)
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="paymentMethodId">Payment</Label>
          <select id="paymentMethodId" name="paymentMethodId" className={selectClasses}>
            {paymentMethods.map((method) => (
              <option key={method.id} value={method.id}>
                {method.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-between border-t border-border pt-4 text-sm">
          <span className="text-muted">Total with delivery</span>
          <PriceDisplay price={cart.subtotal + shippingPrice} size="lg" />
        </div>
        {error ? (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={busy}>
          Place demo order
        </Button>
      </form>
    </div>
  );
};
