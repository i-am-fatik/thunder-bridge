import { sha256 } from "@noble/hashes/sha2.js";
import { decodeInvoice, preimageMatchesHash } from "../../core/bolt11.js";
import { bytesToHex, hexToBytes, isHex } from "../../core/bytes.js";
import {
  askVerify,
  mintChecked,
  namesInvoice,
  type PayRequest,
  payRequestOf,
  type VerifyAnswer,
  walletKeyOf,
} from "../../core/lnurl.js";
import type { WalletFetch } from "../../core/outbound.js";
import { pinnedToTheAddressWeVerified } from "../../core/pinned.js";
import { PlainFetchNeededError, SellerWalletError } from "../../core/refusal.js";
import { sha256Hex } from "../../core/sha256.js";
import { sameOrigin } from "../../core/url.js";
import { type Amount, type AmountRange, amountNow } from "./amount.js";
import type { ShownInvoice } from "./page.js";
import {
  isSignedBy,
  isSignedRequest,
  type NostrReceipts,
  nostrReceiptRequestFor,
  printedCodeIdOf,
  type Receipt,
  readReceipt,
  receiptsAt,
  refuseUnlessReadable,
} from "./receipt.js";

const HOUR_MS = 3_600_000;
const ASKED_UNTIL_MS = HOUR_MS;
const UNRESOLVED_AFTER_MS = 24 * HOUR_MS;
const CHECK_PACE_MS = 3000;
const ANSWER_WITHIN_MS = 8000;
const MINT_WITHIN_MS = 15_000;
const LOCK_MS = 30_000;
const OTHER_MINT_LOOKS = 20;
const OTHER_MINT_LOOK_EVERY_MS = 500;
const WALLET_REMEMBERED_MS = 300_000;
const MAX_PER_RUN = 12;
const RECEIPTS_FIRST_READ_SECS = 24 * 3600;
const RECEIPT_LATE_BY_SECS = 3600;
const MAX_OPEN_PRINTED = 100;
const PRINTED_CHECKED_FOR_MS = 7 * 24 * HOUR_MS;
const LONGEST_FIELD = 4096;

/** One order as the shop's own storage holds it */
export interface ShopOrder {
  /** Made by `createOrder`, impossible to guess, and the same on every delivery attempt */
  id: string;

  /** What you call this order yourself */
  reference: string;

  amountMsat: number;

  /** The payment hash of the invoice that paid it, null while it is unpaid */
  paidWithHash: string | null;
}

/**
 * Where an invoice stands: `open` is still asked about, `settled` was paid, `written-off` was
 * clearly unpaid an hour or more after it ran out, `unresolved` had no clear answer a day after it
 * ran out and was reported to you
 */
export type InvoiceState = "open" | "settled" | "written-off" | "unresolved";

/**
 * One invoice somebody was shown, for an order or for a printed code. Its
 * `verifyUrl` is empty when only the wallet's receipt told of it
 */
export interface StoredInvoice extends ShownInvoice {
  paymentHash: string;
  amountMsat: number;

  /** Unix seconds */
  expiresAtSecs: number;

  /** The order it was minted for, null when a payer's phone asked for it */
  orderId: string | null;

  /** The id of the printed code it was asked for under, null when it belongs to an order */
  printedCodeId: string | null;

  nostrReceiptRequest: string | null;
  state: InvoiceState;
}

/**
 * The storage a shop brings. Every method that answers true or false is one
 * conditional write, and it has to be: two requests arriving together are told
 * apart by which of them was answered true. A time is unix time in the unit its name ends with
 */
export interface ShopStore {
  addOrder(order: ShopOrder): Promise<void>;
  order(id: string): Promise<ShopOrder | null>;

  /** True only for an unpaid order whose last lock is over by `nowMs` */
  lockOrder(orderId: string, nowMs: number, untilMs: number): Promise<boolean>;
  unlockOrder(orderId: string): Promise<void>;

  /** Only an unpaid order changes, and the same write records that it has to be delivered */
  markPaid(orderId: string, paymentHash: string, nowMs: number): Promise<boolean>;

