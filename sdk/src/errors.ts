/**
 * Why an amount was refused. A code rather than a message, because a caller can
 * only recover from a failure it can name and a message is free to be reworded
 */
export type AmountFault =
  | "not-whole-satoshi"
  | "not-whole-millisatoshi"
  | "not-a-decimal"
  | "too-precise"
  | "unknown-currency";

/**
 * Thrown when a price cannot be held exactly. Every constructor of an amount
 * throws this rather than returning something approximate, because a payment
 * library that rounds silently moves the wrong money
 */
export class AmountError extends Error {
  /**
   * Whether a failure is one of these, without asking whether it is this exact
   * class. Every entry point carries its own copy of the class, so a price
   * refused inside `thunder-bridge/price` is not `instanceof` the `AmountError`
   * imported from `thunder-bridge`. The name and the code are the same in every
   * copy, so this holds where `instanceof` does not
   */
  static is(failure: unknown): failure is AmountError {
    return failure instanceof Error && failure.name === "AmountError" && "code" in failure;
  }

  readonly code: AmountFault;

  constructor(code: AmountFault, detail: string) {
    super(`${code}: ${detail}`);
    this.name = "AmountError";
    this.code = code;
  }
}
