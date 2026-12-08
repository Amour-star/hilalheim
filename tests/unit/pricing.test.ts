import { describe, expect, it } from "vitest";
import {
  calculateCartTotals,
  freeShippingRemainingCents,
  lowestPrice,
  pickShippingRate,
  shippingCostCents,
} from "@/lib/pricing";

const dhl = { id: "dhl", price_cents: 490, free_from_cents: 4900, countries: ["DE"], sort_order: 0 };

describe("shipping", () => {
  it("charges shipping below the threshold", () => {
    expect(shippingCostCents(4899, dhl)).toBe(490);
  });

  it("is free from the threshold on", () => {
    expect(shippingCostCents(4900, dhl)).toBe(0);
    expect(shippingCostCents(10000, dhl)).toBe(0);
  });

  it("always charges without a threshold", () => {
    expect(shippingCostCents(100000, { price_cents: 490, free_from_cents: null })).toBe(490);
  });

  it("tells how much is missing for free shipping", () => {
    expect(freeShippingRemainingCents(2990, dhl)).toBe(1910);
    expect(freeShippingRemainingCents(5000, dhl)).toBe(0);
    expect(freeShippingRemainingCents(5000, undefined)).toBe(0);
  });

  it("picks the first rate that ships to the country", () => {
    const at = { ...dhl, id: "at", countries: ["AT"], sort_order: -1 };
    expect(pickShippingRate([at, dhl], "DE")?.id).toBe("dhl");
    expect(pickShippingRate([at, dhl], "AT")?.id).toBe("at");
    expect(pickShippingRate([dhl], "FR")).toBeUndefined();
  });
});

describe("calculateCartTotals()", () => {
  it("adds shipping and extracts 19 % VAT (regular)", () => {
    const totals = calculateCartTotals({
      lines: [{ unitPriceCents: 2990, quantity: 1 }],
      shippingRate: dhl,
      vatMode: "regular",
      vatRate: 19,
    });
    expect(totals).toEqual({ subtotalCents: 2990, shippingCents: 490, totalCents: 3480, vatCents: 556 });
  });

  it("applies free shipping and multiplies quantities", () => {
    const totals = calculateCartTotals({
      lines: [
        { unitPriceCents: 1290, quantity: 2 },
        { unitPriceCents: 3490, quantity: 1 },
      ],
      shippingRate: dhl,
      vatMode: "regular",
      vatRate: 19,
    });
    expect(totals.subtotalCents).toBe(6070);
    expect(totals.shippingCents).toBe(0);
    expect(totals.totalCents).toBe(6070);
  });

  it("shows no VAT for Kleinunternehmer", () => {
    const totals = calculateCartTotals({
      lines: [{ unitPriceCents: 2990, quantity: 1 }],
      shippingRate: dhl,
      vatMode: "kleinunternehmer",
      vatRate: 19,
    });
    expect(totals.vatCents).toBe(0);
    expect(totals.totalCents).toBe(3480);
  });

  it("charges no shipping for an empty cart", () => {
    const totals = calculateCartTotals({ lines: [], shippingRate: dhl, vatMode: "regular", vatRate: 19 });
    expect(totals).toEqual({ subtotalCents: 0, shippingCents: 0, totalCents: 0, vatCents: 0 });
  });
});

describe("lowestPrice()", () => {
  it("returns the cheapest variant", () => {
    expect(lowestPrice([{ price_cents: 6490 }, { price_cents: 2990 }])?.price_cents).toBe(2990);
    expect(lowestPrice([])).toBeUndefined();
  });
});