  /** Paid orders not delivered yet, the ones tried longest ago first */
  ordersToDeliver(atMost: number): Promise<ShopOrder[]>;

  /** Record a try at `nowMs`. `ordersToDeliver` leaves the order out once `delivered` is true */
  recordDelivery(orderId: string, nowMs: number, delivered: boolean): Promise<void>;

  /**
   * An invoice counts as checked when it is added, so new ones never go before older
   * ones. False when the payment hash is held already, or when `maxOpenPrinted` is
   * given and that many open invoices without an order are
   */
  addInvoice(invoice: StoredInvoice, nowMs: number, maxOpenPrinted?: number): Promise<boolean>;
  invoice(paymentHash: string): Promise<StoredInvoice | null>;

  /** The invoices held under any of these payment hashes, up to several hundred at once */
  invoicesAmong(paymentHashes: string[]): Promise<StoredInvoice[]>;

  /** The newest first */
  invoicesOf(orderId: string): Promise<StoredInvoice[]>;

  /** Open invoices, the ones checked longest ago first */
  invoicesToCheck(atMost: number): Promise<StoredInvoice[]>;

  /** True, recording `nowMs`, only when it was last checked at `ifLastCheckedByMs` or before */
  claimCheck(paymentHash: string, nowMs: number, ifLastCheckedByMs: number): Promise<boolean>;

  /** A settled invoice stays settled */
  closeInvoice(
    paymentHash: string,
    state: Exclude<InvoiceState, "open">,
    nowMs: number,
  ): Promise<void>;

  /** Where reading this relay goes on, null when it was never read */
  relayCursor(relay: string): Promise<RelayCursor | null>;
  recordRelayCursor(relay: string, cursor: RelayCursor): Promise<void>;
}

/** How far a relay's receipts are read, newest first, all in unix seconds */
export interface RelayCursor {
  /** Where the read under way stops */
  sinceSecs: number;

  /** Where it goes on, null when it reached the end */
  untilSecs: number | null;

  /** Where the read after it stops */
  nextSinceSecs: number;
}

/**
 * What a shop is told about and has to look at itself. `paid-twice` is a second payment of an
 * order, through another invoice. `unresolved` is an invoice with no clear answer a day after it
 * ran out, or a paid one whose order your storage no longer holds
 */
export type ShopProblem =
  | { kind: "paid-twice"; order: ShopOrder; paymentHash: string }
  | { kind: "unresolved"; invoice: StoredInvoice };

/** What a shop needs, none of which can move money */
export interface ShopConfig {
  /** The Lightning address every payment goes to */
  lightningAddress: string;

  store: ShopStore;

  /**
   * Hand over what was bought. It is called at least once, so recognise a repeat
   * by `order.id`, and throw when it did not work to be called again
   */
  deliver: (order: ShopOrder) => Promise<void>;

  /** A payment that needs a person. Called at least once each */
  reportProblem: (problem: ShopProblem) => Promise<void>;

  /** What a printed code may be paid with, null for an `id` you never printed */
  rangeForPrintedCode?: (id: string) => AmountRange | null | Promise<AmountRange | null>;

  /**
   * Ask the wallet to publish a Nostr receipt for every payment and read them on the
   * schedule. A wallet that publishes none is only asked directly. Anyone can read the
   * amounts too, so leave it out to have none
   */
  nostrReceipts?: NostrReceipts;

  /**
   * How many invoices one `reconcile` asks the wallet about, and how many deliveries it
   * tries again, 12 of each by default. One question is a request and two lookups, and a free
   * Workers plan allows 50 of them in a run
   */
  maxPerRun?: number;

  /** How many unpaid invoices of printed codes are kept at a time, 100 by default */
  maxOpenPrinted?: number;

  /** `plainFetch` on a runtime that cannot pin a connection, for every question to the wallet */
  walletFetch?: WalletFetch;
}

