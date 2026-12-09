import "server-only";

/**
 * Hands the paid items of an order to their fulfilment provider. Self-fulfilled items simply
 * wait in the admin packing list. Gelato and print-file generation are added in milestone 6;
 * until then every item stays `pending`.
 */
export async function triggerFulfillment(orderId: string): Promise<void> {
  void orderId;
}
