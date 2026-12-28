/**
 * Why an amount was refused. A code rather than a message, because a caller can
 * only recover from a failure it can name and a message is free to be reworded
 */
export type AmountFault =
  /** Not a whole number, below 1, or too large to hold */
  | "not-whole-satoshi"
  /** Not a whole number, below 1, or too large to hold */
  | "not-whole-millisatoshi"
  /** Not a decimal number, or a price that is zero or too large to hold */
  | "not-a-decimal"
  /** More decimals than the currency has */
  | "too-precise"
  /** A currency `decimalsOf` does not know */
  | "unknown-currency";

/**
 * Thrown when an amount cannot be held exactly. `sats`, `msat` and a `fiat` price given as a
 * string throw it instead of rounding what you gave. A `fiat` price given as a number is
 * rounded to the currency's minor unit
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