/**
 * What to show a payer who opened an order's page. `try-again` means there is no invoice to
 * show yet, so call `requestInvoice` again in a few seconds. A wallet that can never be used gives
 * it too, and the reason is only in the log. `no-such-order` means no order has this id
 */
export type InvoiceAnswer =
  | { state: "payable"; invoice: ShownInvoice }
  | { state: "paid" }
  | { state: "try-again" }
  | { state: "no-such-order" };

/**
 * What came of a phone's proof. `try-again` means the wallet gave no clear answer, so send the
 * proof again
 */
export type ShopAnswer = "recorded" | "refused" | "try-again";

type Said = "paid" | "unpaid" | "unclear";

/**
 * A shop that takes Lightning with nothing running: a few functions, a small database and a
 * schedule. It mints at the recipient's own wallet, marks an order paid on a
 * preimage alone, and finds the payments of closed pages in `reconcile`, which you call
 * once a minute
 */
export class Shop {
  private readonly walletFetch: WalletFetch;
  private wallet: { pay: PayRequest; until: number } | null = null;

  constructor(private readonly config: ShopConfig) {
    this.walletFetch = config.walletFetch ?? pinnedToTheAddressWeVerified;
    if (config.nostrReceipts !== undefined) {
      refuseUnlessReadable(config.nostrReceipts);
    }
  }

  /** Create an order at a price you set, and get the id its page goes by */
  async createOrder(amount: Amount, reference: string): Promise<string> {
    const id = crypto.randomUUID();
    const amountMsat = await amountNow(amount);
    await this.config.store.addOrder({ id, reference, amountMsat, paidWithHash: null });

    return id;
  }

  /**
   * The invoice to show for an order. An invoice that can still be paid is shown
   * again, and another is minted only once the wallet said every earlier one is unpaid
   */
  async requestInvoice(orderId: string): Promise<InvoiceAnswer> {
    const { store } = this.config;
    for (let look = 0; look < OTHER_MINT_LOOKS; look += 1) {
      const order = await store.order(orderId);
      if (order === null) {
        return { state: "no-such-order" };
      }
      if (order.paidWithHash !== null) {
        return { state: "paid" };
      }
      const shown = stillPayable(await store.invoicesOf(orderId));
      if (shown !== null) {
        return shown;
      }
      if (await store.lockOrder(orderId, Date.now(), Date.now() + LOCK_MS)) {
        try {
          return await this.requestUnderLock(order);
        } finally {
          await store.unlockOrder(orderId);
        }
      }
      await new Promise((looked) => setTimeout(looked, OTHER_MINT_LOOK_EVERY_MS));
    }

    return { state: "try-again" };
  }

  /**
   * Ask the wallet whether an order is paid when its page could not, and confirm it if so. However
   * often it is called, one order costs the wallet one question every three seconds.
   * Null when the wallet gave no clear answer or was asked less than three seconds ago, so
   * nobody knows yet. False for an order that does not exist
   */
  async askWhetherPaid(orderId: string): Promise<boolean | null> {
    const order = await this.config.store.order(orderId);
    if (order === null || order.paidWithHash !== null) {
      return order !== null;
    }
    const [newest] = await this.config.store.invoicesOf(orderId);
    const said = newest === undefined ? "unpaid" : await this.askAtPace(newest);

    return said === "unclear" ? null : said === "paid";
  }

  /**
   * Confirm an order from the preimage its page got. True when it belongs to an invoice of this
   * order, also when it is sent again. Only a preimage ever confirms an order
   */
  async confirmPayment(orderId: string, preimage: unknown): Promise<boolean> {
    const paymentHash = hashOf(preimage);
    const invoice = paymentHash === null ? null : await this.config.store.invoice(paymentHash);
    if (invoice === null || invoice.orderId !== orderId) {
      return false;
    }
    await this.settle(invoice);

    return true;
  }

  /** Keep an invoice a phone is about to pay, so a page that never comes back is still found */
  async expectPrintedPayment(said: unknown): Promise<void> {
    const invoice = await this.phoneInvoice(said);
    if (invoice !== null && invoice !== "try-again") {
      await this.addPrinted(invoice);
    }
  }

