import { z } from "zod";

/** What the browser stores per cart line: ids, quantity and personalisation – never prices. */
export const cartLineInputSchema = z.object({
  lineId: z.string().min(1).max(64),
  variantId: z.uuid(),
  quantity: z.number().int().min(1).max(99),
  personalization: z.record(z.string().max(40), z.string().max(200)).optional(),
});

export const cartInputSchema = z.array(cartLineInputSchema).max(50);

export type CartLineInput = z.infer<typeof cartLineInputSchema>;

/** Upper bound per line, independent of stock. */
export const MAX_QUANTITY_PER_LINE = 20;
