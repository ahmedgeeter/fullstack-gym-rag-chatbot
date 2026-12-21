"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PriceDisplay } from "@/components/products/PriceDisplay";
import { QuantitySelector } from "@/components/products/QuantitySelector";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { callApi } from "@/lib/utils/client";

type AddToCartSectionProps = {
  productId: string;
  price: number;
  compareAtPrice?: number | null;
  stockStatus?: string;
  shippingEstimateDays?: number | null;
};

export const AddToCartSection = ({
  productId,
  price,
  compareAtPrice,
  stockStatus = "IN_STOCK",
  shippingEstimateDays,
}: AddToCartSectionProps) => {
  const [quantity, setQuantity] = useState(1);
  const [state, setState] = useState<"idle" | "saving" | "added">("idle");
  const [error, setError] = useState("");
  const soldOut = stockStatus === "OUT_OF_STOCK";

  const addToCart = async () => {
    setState("saving");
    setError("");
    try {
      await callApi("/api/cart", "PATCH", { productId, quantity });
      setState("added");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong.");
      setState("idle");
    }
  };

  return (
    <div className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <PriceDisplay price={price} compareAtPrice={compareAtPrice} size="lg" />
        <StatusBadge status={stockStatus} />
      </div>
      <p className="text-sm text-muted">
        {shippingEstimateDays
          ? `Ships in ${shippingEstimateDays}–${shippingEstimateDays + 2} days.`
          : "Ships in 5–7 working days across Europe."}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <QuantitySelector value={quantity} onChange={setQuantity} />
        <Button
          className="flex-1"
          type="button"
          disabled={soldOut || state === "saving"}
          onClick={addToCart}
        >
          {soldOut ? "Out of stock" : "Add to cart"}
        </Button>
      </div>
      <p role="status" className="text-sm">
        {state === "added" ? (
          <>
            {quantity} in your cart.{" "}
            <Link href="/cart" className="font-semibold text-accent underline">
              View cart
            </Link>
          </>
        ) : (
          <span className="text-error">{error}</span>
        )}
      </p>
      <div className="text-xs text-muted">VAT included · Assembly guides provided</div>
    </div>
  );
};