  /**
   * Record a sale a phone proved. It is a report and delivers nothing, because the
   * phone asked for the invoice: your wallet has the last word on it
   */
  async recordPrintedPayment(said: unknown): Promise<ShopAnswer> {
    const invoice = await this.phoneInvoice(said);
    if (invoice === "try-again") {
      return "try-again";
    }
    if (invoice === null || hashOf(textIn(said, "preimage")) !== invoice.paymentHash) {
      return "refused";
    }
    const held = await this.config.store.invoice(invoice.paymentHash);
    if (held !== null && held.orderId !== null) {
      return "refused";
    }
    if (held?.state === "settled") {
      return "recorded";
    }

    const answer = await this.answerAbout(invoice);
    if (answer === null || answer.settled === null) {
      await this.addPrinted(invoice);
      return "try-again";
    }
    if (!namesInvoice(answer, invoice.bolt11)) {
      return "refused";
    }
    await this.config.store.addInvoice(invoice, Date.now());
    await this.settle(invoice);

    return "recorded";
  }

  /**
   * One scheduled run: deliver the paid orders not delivered yet, read the wallet's receipts,
   * and ask the wallet about what is still unpaid after them
   */
  async reconcile(): Promise<void> {
    await Promise.all([
      worked("delivering paid orders", () => this.deliverPaid()),
      worked("reading receipts", () => this.readReceipts()).then(() => this.askAboutOpen()),
    ]);
  }

  private async requestUnderLock(order: ShopOrder): Promise<InvoiceAnswer> {
    const { store, lightningAddress, nostrReceipts } = this.config;
    const earlier = await store.invoicesOf(order.id);
    const shown = stillPayable(earlier);
    if (shown !== null) {
      return shown;
    }

    const answers = await Promise.all(
      earlier
        .filter((invoice) => invoice.state !== "written-off")
        .map((invoice) => (invoice.state === "settled" ? "paid" : this.askAtPace(invoice))),
    );
    if (answers.includes("paid")) {
      return { state: "paid" };
    }
    if (answers.includes("unclear")) {
      return { state: "try-again" };
    }

    try {
      const minted = await mintChecked(
        this.walletFetch,
        lightningAddress,
        order.amountMsat,
        nostrReceipts === undefined
          ? null
          : nostrReceiptRequestFor(nostrReceipts, order.amountMsat, randomId()),
        AbortSignal.timeout(MINT_WITHIN_MS),
      );
      const { bolt11, verifyUrl, paymentHash, expiresAtSecs, nostrReceiptRequest } = minted;
      const kept = await store.addInvoice(
        {
          bolt11,
          verifyUrl,
          paymentHash,
          expiresAtSecs,
          nostrReceiptRequest,
          amountMsat: order.amountMsat,
          orderId: order.id,
          printedCodeId: null,
          state: "open",
        },
        Date.now(),
      );

      return kept ? { state: "payable", invoice: { bolt11, verifyUrl } } : { state: "try-again" };
    } catch (refused: unknown) {
      if (!(refused instanceof SellerWalletError)) {
        throw refused;
      }
      console.warn(`no invoice for order ${order.id}, ${refused.reason}: ${refused.message}`);

      return { state: "try-again" };
    }
  }

  private async readReceipts(): Promise<void> {
    const { nostrReceipts, store } = this.config;
    const pay = nostrReceipts === undefined ? null : await this.payRequest();
    const walletKey = pay === null ? null : walletKeyOf(pay);
    if (nostrReceipts === undefined || walletKey === null) {
      return;
    }

    const nowSecs = Math.floor(Date.now() / 1000);
    const answers = await Promise.all(
      nostrReceipts.relays.map(async (relay) => {
        const cursor = readOnFrom(await store.relayCursor(relay), nowSecs);

        return {
          relay,
          cursor,
          ...(await receiptsAt(relay, nostrReceipts.shopId, walletKey, cursor)),
        };
      }),
    );
    const decode = remembering(decodeInvoice);
    const reads = answers.map(({ events, ...read }) => ({
      ...read,
      receipts: events
        .map((event) => readReceipt(event, decode))
        .filter((receipt) => receipt !== null),
    }));
    const hashes = new Set(reads.flatMap((read) => read.receipts.map((one) => one.paymentHash)));
    const held = new Map(
      (await store.invoicesAmong([...hashes])).map((invoice) => [invoice.paymentHash, invoice]),
    );
    const settled = new Set([...held.values()].filter(isSettled).map((one) => one.paymentHash));

    for (const { relay, cursor, answered, readToSecs, receipts: read } of reads) {
      let believed = true;
      let handled = true;
      for (const receipt of read) {
        if (!believed || settled.has(receipt.paymentHash)) {
          continue;
        }
        const invoice = held.get(receipt.paymentHash) ?? null;
        const recorded = await worked("recording a receipt", async () => {
          const outcome = await this.recordReceipt(
            receipt,
            invoice,
            nostrReceipts.shopId,
            walletKey,
          );
          believed = outcome !== "forged";
          if (outcome === "recorded") {
            settled.add(receipt.paymentHash);
          }
        });
        handled = handled && recorded;
      }
      if (answered && believed) {
        await store.recordRelayCursor(relay, {
          sinceSecs: cursor.sinceSecs,
          untilSecs: readToSecs,
          nextSinceSecs: handled ? cursor.nextSinceSecs : cursor.sinceSecs,
        });
      }
    }
  }

  private async recordReceipt(
    receipt: Receipt,
    held: StoredInvoice | null,
    shopId: string,
    walletKey: string,
  ): Promise<"recorded" | "ignored" | "forged"> {
    const { bolt11, paymentHash, amountMsat, expiresAtSecs, request, preimage } = receipt;
    if (held !== null && held.orderId !== null) {
      if (hashOf(preimage) !== paymentHash) {
        return "ignored";
      }
      await this.settle(held);
      return "recorded";
    }

    const printedCodeId = printedCodeIdOf(request, shopId, amountMsat);
    if (
      printedCodeId === null ||
      !receipt.commitsToRequest ||
      !(await this.takes(printedCodeId, amountMsat))
    ) {
      return "ignored";
    }
    if (!isSignedBy(walletKey, receipt)) {
      return "forged";
    }
    if (!isSignedRequest(request)) {
      return "ignored";
    }
    await this.config.store.addInvoice(
      {
        bolt11,
        verifyUrl: "",
        paymentHash,
        amountMsat,
        expiresAtSecs,
        orderId: null,
        printedCodeId,
        nostrReceiptRequest: request,
        state: "settled",
      },
      Date.now(),
    );
    await this.config.store.closeInvoice(paymentHash, "settled", Date.now());

    return "recorded";
  }

  private async askAboutOpen(): Promise<void> {
    const open = await this.config.store.invoicesToCheck(this.config.maxPerRun ?? MAX_PER_RUN);
    await Promise.all(
      open.map((invoice) =>
        worked(`asking about ${invoice.paymentHash}`, () => this.askOnSchedule(invoice)),
      ),
    );
  }

  private async askOnSchedule(invoice: StoredInvoice): Promise<void> {
    const said = await this.askAtPace(invoice);
    const overFor = Date.now() - invoice.expiresAtSecs * 1000;
    if (said === "unpaid" && overFor >= ASKED_UNTIL_MS) {
      await this.config.store.closeInvoice(invoice.paymentHash, "written-off", Date.now());
    }
    if (said === "unclear" && overFor >= UNRESOLVED_AFTER_MS) {
      if (await this.reported({ kind: "unresolved", invoice })) {
        await this.config.store.closeInvoice(invoice.paymentHash, "unresolved", Date.now());
      }
    }
  }

  private async askAtPace(invoice: StoredInvoice): Promise<Said> {
    const now = Date.now();
    if (!(await this.config.store.claimCheck(invoice.paymentHash, now, now - CHECK_PACE_MS))) {
      return "unclear";
    }
    const answer = await this.answerAbout(invoice);
    const mayStayUnnamed = invoice.orderId !== null && answer?.invoice === null;
    if (answer === null || !(mayStayUnnamed || namesInvoice(answer, invoice.bolt11))) {
      return "unclear";
    }
    if (
      answer.settled === true &&
      answer.preimage !== null &&
      preimageMatchesHash(answer.preimage, invoice.paymentHash)
    ) {
      await this.settle(invoice);
      return "paid";
    }

    return answer.settled === false ? "unpaid" : "unclear";
  }

  private async answerAbout(invoice: StoredInvoice): Promise<VerifyAnswer | null> {
    try {
      return await askVerify(
        this.walletFetch,
        invoice.verifyUrl,
        AbortSignal.timeout(ANSWER_WITHIN_MS),
      );
    } catch (unreachable: unknown) {
      if (unreachable instanceof PlainFetchNeededError) {
        throw unreachable;
      }
      return null;
    }
  }

  private async settle(invoice: StoredInvoice): Promise<void> {
    const { store } = this.config;
    const { orderId, paymentHash } = invoice;
    if (orderId === null) {
      await store.closeInvoice(paymentHash, "settled", Date.now());
      return;
    }

    const first = await store.markPaid(orderId, paymentHash, Date.now());
    const order = await store.order(orderId);
    if (order === null) {
      if (await this.reported({ kind: "unresolved", invoice })) {
        await store.closeInvoice(paymentHash, "settled", Date.now());
      }
      return;
    }
    const again = order.paidWithHash !== paymentHash && invoice.state !== "settled";
    if (!again || (await this.reported({ kind: "paid-twice", order, paymentHash }))) {
      await store.closeInvoice(paymentHash, "settled", Date.now());
    }
    if (first) {
      await this.deliver(order);
    }
  }

  private async deliverPaid(): Promise<void> {
    const orders = await this.config.store.ordersToDeliver(this.config.maxPerRun ?? MAX_PER_RUN);
    await Promise.all(orders.map((order) => this.deliver(order)));
  }

  private async deliver(order: ShopOrder): Promise<void> {
    const delivered = await worked(`delivering order ${order.id}`, () =>
      this.config.deliver(order),
    );
    await worked(`recording the delivery of order ${order.id}`, () =>
      this.config.store.recordDelivery(order.id, Date.now(), delivered),
    );
  }

  private reported(problem: ShopProblem): Promise<boolean> {
    return worked(`reporting ${problem.kind}`, () => this.config.reportProblem(problem));
  }

  private async addPrinted(invoice: StoredInvoice): Promise<void> {
    const now = Date.now();
    const checkedUntilSecs = Math.floor((now + PRINTED_CHECKED_FOR_MS) / 1000);
    const expiresAtSecs = Math.min(invoice.expiresAtSecs, checkedUntilSecs);
    const atMost = this.config.maxOpenPrinted ?? MAX_OPEN_PRINTED;
    await this.config.store.addInvoice({ ...invoice, expiresAtSecs }, now, atMost);
  }

  private async phoneInvoice(said: unknown): Promise<StoredInvoice | null | "try-again"> {
    const printedCodeId = textIn(said, "printedCodeId");
    const bolt11 = textIn(said, "bolt11");
    const verifyUrl = textIn(said, "verifyUrl");
    if (printedCodeId === null || bolt11 === null || verifyUrl === null) {
      return null;
    }
    const { paymentHash, amountMsat, expiresAtSecs, descriptionHash } = decodeInvoice(bolt11);
    if (paymentHash === null || amountMsat === null || expiresAtSecs === null) {
      return null;
    }
    if (!(await this.takes(printedCodeId, amountMsat))) {
      return null;
    }

    const pay = await this.payRequest();
    if (pay === null) {
      return "try-again";
    }
    const nostrReceiptRequest = textIn(said, "nostrReceiptRequest");
    if (
      !sameOrigin(verifyUrl, pay.callback) ||
      descriptionHash !== sha256Hex(nostrReceiptRequest ?? pay.metadata)
    ) {
      return null;
    }
    if (
      nostrReceiptRequest !== null &&
      !this.askedFor(nostrReceiptRequest, printedCodeId, amountMsat)
    ) {
      return null;
    }

    return {
      bolt11,
      verifyUrl,
      paymentHash,
      amountMsat,
      expiresAtSecs,
      orderId: null,
      printedCodeId,
      nostrReceiptRequest,
      state: "open",
    };
  }

  private askedFor(
    nostrReceiptRequest: string,
    printedCodeId: string,
    amountMsat: number,
  ): boolean {
    const { nostrReceipts } = this.config;

    return (
      nostrReceipts !== undefined &&
      printedCodeIdOf(nostrReceiptRequest, nostrReceipts.shopId, amountMsat) === printedCodeId &&
      isSignedRequest(nostrReceiptRequest)
    );
  }

  private async takes(printedCodeId: string, amountMsat: number): Promise<boolean> {
    const allowed = (await this.config.rangeForPrintedCode?.(printedCodeId)) ?? null;

    return (
      allowed !== null &&
      amountMsat >= (await amountNow(allowed.least)) &&
      amountMsat <= (await amountNow(allowed.most))
    );
  }

  private async payRequest(): Promise<PayRequest | null> {
    if (this.wallet !== null && this.wallet.until > Date.now()) {
      return this.wallet.pay;
    }
    try {
      const { lightningAddress } = this.config;
      const pay = await payRequestOf(
        this.walletFetch,
        lightningAddress,
        AbortSignal.timeout(ANSWER_WITHIN_MS),
      );
      if (pay.tag !== "payRequest" || !isText(pay.callback) || !isText(pay.metadata)) {
        return null;
      }
      this.wallet = { pay, until: Date.now() + WALLET_REMEMBERED_MS };

      return pay;
    } catch (unreachable: unknown) {
      if (!(unreachable instanceof SellerWalletError)) {
        throw unreachable;
      }
      return null;
    }
  }
}

/** An id to print in place of a label, which says nothing to anybody but you */
export function randomId(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(12)));
}

function readOnFrom(cursor: RelayCursor | null, nowSecs: number): RelayCursor {
  return cursor !== null && cursor.untilSecs !== null
    ? cursor
    : {
        sinceSecs: cursor?.nextSinceSecs ?? nowSecs - RECEIPTS_FIRST_READ_SECS,
        untilSecs: null,
        nextSinceSecs: nowSecs - RECEIPT_LATE_BY_SECS,
      };
}

function remembering<T>(work: (text: string) => T): (text: string) => T {
  const done = new Map<string, T>();

  return (text) => {
    const known = done.get(text) ?? work(text);
    done.set(text, known);

    return known;
  };
}

function isSettled({ state }: StoredInvoice): boolean {
  return state === "settled";
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value !== "";
}

function stillPayable(invoices: StoredInvoice[]): InvoiceAnswer | null {
  const payable = invoices.find(
    (invoice) => invoice.state === "open" && invoice.expiresAtSecs * 1000 > Date.now(),
  );

  return payable === undefined
    ? null
    : { state: "payable", invoice: { bolt11: payable.bolt11, verifyUrl: payable.verifyUrl } };
}

function hashOf(preimage: unknown): string | null {
  return typeof preimage === "string" && preimage.length === 64 && isHex(preimage)
    ? bytesToHex(sha256(hexToBytes(preimage)))
    : null;
}

function textIn(said: unknown, field: string): string | null {
  const value = (Object(said) as Record<string, unknown>)[field];

  return typeof value === "string" && value !== "" && value.length <= LONGEST_FIELD ? value : null;
}

async function worked(what: string, attempt: () => Promise<void>): Promise<boolean> {
  try {
    await attempt();
    return true;
  } catch (failed: unknown) {
    console.warn(`${what} failed: ${String(failed)}`);
    return false;
  }
}
