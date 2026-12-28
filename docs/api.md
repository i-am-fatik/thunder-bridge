# The whole surface

Generated from the TSDoc on each export by [`tools/api-reference.ts`](../tools/api-reference.ts).
Nothing here is written by hand, so nothing here can be out of date. Run
`node tools/api-reference.ts` after changing an export, and CI refuses a diff.

## `thunder-bridge`

| Export | Kind | What it is |
|---|---|---|
| [`agreesWithItself`](#thunder-bridge-function-agreeswithitself) | function | Whether a report agrees with itself: it says paid, and it carries a preimage that hashes to the payment hash it itself names |
| [`Amount`](#thunder-bridge-type-amount) | type | What a payment is worth |
| [`AmountError`](#thunder-bridge-class-amounterror) | class | Thrown when a price cannot be held exactly |
| [`AmountFault`](#thunder-bridge-type-amountfault) | type | Why an amount was refused |
| [`answerVerifyChallenge`](#thunder-bridge-function-answerverifychallenge) | function | Answer the challenge the gateway sends a verify URL before it will poll it, which is how a caller shows the endpoint agreed to the traffic rather than merely being named |
| [`AttendOptions`](#thunder-bridge-interface-attendoptions) | interface | How this caller holds a socket open and what it answers on it |
| [`BankRailConfig`](#thunder-bridge-interface-bankrailconfig) | interface | A bank rail: the account the money lands in, and where its arrival is read back from |
| [`BankVerifyConfig`](#thunder-bridge-interface-bankverifyconfig) | interface | The endpoint the gateway polls for a bank transfer, answering off your own statement |
| [`Charge`](#thunder-bridge-interface-charge) | interface | Who is paid and how much |
| [`CreateOptions`](#thunder-bridge-interface-createoptions) | interface | What a mint carries beyond the charge: a retry key, and which trigger it joins |
| [`decodeInvoice`](#thunder-bridge-function-decodeinvoice) | function | Read a BOLT11 invoice without trusting anyone for its contents, an undecodable string or a BOLT12 offer yields an invoice with every field null |
| [`fiat`](#thunder-bridge-function-fiat) | function | A price named in fiat, converted when the invoice is minted rather than now |
| [`FiatOptions`](#thunder-bridge-interface-fiatoptions) | interface | How a fiat price is turned into millisatoshi at the moment of minting |
| [`FollowOptions`](#thunder-bridge-interface-followoptions) | interface | What to do with a trigger's settlements, and how hard to try to keep hearing them |
| [`GatewayCheatCode`](#thunder-bridge-type-gatewaycheatcode) | type | The way a gateway was caught out, every code is a check that held against the recipient's own server and failed against what the gateway returned |
| [`GatewayCheatError`](#thunder-bridge-class-gatewaycheaterror) | class | Thrown when the gateway demonstrably misbehaved, the invoice it returned is not the one the address you asked for issued, or a settlement it reported carries a preimage that does not hash to the payment hash |
| [`Gateways`](#thunder-bridge-class-gateways) | class | The same payment watched at several gateways at once, which is what makes any one of them replaceable |
| [`GatewaysOptions`](#thunder-bridge-interface-gatewaysoptions) | interface | The client's own options, plus what to do about a gateway that will not take the watch |
| [`Handler`](#thunder-bridge-type-handler) | type | A Fetch handler, which is what every runtime this targets mounts |
| [`Handover`](#thunder-bridge-interface-handover) | interface | An invoice you obtained yourself, handed over to be watched |
| [`Held`](#thunder-bridge-interface-held) | interface | A payment as the caller already knows it: what the gateway calls it and the hash it settles against |
| [`IdempotencyConflict`](#thunder-bridge-type-idempotencyconflict) | type | Why an `Idempotency-Key` was refused, `request-in-flight` is the benign one and `key-reused` means the same key was sent for a different request |
| [`IdempotencyConflictError`](#thunder-bridge-class-idempotencyconflicterror) | class | Thrown when an `Idempotency-Key` is held by another request |
| [`Invoice`](#thunder-bridge-interface-invoice) | interface | What a BOLT11 invoice says about itself, every field null when it does not carry one |
| [`invoiceFrom`](#thunder-bridge-function-invoicefrom) | function | A provable invoice from the first address on the list that will issue one, which is what a client mints for itself rather than asking a gateway to |
| [`Leg`](#thunder-bridge-interface-leg) | interface | One way to pay one order, already registered with the gateway |
| [`LightningRailConfig`](#thunder-bridge-type-lightningrailconfig) | type | A Lightning rail, bound once and then given one order at a time |
| [`LightningRailSettings`](#thunder-bridge-interface-lightningrailsettings) | interface | Who a Lightning rail pays and what one order costs there, whichever path verifies it |
| [`LightningVerifyConfig`](#thunder-bridge-interface-lightningverifyconfig) | interface | The verify endpoint that asks the wallet for the gateway, and how often it may be asked |
| [`Minted`](#thunder-bridge-interface-minted) | interface | What a mint through your endpoint produced, which is what the sealed payload is built from |
| [`MintedPayment`](#thunder-bridge-interface-mintedpayment) | interface | A payment the gateway minted |
| [`msat`](#thunder-bridge-function-msat) | function | An exact number of millisatoshi, for a price already in the smallest unit |
| [`Msat`](#thunder-bridge-type-msat) | type | A whole number of millisatoshi that came from `sats`, `msat` or `fiat`, and could not have come from anywhere else |
| [`NoWalletAvailableError`](#thunder-bridge-class-nowalletavailableerror) | class | Thrown when no wallet on your list could issue a provable invoice, `wallets` says why each refused |
| [`NwcConnection`](#thunder-bridge-interface-nwcconnection) | interface | A wallet reachable over NIP-47, as its `nostr+walletconnect://` URI describes it |
| [`NwcRailConfig`](#thunder-bridge-interface-nwcrailconfig) | interface | A Lightning rail minting on a wallet of your own over NIP-47, bound once per shop |
| [`NwcVerifyConfig`](#thunder-bridge-interface-nwcverifyconfig) | interface | The endpoint the gateway polls for an NWC payment, answering off your own wallet |
| [`Order`](#thunder-bridge-interface-order) | interface | What a shop knows about a sale before any rail exists |
| [`Payment`](#thunder-bridge-type-payment) | type | A payment as the gateway reports it, of either sort |
| [`PaymentRequest`](#thunder-bridge-interface-paymentrequest) | interface | One payment asked for: the invoice to show, the QR to draw it with, and one way to find out it was paid |
| [`PaymentRequestInit`](#thunder-bridge-interface-paymentrequestinit) | interface | What to ask for: who is paid, how much, and how the QR should look |
| [`PaymentRequestOptions`](#thunder-bridge-interface-paymentrequestoptions) | interface | What `requestPayment` takes beyond the charge itself |
| [`PaymentStatus`](#thunder-bridge-type-paymentstatus) | type | Where a payment stands, `paid` is the only status that carries a preimage |
| [`plainFetch`](#thunder-bridge-const-plainfetch) | const | Plain fetching, for a runtime that cannot pin a connection to the address the guard checked, such as Cloudflare Workers |
| [`PlainFetchNeededError`](#thunder-bridge-class-plainfetchneedederror) | class | Thrown where a runtime has no way to pin a connection and nobody chose `plainFetch` |
| [`preimageMatchesHash`](#thunder-bridge-function-preimagematcheshash) | function | True when `preimage` is the secret behind `paymentHash` |
| [`Priced`](#thunder-bridge-interface-priced) | interface | A charge with its price settled, which is what a proof compares the gateway's answer against |
| [`ProblemError`](#thunder-bridge-class-problemerror) | class | An RFC 9457 problem document the gateway answered with |
| [`Provable`](#thunder-bridge-interface-provable) | interface | The least a report has to carry for its own proof to be checkable |
| [`proveOrigin`](#thunder-bridge-function-proveorigin) | function | Prove the invoice really is the one the recipient issued for what you asked, before the payer ever sees it, both fetches go straight to the recipient's own server and none of them goes back to the gateway |
| [`proveSettlement`](#thunder-bridge-function-provesettlement) | function | Prove the money arrived by asking the recipient's own server, not the gateway, returns the preimage when the recipient says it settled and null when it says it has not, and runs the full origin proof first because a verify url the gateway made up would otherwise answer for itself |
| [`proveWrapped`](#thunder-bridge-function-provewrapped) | function | Prove a wrapping operator's invoice is the recipient's own payment in disguise, so paying it can only settle by the operator paying the recipient |
| [`Quote`](#thunder-bridge-interface-quote) | interface | Which address would serve an amount, and what the ones ahead of it refused |
| [`Rail`](#thunder-bridge-type-rail) | type | A payment method |
| [`RailConfig`](#thunder-bridge-interface-railconfig) | interface | What every rail takes, whatever it moves |
| [`Rails`](#thunder-bridge-class-rails) | class | One call per sale, whatever the rail moves |
| [`Range`](#thunder-bridge-interface-range) | interface | What a payer may choose to send, when the endpoint lets them choose at all |
| [`Relayed`](#thunder-bridge-interface-relayed) | interface | The wallet's own LUD-21 URL and the hash its preimage has to match |
| [`relayedVerifyUrl`](#thunder-bridge-function-relayedverifyurl) | function | The URL to hand the gateway instead of the wallet's own, with the wallet's sealed inside it |
| [`Resolved`](#thunder-bridge-type-resolved) | type | An invoice a lightning address issued, with everything needed to watch and to prove it |
| [`sats`](#thunder-bridge-function-sats) | function | A whole number of satoshi, so `sats(21)` is 21000 millisatoshi |
| [`seal`](#thunder-bridge-function-seal) | function | Encrypt what the watcher needs and the gateway must not have |
| [`SelfConsistent`](#thunder-bridge-type-selfconsistent) | type | A report `agreesWithItself` has already accepted, so the preimage is there and the status is settled |
| [`Send`](#thunder-bridge-type-send) | type | Carries one request to an address ask() already verified, so nothing resolves the name again |
| [`Serve`](#thunder-bridge-class-serve) | class | Everything one gateway lets you mount, in one place so a caller never has to know which handler needs the gateway and which does not |
| [`Settlement`](#thunder-bridge-interface-settlement) | interface | What a delivery carries |
| [`SocketTicket`](#thunder-bridge-interface-socketticket) | interface | A one minute pass onto one trigger's stream |
| [`ThunderBridge`](#thunder-bridge-class-thunderbridge) | class | Talks to a Thunder Bridge gateway and trusts it for nothing it can check itself |
| [`ThunderBridgeOptions`](#thunder-bridge-interface-thunderbridgeoptions) | interface | How this instance talks to one gateway |
| [`TicketOptions`](#thunder-bridge-interface-ticketoptions) | interface | What a socket ticket opens beyond the trigger it names |
| [`TriggerConfig`](#thunder-bridge-type-triggerconfig) | type | The endpoint's settings and who the gateway polls |
| [`TriggerSettings`](#thunder-bridge-interface-triggersettings) | interface | An LNURL-pay endpoint of your own: whose wallets it stands for, and what it charges |
| [`unseal`](#thunder-bridge-function-unseal) | function | Read a sealed blob back, null when it was sealed with another secret, edited on the way, or is not one of ours |
| [`UnverifiedRecipientError`](#thunder-bridge-class-unverifiedrecipienterror) | class | Thrown when the recipient's own server could not be reached to check the invoice against, a CORS-blocked browser or a provider that is down, this is not proof the gateway cheated and it is not proof it did not |
| [`VerifyPath`](#thunder-bridge-type-verifypath) | type | Who the gateway polls |
| [`VerifyThrough`](#thunder-bridge-interface-verifythrough) | interface | Where your own verify endpoint is mounted, and the secret it was given |
| [`WaitOptions`](#thunder-bridge-interface-waitoptions) | interface | How long to wait on a payment, and what the socket URL is allowed to carry |
| [`WalletFailure`](#thunder-bridge-interface-walletfailure) | interface | One wallet on the list that could not be used, and the reason it could not |
| [`WalletReason`](#thunder-bridge-type-walletreason) | type | Why one wallet in the list could not be used |
| [`WatchedPayment`](#thunder-bridge-interface-watchedpayment) | interface | A payment the gateway was handed rather than asked to mint |
| [`WatchTicketConfig`](#thunder-bridge-interface-watchticketconfig) | interface | A trigger's live stream is opened with a ticket rather than with the watch secret, so something has to hold the secret and trade it for tickets |
| [`WebhookCredential`](#thunder-bridge-type-webhookcredential) | type | What checks a delivery: the hex the gateway publishes at `/webhook-key` |
| [`WebhookHandlers`](#thunder-bridge-interface-webhookhandlers) | interface | What to do with what the gateway delivers, and what to believe it with |
| [`WebhookOptions`](#thunder-bridge-type-webhookoptions) | type | How far the gateway's clock may drift from yours before a webhook is refused, and the URL you registered when a proxy in front of you hands requests on under another one |
| [`WrapAllowance`](#thunder-bridge-interface-wrapallowance) | interface | What a wrapping operator may charge over the recipient's own amount |
| [`wrapFeeCeiling`](#thunder-bridge-function-wrapfeeceiling) | function | The most an operator may add over the recipient's own amount, in millisatoshi |
| [`WrapRefusalCode`](#thunder-bridge-type-wraprefusalcode) | type | The way a wrapping operator was caught out |
| [`WrapRefusedError`](#thunder-bridge-class-wraprefusederror) | class | Thrown when a wrapped invoice does not bind to the recipient's |

### <a id="thunder-bridge-function-agreeswithitself"></a>agreesWithItself

```ts
function agreesWithItself<T extends Provable>(report: T): report is SelfConsistent<T>
```

Whether a report agrees with itself: it says paid, and it carries a preimage
that hashes to the payment hash it itself names. Where an invoice comes with it,
the invoice's own hash has to agree too.

A payment, a settlement delivered to a webhook and a frame off a trigger all
answer this, because all three carry those fields.

It asks nobody anything and holds the report against nothing you hold, so a
gateway that invents a preimage and names its hash passes it. Checking against
the hash you hold is what `payment` and `settled` do, and only
[`proveSettlement`](#thunder-bridge-function-provesettlement) asks the recipient

### <a id="thunder-bridge-type-amount"></a>Amount

```ts
type Amount = Msat | (() => Msat | Promise<Msat>);
```

What a payment is worth. A [`Msat`](#thunder-bridge-type-msat) is a price known now, and a function is one
worked out when the invoice is minted, which is what a fiat price has to be.

Build one with [`sats`](#thunder-bridge-function-sats), [`msat`](#thunder-bridge-function-msat) or [`fiat`](#thunder-bridge-function-fiat)

### <a id="thunder-bridge-class-amounterror"></a>AmountError

```ts
class AmountError extends Error
```

Thrown when a price cannot be held exactly. Every constructor of an amount
throws this rather than returning something approximate, because a payment
library that rounds silently moves the wrong money

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-amounterror-is"></a>`static is(failure: unknown): failure is AmountError` | Whether a failure is one of these, without asking whether it is this exact class |
| <a id="thunder-bridge-class-amounterror-code"></a>`readonly code: AmountFault;` |  |

### <a id="thunder-bridge-type-amountfault"></a>AmountFault

```ts
type AmountFault =
  | "not-whole-satoshi"
  | "not-whole-millisatoshi"
  | "not-a-decimal"
  | "too-precise"
  | "unknown-currency";
```

Why an amount was refused. A code rather than a message, because a caller can
only recover from a failure it can name and a message is free to be reworded

### <a id="thunder-bridge-function-answerverifychallenge"></a>answerVerifyChallenge

```ts
async function answerVerifyChallenge(request: Request): Promise<Response | null>
```

Answer the challenge the gateway sends a verify URL before it will poll it,
which is how a caller shows the endpoint agreed to the traffic rather than
merely being named. Returns null for anything that is not a challenge, so a
verify endpoint hands the request on to its own reading of a payment.

The nonce is echoed to whoever asked, which grants them nothing, so there is
no signature to check here and no secret to hold

### <a id="thunder-bridge-interface-attendoptions"></a>AttendOptions

```ts
interface AttendOptions {
  /**
   * What this caller answers when the gateway asks about one of its payments.
   * The preimage when the money is there, null while it is not, and the gateway
   * checks the preimage against the hash either way
   */
  answer: (paymentHash: string) => Promise<string | null> | string | null;

  /** Called when a connection drops or a frame is refused, the socket keeps going */
  onError?: (error: unknown) => void;

  /** Reconnect after a drop, defaults to true */
  reconnect?: boolean;

  /** The first wait after a drop, doubling and jittered, defaults to 3000 */
  reconnectDelayMs?: number;
}
```

How this caller holds a socket open and what it answers on it

### <a id="thunder-bridge-interface-bankrailconfig"></a>BankRailConfig

```ts
interface BankRailConfig extends RailConfig {
  /** Long lived and server side. Every preimage is derived from it, so losing it loses every proof */
  secret: string;

  /** The account the money goes to, as an IBAN */
  iban: string;

  /** Where `serve.bankVerify` is mounted, a public https URL with no query of its own */
  verifyUrl: string;

  /** When this leg stops being payable, in unix seconds */
  expiresAt: (order: Order) => number;

  /** Sealed before the gateway sees it, the way the Lightning rail does */
  sealed?: { secret: string; data: (order: Order) => unknown };

  /** The Czech variable symbol, taken off the reference's digits by default */
  variableSymbol?: (order: Order) => string | undefined;

  /**
   * Register on a gateway you do not own anyway. The sealed verify URL names
   * nothing about the order, but its operator still learns every watch you place
   */
  allowPublicGateway?: boolean;
}
```

A bank rail: the account the money lands in, and where its arrival is read back from

### <a id="thunder-bridge-interface-bankverifyconfig"></a>BankVerifyConfig

```ts
interface BankVerifyConfig {
  /** The same secret `bankTransfer` was given */
  secret: string;

  /** The IBAN this endpoint answers for, refusing a question sealed for another account */
  iban: string;

  /** The account to read */
  statement: Statement;

  /** How far back a credit still counts, seven days by default */
  lookBackSecs?: number;

  /**
   * How often you want the gateway to ask, in seconds. It goes out as
   * `Cache-Control: max-age`, so the pace is yours to set rather than the
   * gateway's, and a bank that updates once a minute should say so instead of
   * being polled every few seconds. By default as often as the statement can have
   * anything new, which for `fioStatement` is thirty seconds divided by its tokens,
   * and thirty for a statement that does not say
   */
  pollEverySecs?: number;
}
```

The endpoint the gateway polls for a bank transfer, answering off your own statement

### <a id="thunder-bridge-interface-charge"></a>Charge

```ts
interface Charge {
  paidTo: string | string[];
  amount: Amount;

  /** Where the gateway posts the settlement, signed with the key it publishes */
  webhookUrl?: string;
}
```

Who is paid and how much. `to` is a priority list when it is an array: the
gateway takes the first address that can issue a provable invoice for the
amount and the rest are the fallback

### <a id="thunder-bridge-interface-createoptions"></a>CreateOptions

```ts
interface CreateOptions {
  /**
   * Makes the POST safe to retry. A repeat of a finished request replays its
   * payment instead of asking a wallet for a second invoice, a repeat that
   * arrives while the first is still resolving throws
   * `IdempotencyConflictError`, and the key is held for 24 hours
   */
  idempotencyKey?: string;

  /**
   * Groups this payment with every other one carrying the same secret, so
   * `follow` can watch the place rather than the payment. Registering
   * sends only its sha256, which is also all the gateway stores, so a stolen
   * ledger cannot subscribe. Following sends the secret itself, because the
   * gateway hashes what it is given to find the stream, so the operator of a
   * gateway you do not own learns it the first time you connect. Keep it apart
   * from any URL a payer sees
   */
  trigger?: string;

  /**
   * How many of the trigger's settlements the gateway keeps replayable past the
   * hour it would otherwise forget them in, up to the ceiling its operator set.
   * Needs `trigger`, defaults to none
   */
  replay?: number;
}
```

What a mint carries beyond the charge: a retry key, and which trigger it joins

### <a id="thunder-bridge-function-decodeinvoice"></a>decodeInvoice

```ts
function decodeInvoice(bolt11: string): Invoice
```

Read a BOLT11 invoice without trusting anyone for its contents, an
undecodable string or a BOLT12 offer yields an invoice with every field null

### <a id="thunder-bridge-function-fiat"></a>fiat

```ts
function fiat(
  major: number | string,
  currency: string,
  options?: FiatOptions,
): () => Promise<Msat>
```

A price named in fiat, converted when the invoice is minted rather than now.

Name it as a string and it is read digit by digit, exactly. Name it as a
number and it is rounded to the currency's ISO 4217 minor unit, because
binary floating point cannot hold 4.99 and a payment library that pretends
otherwise moves the wrong amount.

Every conversion asks the rate afresh, so two calls a second apart can
differ. That is the honest behaviour for a fiat price, and the reason an
amount is a function rather than a number.

The answer is rounded up to a whole satoshi, because a wallet issues an
invoice in satoshi and refuses a fraction of one. Up rather than down, so the
rounding is never the shop's loss. `msatFor` is the raw conversion, for a rail
that has no invoice to round for

### <a id="thunder-bridge-interface-fiatoptions"></a>FiatOptions

```ts
interface FiatOptions {
  /**
   * Where the rate comes from, the median of the four MiCA authorised venues by
   * default. Pass your own to price off one venue, off your own book, or off a
   * number you already hold
   */
  rate?: Ticker;

  /**
   * What you add over the rate, in basis points, none by default. A Lightning
   * invoice lives an hour and a bank transfer takes days, so a shop pricing in
   * fiat carries that volatility whether or not it charges for it
   */
  spreadBps?: number;
}
```

How a fiat price is turned into millisatoshi at the moment of minting

### <a id="thunder-bridge-interface-followoptions"></a>FollowOptions

```ts
interface FollowOptions {
  /** Called for the recent settlements replayed on connect, then for each new one */
  onPayment: (settled: Payment) => void;

  /**
   * How many settlements to ask for on connect, defaults to the gateway's ten.
   * It hands back what it still holds, which is the last hour unless the
   * payments were minted with `replay`
   */
  replay?: number;

  /** Called when a connection drops or a frame is refused, the follow keeps going */
  onError?: (error: unknown) => void;

  /** Reconnect after a drop, defaults to true */
  reconnect?: boolean;

  /**
   * The first wait after a drop, doubling up to 30 seconds and jittered so a
   * fleet does not come back in lockstep, defaults to 3000. A connection that
   * opens puts it back to the first wait
   */
  reconnectDelayMs?: number;

  /**
   * Mint a short-lived ticket and put that in the socket URL instead of the
   * secret, one per connection. Keeps the secret out of access logs, at the cost
   * of a POST before each connect. Implied by `token` and by `secret`. Leave it off for a
   * microcontroller, where one hardcoded URL and a dumb reconnect loop is the
   * whole point
   */
  tickets?: boolean;
}
```

What to do with a trigger's settlements, and how hard to try to keep hearing them

### <a id="thunder-bridge-type-gatewaycheatcode"></a>GatewayCheatCode

```ts
type GatewayCheatCode =
  | "address_not_requested"
  | "hash_mismatch"
  | "amount_mismatch"
  | "description_hash_mismatch"
  | "verify_url_foreign"
  | "invoice_not_issued"
  | "preimage_mismatch"
  | "id_not_mine"
  | "invoice_settled"
  | "invoice_stale"
  | "invoice_reused";
```

The way a gateway was caught out, every code is a check that held against the
recipient's own server and failed against what the gateway returned

### <a id="thunder-bridge-class-gatewaycheaterror"></a>GatewayCheatError

```ts
class GatewayCheatError extends Error
```

Thrown when the gateway demonstrably misbehaved, the invoice it returned is
not the one the address you asked for issued, or a settlement it reported
carries a preimage that does not hash to the payment hash

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-gatewaycheaterror-code"></a>`readonly code: GatewayCheatCode;` |  |
| <a id="thunder-bridge-class-gatewaycheaterror-paymentid"></a>`readonly paymentId: string;` |  |

### <a id="thunder-bridge-class-gateways"></a>Gateways

```ts
class Gateways
```

The same payment watched at several gateways at once, which is what makes any
one of them replaceable. They all answer with the same name for it, because a
payment is named after the caller and not after any gateway, so the first
delivery to arrive is the answer and the rest are the same news twice.

For watching only. Two gateways asked to mint would fetch two different invoices
from the wallet and only one of them could ever be paid

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-gateways-each"></a>`readonly each: readonly ThunderBridge[];` |  |
| <a id="thunder-bridge-class-gateways-namefor"></a>`async nameFor(paymentHash: string): Promise<string \| null>` | What this payment is called, which every gateway here will agree on |
| <a id="thunder-bridge-class-gateways-watch"></a>`async watch(handover: Handover): Promise<Payment>` | Hand the same invoice to every gateway |
| <a id="thunder-bridge-class-gateways-settled"></a>`async settled(held: Held, options?: WaitOptions): Promise<Payment>` | Wait for whichever gateway speaks first |

### <a id="thunder-bridge-interface-gatewaysoptions"></a>GatewaysOptions

```ts
interface GatewaysOptions extends ThunderBridgeOptions {
  /**
   * Called for each gateway that would not take the watch, with the url and what
   * it said. Registering at three and having one refuse still leaves you watched,
   * so this is how you find out you are less covered than you asked to be, rather
   * than finding out when the one that took it goes away
   */
  onRefused?: (baseUrl: string, refusal: unknown) => void;

  /**
   * Called for a gateway caught lying about the payment while you waited on it,
   * with its url and what gave it away. The wait goes on at the others, because
   * one gateway that lies is what watching at several is for, so this is how you
   * learn which one to stop trusting rather than never hearing of it
   */
  onCaught?: (baseUrl: string, cheat: GatewayCheatError) => void;
}
```

The client's own options, plus what to do about a gateway that will not take the watch

### <a id="thunder-bridge-type-handler"></a>Handler

```ts
type Handler = (request: Request) => Promise<Response>;
```

A Fetch handler, which is what every runtime this targets mounts

### <a id="thunder-bridge-interface-handover"></a>Handover

```ts
interface Handover {
  paymentHash: string;
  verifyUrl: string;
  expiresAt: number;

  /** Groups this payment with every other one carrying the same secret */
  trigger?: string;

  /**
   * How many of this trigger's settlements the gateway keeps replayable past the
   * hour it would otherwise forget them in, up to the ceiling its operator set.
   * Needs `trigger`, defaults to none
   */
  replay?: number;

  /** Sealed with `seal` for this payment hash, so the gateway stores what it cannot read or move */
  sealed?: string;

  webhookUrl?: string;
}
```

An invoice you obtained yourself, handed over to be watched. The gateway is
given no address and no amount, so it cannot refuse one recipient rather than
all of them

### <a id="thunder-bridge-interface-held"></a>Held

```ts
interface Held {
  id: string;
  paymentHash: string;
}
```

A payment as the caller already knows it: what the gateway calls it and the
hash it settles against. Every [`Payment`](#thunder-bridge-type-payment) is one, and a caller reading back
after a restart builds one from the two fields it stored

### <a id="thunder-bridge-type-idempotencyconflict"></a>IdempotencyConflict

```ts
type IdempotencyConflict = "request-in-flight" | "key-reused";
```

Why an `Idempotency-Key` was refused, `request-in-flight` is the benign one and
`key-reused` means the same key was sent for a different request

### <a id="thunder-bridge-class-idempotencyconflicterror"></a>IdempotencyConflictError

```ts
class IdempotencyConflictError extends ProblemError
```

Thrown when an `Idempotency-Key` is held by another request. On
`request-in-flight` the first attempt is still resolving, so wait and read the
payment back rather than retrying. `key-reused` is a bug in the caller: the key
is bound to the addresses, amount and webhook that claimed it

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-idempotencyconflicterror-conflict"></a>`readonly conflict: IdempotencyConflict;` |  |

### <a id="thunder-bridge-interface-invoice"></a>Invoice

```ts
interface Invoice {
	paymentHash: string | null;
	descriptionHash: string | null;
	amountMsat: number | null;
	issuedAt: number | null;
	expiresAt: number | null;
}
```

What a BOLT11 invoice says about itself, every field null when it does not carry one

### <a id="thunder-bridge-function-invoicefrom"></a>invoiceFrom

```ts
async function invoiceFrom(
  paidTo: string | string[],
  amount: Amount,
  send: Send = pinnedToTheAddressWeVerified,
): Promise<Resolved>
```

A provable invoice from the first address on the list that will issue one, which
is what a client mints for itself rather than asking a gateway to. Everything the
gateway needs to watch it comes back with everything you need to prove it came
from the address you asked for, so you can hand over the first and keep the second.

Server side: it resolves hostnames and refuses a private one, which no browser can
do. Throws [`NoWalletAvailableError`](#thunder-bridge-class-nowalletavailableerror) when no address on the list would serve

### <a id="thunder-bridge-interface-leg"></a>Leg

```ts
interface Leg {
  /** The watched payment's id, which with `paymentHash` is what `firstSettled`, `payment` and `settled` take */
  id: string;

  paymentHash: string;

  /** Which rail made it, so a shop can label a leg without knowing how it was built */
  rail: string;

  /** What the payer reads, a BOLT11 invoice or a Short Payment Descriptor */
  scan: string;

  /** The same thing as a QR has to encode it, which is not always `scan` itself */
  qr: string;

  expiresAt: number;
}
```

One way to pay one order, already registered with the gateway

### <a id="thunder-bridge-type-lightningrailconfig"></a>LightningRailConfig

```ts
type LightningRailConfig = LightningRailSettings & VerifyPath;
```

A Lightning rail, bound once and then given one order at a time. With
`verifyThrough` the invoice is resolved here and the gateway polls your
`serve.lightningVerify`, learning neither who is paid nor how much. With
`gatewayMints` the gateway is told both, mints, and polls the wallet itself

### <a id="thunder-bridge-interface-lightningrailsettings"></a>LightningRailSettings

```ts
interface LightningRailSettings extends RailConfig {
  /** Priority list, the first address that can prove an invoice wins */
  paidTo: string | string[];

  /**
   * What to charge for one order, the order's own price converted at `rate` by
   * default. Give it a function and the price is whatever you say
   */
  amount?: (order: Order) => Amount;

  /** Where the default conversion gets its rate, the median of four venues by default */
  rate?: Ticker;

  /** Makes the gateway's mint safe to retry, so it applies with `gatewayMints` only */
  idempotencyKey?: (order: Order) => string | undefined;

  /**
   * What the watcher needs and the gateway must not read, sealed under `secret`
   * for the invoice's payment hash before it goes anywhere near the gateway
   */
  sealed?: { secret: string; data: (order: Order) => unknown };

  /** How the rail reaches wallets, pinned to the address it verified unless you say otherwise */
  send?: Send;
}
```

Who a Lightning rail pays and what one order costs there, whichever path verifies it

### <a id="thunder-bridge-interface-lightningverifyconfig"></a>LightningVerifyConfig

```ts
interface LightningVerifyConfig {
  /** The secret the sealed wallet URL was made with, and nothing else uses it */
  secret: string;

  /**
   * How often you want the gateway to ask, in seconds. It goes out as
   * `Cache-Control: max-age`, so the pace is yours rather than the operator's.
   * Five by default, which is what a Lightning checkout wants
   */
  pollEverySecs?: number;

  /** How the relay reaches the wallet, pinned to the address it verified unless you say otherwise */
  send?: Send;
}
```

The verify endpoint that asks the wallet for the gateway, and how often it may be asked

### <a id="thunder-bridge-interface-minted"></a>Minted

```ts
interface Minted {
  lnAddress: string;
  amountMsat: number;
  bolt11: string;
  paymentHash: string;
  verifyUrl: string;
  expiresAt: number;
}
```

What a mint through your endpoint produced, which is what the sealed payload is built from

### <a id="thunder-bridge-interface-mintedpayment"></a>MintedPayment

```ts
interface MintedPayment {
	kind: "minted";
	lnAddress: string;
	amountMsat: number;
	bolt11: string;
	id: string;
	status: PaymentStatus;
	paymentHash: string;
	verifyUrl: string;
	preimage: string | null;
	expiresAt: number;
	createdAt: number;
	sealed: string | null;
}
```

A payment the gateway minted. It resolved the address itself, so it knows who
is paid, how much, and which invoice says so, and none of the three can be
null here

### <a id="thunder-bridge-function-msat"></a>msat

```ts
function msat(exact: number): Msat
```

An exact number of millisatoshi, for a price already in the smallest unit

### <a id="thunder-bridge-type-msat"></a>Msat

```ts
type Msat = number & { readonly [brand]: "Msat" };
```

A whole number of millisatoshi that came from [`sats`](#thunder-bridge-function-sats), [`msat`](#thunder-bridge-function-msat) or [`fiat`](#thunder-bridge-function-fiat), and
could not have come from anywhere else.

The brand is why: a bare number is not one of these, so `21` cannot be passed
where a price is wanted and quietly mean twenty-one thousandths of a satoshi.
It costs nothing at runtime, where the value is an ordinary number

### <a id="thunder-bridge-class-nowalletavailableerror"></a>NoWalletAvailableError

```ts
class NoWalletAvailableError extends ProblemError
```

Thrown when no wallet on your list could issue a provable invoice, `wallets` says why each refused

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-nowalletavailableerror-wallets"></a>`readonly wallets: WalletFailure[];` |  |

### <a id="thunder-bridge-interface-nwcconnection"></a>NwcConnection

```ts
interface NwcConnection {
  /** The wallet service's public key, which is what its answers have to be signed by */
  walletPubkey: string;

  /** Where to reach it, tried in order until one answers */
  relays: string[];

  /** Our own private key on this connection, and the only thing that authorises it */
  secret: string;
}
```

A wallet reachable over NIP-47, as its `nostr+walletconnect://` URI describes it

### <a id="thunder-bridge-interface-nwcrailconfig"></a>NwcRailConfig

```ts
interface NwcRailConfig extends RailConfig {
  /** The wallet that mints, which never leaves this process */
  connection: NwcConnection;

  /**
   * What to charge for one order, the order's own price converted at `rate` by
   * default. Give it a function and the price is whatever you say
   */
  amount?: (order: Order) => Amount;

  /** Where the default conversion gets its rate, the median of four venues by default */
  rate?: Ticker;

  /** Where `serve.nwcVerify` is mounted, and the secret the hash is sealed with */
  verifyThrough: VerifyThrough;

  /** What the payer's wallet shows, the order's reference by default */
  description?: (order: Order) => string;

  /** Sealed before the gateway sees it, the way the Lightning rail does */
  sealed?: { secret: string; data: (order: Order) => unknown };
}
```

A Lightning rail minting on a wallet of your own over NIP-47, bound once per shop

### <a id="thunder-bridge-interface-nwcverifyconfig"></a>NwcVerifyConfig

```ts
interface NwcVerifyConfig {
  /** The wallet this endpoint speaks for. It never leaves this process */
  connection: NwcConnection;

  /** The secret the payment hash was sealed with, and nothing else uses it */
  secret: string;

  /** How often the gateway should ask, in seconds, sent as `Cache-Control: max-age`, `5` by default */
  pollEverySecs?: number;

  /** How long one `lookup_invoice` may take before the wallet counts as unreachable, `10_000` by default */
  askTimeoutMs?: number;
}
```

The endpoint the gateway polls for an NWC payment, answering off your own wallet

### <a id="thunder-bridge-interface-order"></a>Order

```ts
interface Order {
  /** The bank matches it on the statement, and Lightning keys idempotency on it */
  reference: string;

  /** The price in the smallest unit of `currency`, so 48055 is 480.55 CZK */
  amountMinor: number;

  /** ISO 4217. The bank rail moves this, Lightning converts it at `rate` */
  currency: string;
}
```

What a shop knows about a sale before any rail exists

### <a id="thunder-bridge-type-payment"></a>Payment

```ts
type Payment = MintedPayment | WatchedPayment;
```

A payment as the gateway reports it, of either sort. Check `kind` and the
three fields a watched payment does not carry stop being null, so nothing here
needs an assertion to read

### <a id="thunder-bridge-interface-paymentrequest"></a>PaymentRequest

```ts
interface PaymentRequest {
  /** What the gateway calls this payment, which is what `payment` and `settled` take */
  readonly id: string;

  readonly bolt11: string;
  readonly paymentHash: string;
  readonly lnAddress: string;
  readonly amountMsat: number;

  /** When the invoice stops being payable, in unix seconds */
  readonly expiresAt: number;

  /** The invoice as an SVG QR, ready to put in an element's `innerHTML` */
  readonly qr: string;

  /** The payment as the gateway first reported it, for anything the fields above leave out */
  readonly payment: MintedPayment;

  /**
   * Resolves once the money has arrived, and rejects when the invoice expires
   * unpaid or the wait is aborted. It follows a WebSocket and reconnects through
   * a drop, so this is one await rather than a poll.
   *
   * `gateway.settled(payment)` is the wider question and ends on an expiry too. This
   * one is about the payment that was asked for, and one that expired was never paid
   */
  paid(options?: WaitOptions): Promise<MintedPayment>;

  /**
   * The same wait as a callback, for a page that has something else to do.
   * Returns a function that stops waiting
   */
  onPaid(arrived: (payment: MintedPayment) => void, failed?: (reason: unknown) => void): () => void;

  /**
   * Ask the recipient's own server whether it settled, and get the preimage it
   * released or null. This is the only answer that comes from somewhere other
   * than the gateway, so it is the one to ask when a payment matters
   */
  prove(): Promise<string | null>;
}
```

One payment asked for: the invoice to show, the QR to draw it with, and one
way to find out it was paid. Everything on it is already proved against the
recipient's own server, so nothing here is the gateway's word

### <a id="thunder-bridge-interface-paymentrequestinit"></a>PaymentRequestInit

```ts
interface PaymentRequestInit extends Charge, PaymentRequestOptions {}
```

What to ask for: who is paid, how much, and how the QR should look. Every
field beyond `paidTo` and `amount` has a default, so the shortest request
names two

### <a id="thunder-bridge-interface-paymentrequestoptions"></a>PaymentRequestOptions

```ts
interface PaymentRequestOptions extends WaitOptions {
  /** Makes the mint safe to retry, so a reloaded checkout replays one invoice */
  idempotencyKey?: string;

  /** Groups this request with every other one carrying the same secret, for `follow` */
  trigger?: string;

  /** How many of that trigger's settlements the gateway keeps replayable past the hour */
  replay?: number;

  /** Size and colour of `qr`, 256 pixels and black by default */
  qr?: QrOptions;
}
```

What `requestPayment` takes beyond the charge itself

### <a id="thunder-bridge-type-paymentstatus"></a>PaymentStatus

```ts
type PaymentStatus = "pending" | "paid" | "expired";
```

Where a payment stands, `paid` is the only status that carries a preimage

### <a id="thunder-bridge-const-plainfetch"></a>plainFetch

```ts
plainFetch: Send = (url, sent, signal) =>
  fetch(url, {
    headers: sent.headers ?? {},
    redirect: "manual",
    signal,
  })
```

Plain fetching, for a runtime that cannot pin a connection to the address the
guard checked, such as Cloudflare Workers. Pass it as `walletFetch`. Every hop is still
checked before it is followed. What you give up is the pin, so a name that starts
resolving to a private address between the check and the connection is not caught

### <a id="thunder-bridge-class-plainfetchneedederror"></a>PlainFetchNeededError

```ts
class PlainFetchNeededError extends Error
```

Thrown where a runtime has no way to pin a connection and nobody chose [`plainFetch`](#thunder-bridge-const-plainfetch)

### <a id="thunder-bridge-function-preimagematcheshash"></a>preimageMatchesHash

```ts
function preimageMatchesHash(preimage: string, paymentHash: string): boolean
```

True when `preimage` is the secret behind `paymentHash`

### <a id="thunder-bridge-interface-priced"></a>Priced

```ts
interface Priced {
  paidTo: string[];
  amountMsat: number;
}
```

A charge with its price settled, which is what a proof compares the gateway's
answer against. Asking a fiat price twice gives two numbers, so the proof is
handed the one that was actually asked for

### <a id="thunder-bridge-class-problemerror"></a>ProblemError

```ts
class ProblemError extends Error
```

An RFC 9457 problem document the gateway answered with

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-problemerror-no_wallet_available"></a>`static readonly NO_WALLET_AVAILABLE = "urn:problem-type:thunder-bridge:no-wallet-available";` |  |
| <a id="thunder-bridge-class-problemerror-request_in_flight"></a>`static readonly REQUEST_IN_FLIGHT = "urn:problem-type:thunder-bridge:request-in-flight";` |  |
| <a id="thunder-bridge-class-problemerror-idempotency_key_reused"></a>`static readonly IDEMPOTENCY_KEY_REUSED = "urn:problem-type:thunder-bridge:idempotency-key-reused";` |  |
| <a id="thunder-bridge-class-problemerror-payment_already_watched"></a>`static readonly PAYMENT_ALREADY_WATCHED = "urn:problem-type:thunder-bridge:payment-already-watched";` |  |
| <a id="thunder-bridge-class-problemerror-invalid_request"></a>`static readonly INVALID_REQUEST = "urn:problem-type:thunder-bridge:invalid-request";` |  |
| <a id="thunder-bridge-class-problemerror-caller_unknown"></a>`static readonly CALLER_UNKNOWN = "urn:problem-type:thunder-bridge:caller-unknown";` |  |
| <a id="thunder-bridge-class-problemerror-verify_host_refused"></a>`static readonly VERIFY_HOST_REFUSED = "urn:problem-type:thunder-bridge:verify-host-refused";` |  |
| <a id="thunder-bridge-class-problemerror-verify_unconfirmed"></a>`static readonly VERIFY_UNCONFIRMED = "urn:problem-type:thunder-bridge:verify-unconfirmed";` |  |
| <a id="thunder-bridge-class-problemerror-verify_unconsented"></a>`static readonly VERIFY_UNCONSENTED = "urn:problem-type:thunder-bridge:verify-unconsented";` |  |
| <a id="thunder-bridge-class-problemerror-webhook_unconfirmed"></a>`static readonly WEBHOOK_UNCONFIRMED = "urn:problem-type:thunder-bridge:webhook-unconfirmed";` |  |
| <a id="thunder-bridge-class-problemerror-too_many_pending"></a>`static readonly TOO_MANY_PENDING = "urn:problem-type:thunder-bridge:too-many-pending";` |  |
| <a id="thunder-bridge-class-problemerror-is"></a>`static is(problem: { type?: string }, type: string): boolean` | Whether a problem carries this type |
| <a id="thunder-bridge-class-problemerror-type"></a>`readonly type: string;` |  |
| <a id="thunder-bridge-class-problemerror-title"></a>`readonly title: string;` |  |
| <a id="thunder-bridge-class-problemerror-status"></a>`readonly status: number;` |  |
| <a id="thunder-bridge-class-problemerror-detail"></a>`readonly detail: string \| null;` |  |

### <a id="thunder-bridge-interface-provable"></a>Provable

```ts
interface Provable {
  status: PaymentStatus;
  preimage: string | null;
  paymentHash: string;
  bolt11?: string | null;
}
```

The least a report has to carry for its own proof to be checkable

### <a id="thunder-bridge-function-proveorigin"></a>proveOrigin

```ts
async function proveOrigin(
  payment: MintedPayment,
  asked: Priced,
  askedAt?: number,
): Promise<void>
```

Prove the invoice really is the one the recipient issued for what you asked,
before the payer ever sees it, both fetches go straight to the recipient's own
server and none of them goes back to the gateway

Throws [`GatewayCheatError`](#thunder-bridge-class-gatewaycheaterror) when a check fails and [`UnverifiedRecipientError`](#thunder-bridge-class-unverifiedrecipienterror)
when the recipient could not be reached to run one

### <a id="thunder-bridge-function-provesettlement"></a>proveSettlement

```ts
async function proveSettlement(
  payment: MintedPayment,
  asked: Priced,
): Promise<string | null>
```

Prove the money arrived by asking the recipient's own server, not the gateway,
returns the preimage when the recipient says it settled and null when it says
it has not, and runs the full origin proof first because a verify url the
gateway made up would otherwise answer for itself

### <a id="thunder-bridge-function-provewrapped"></a>proveWrapped

```ts
function proveWrapped(wrapped: string, recipient: string, allowance?: WrapAllowance): void
```

Prove a wrapping operator's invoice is the recipient's own payment in
disguise, so paying it can only settle by the operator paying the recipient.

It compares two invoices and asks nobody anything, so it runs in a browser and
costs no round trip. Prove the recipient's own invoice with [`proveOrigin`](#thunder-bridge-function-proveorigin)
first, because this says nothing about where that one came from.

There is no settlement check here and there does not need to be. Both invoices
carry one payment hash, so the preimage that settles the wrap is the preimage
the recipient released, and [`proveSettlement`](#thunder-bridge-function-provesettlement) already reads it from the
recipient's own server.

Throws [`WrapRefusedError`](#thunder-bridge-class-wraprefusederror) naming which binding failed

### <a id="thunder-bridge-interface-quote"></a>Quote

```ts
interface Quote {
  lnAddress: string;
  amountMsat: number;
  feeMsat: number;
  minMsat: number;
  maxMsat: number;
  metadata: string;
  refusals: WalletFailure[];
}
```

Which address would serve an amount, and what the ones ahead of it refused.
`feeMsat` is always zero, the payer pays the recipient's own invoice and the
gateway is never in the money's path

### <a id="thunder-bridge-type-rail"></a>Rail

```ts
type Rail = (order: Order) => Promise<Leg>;
```

A payment method. Everything that differs between rails is bound once when the
rail is built, so the only thing passed per sale is which sale it is

### <a id="thunder-bridge-interface-railconfig"></a>RailConfig

```ts
interface RailConfig {
  /** Groups every payment from this rail so `follow` can watch the shop */
  trigger?: string;

  /** How many of that trigger's settlements the gateway keeps replayable past the hour */
  replay?: number;

  /** Where the gateway posts once the money lands, a public https URL */
  webhookUrl?: string;

  /** What `Leg.rail` says, so two rails of one kind can be told apart */
  name?: string;
}
```

What every rail takes, whatever it moves

### <a id="thunder-bridge-class-rails"></a>Rails

```ts
class Rails
```

One call per sale, whatever the rail moves. Each of these was a free function
taking the gateway as a config field, and reaching them through the gateway is
what deleted that field

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-rails-lightning"></a>`lightning(config: LightningRailConfig): Rail` | Lightning against a priority list of addresses, verified through your `serve.lightningVerify`, or minted by the gateway when you say `gatewayMints` |
| <a id="thunder-bridge-class-rails-bank"></a>`bank(config: BankRailConfig): Rail` | A bank transfer, proved the way a Lightning payment is |
| <a id="thunder-bridge-class-rails-nwc"></a>`nwc(config: NwcRailConfig): Rail` | Lightning against a wallet of your own over NIP-47, for a wallet that has no LUD-21 address to be watched at |
| <a id="thunder-bridge-class-rails-transfer"></a>`transfer(params: BankTransferParams): Promise<BankTransfer>` | One bank transfer without building a rail first, for a shop that asks for them one at a time rather than beside another payment method |

### <a id="thunder-bridge-interface-range"></a>Range

```ts
interface Range {
  least: Amount;
  most: Amount;
}
```

What a payer may choose to send, when the endpoint lets them choose at all.
Both ends are asked once per payRequest, so a fiat range moves with the rate

### <a id="thunder-bridge-interface-relayed"></a>Relayed

```ts
interface Relayed {
  url: string;
  hash: string;
}
```

The wallet's own LUD-21 URL and the hash its preimage has to match

### <a id="thunder-bridge-function-relayedverifyurl"></a>relayedVerifyUrl

```ts
async function relayedVerifyUrl(
  endpoint: string,
  wallet: Relayed,
  secret: string,
): Promise<string>
```

The URL to hand the gateway instead of the wallet's own, with the wallet's
sealed inside it. Point it at wherever `serve.lightningVerify` is mounted

### <a id="thunder-bridge-type-resolved"></a>Resolved

```ts
type Resolved = {
	address: string;
	bolt11: string;
	verifyUrl: string;
	paymentHash: string;
	expiresAt: number;
};
```

An invoice a lightning address issued, with everything needed to watch and to prove it

### <a id="thunder-bridge-function-sats"></a>sats

```ts
function sats(whole: number): Msat
```

A whole number of satoshi, so `sats(21)` is 21000 millisatoshi

### <a id="thunder-bridge-function-seal"></a>seal

```ts
async function seal(
	secret: string,
	plaintext: string,
	paymentHash?: string,
): Promise<string>
```

Encrypt what the watcher needs and the gateway must not have. The gateway
stores the result and hands it back untouched, so anything readable you put
in `sealed` is something you told it, which is what blind mode exists to avoid

### <a id="thunder-bridge-type-selfconsistent"></a>SelfConsistent

```ts
type SelfConsistent<T extends Provable> = T & { status: "paid"; preimage: string };
```

A report [`agreesWithItself`](#thunder-bridge-function-agreeswithitself) has already accepted, so the preimage is there and
the status is settled. Nothing downstream of the check needs a null guard

### <a id="thunder-bridge-type-send"></a>Send

```ts
type Send = (
	url: string,
	sent: Sent,
	signal: AbortSignal,
	at: readonly Verified[],
) => Promise<Response>;
```

Carries one request to an address ask() already verified, so nothing resolves the name again

### <a id="thunder-bridge-class-serve"></a>Serve

```ts
class Serve
```

Everything one gateway lets you mount, in one place so a caller never has to
know which handler needs the gateway and which does not. Most of these took it
as a config field before, and reaching them through the gateway deleted it.

`lightningVerify`, `bankVerify` and `nwcVerify` need nothing from the gateway and
are here anyway, because a reader looking for a handler should find every handler
in one list

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-serve-lnurlpay"></a>`lnurlPay(config: TriggerConfig): Handler` | An LNURL-pay endpoint of your own, standing in front of a priority list of addresses, so a printed QR points at your domain and never expires |
| <a id="thunder-bridge-class-serve-watchticket"></a>`watchTicket(config: WatchTicketConfig): Handler` | Trades the watch secret for a one minute socket ticket, refusing anyone without it |
| <a id="thunder-bridge-class-serve-publicwatchticket"></a>`publicWatchTicket(config: WatchTicketConfig): Handler` | Mints a socket ticket for anybody who asks, which makes the trigger's whole stream public, preimages included |
| <a id="thunder-bridge-class-serve-lightningverify"></a>`lightningVerify(config: LightningVerifyConfig): Handler` | A verify endpoint of your own that asks the recipient's wallet for you, so the gateway polls you and never the wallet |
| <a id="thunder-bridge-class-serve-bankverify"></a>`bankVerify(config: BankVerifyConfig): Handler` | The verify endpoint a bank rail is polled at, answering off your own statement |
| <a id="thunder-bridge-class-serve-nwcverify"></a>`nwcVerify(config: NwcVerifyConfig): Handler` | The verify endpoint an NWC rail is polled at, asking your own wallet over NIP-47, so the gateway never learns the connection, the relay or the wallet |
| <a id="thunder-bridge-class-serve-webhook"></a>`webhook(handlers: WebhookHandlers): Handler` | The whole webhook route: it answers the gateway's challenge, checks the signature against the key the gateway publishes, refuses a settlement that proves nothing, and calls you once for the one that does |
| <a id="thunder-bridge-class-serve-readsettlement"></a>`async readSettlement(request: Request, options?: WebhookOptions): Promise<Settlement \| null>` | Verify a delivery and read the settlement out of it, null when it is not believable |
| <a id="thunder-bridge-class-serve-readpayment"></a>`async readPayment(request: Request, options?: WebhookOptions): Promise<Payment \| null>` | Verify a delivery and read the payment out of it, null when it is not believable |
| <a id="thunder-bridge-class-serve-answerwebhookchallenge"></a>`async answerWebhookChallenge( request: Request, options?: WebhookOptions, ): Promise<Response \| null>` | Answer the challenge the gateway sends before it will post to a webhook of yours |

### <a id="thunder-bridge-interface-settlement"></a>Settlement

```ts
interface Settlement {
  id: string;
  status: PaymentStatus;
  paymentHash: string;
  preimage: string | null;
  settledAt: number;
}
```

What a delivery carries. Everything needed to act on a settlement and to check
it, and nothing else, so a retry is the same size every time

### <a id="thunder-bridge-interface-socketticket"></a>SocketTicket

```ts
interface SocketTicket {
  ticket: string;
  expiresAt: number;
}
```

A one minute pass onto one trigger's stream. It opens that trigger and nothing
else, which is what makes it the thing to hand a browser when the trigger
secret is not. `expiresAt` is unix seconds, like every other time here

### <a id="thunder-bridge-class-thunderbridge"></a>ThunderBridge

```ts
class ThunderBridge
```

Talks to a Thunder Bridge gateway and trusts it for nothing it can check itself

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-thunderbridge-serve"></a>`readonly serve: Serve;` | Everything this gateway lets you mount, from an LNURL endpoint to a webhook route |
| <a id="thunder-bridge-class-thunderbridge-rails"></a>`readonly rails: Rails;` | One call per sale, whatever the rail moves |
| <a id="thunder-bridge-class-thunderbridge-hastoken"></a>`get hasToken(): boolean` | Whether a token was given to this instance, which is your side of the arrangement and says nothing about the gateway's |
| <a id="thunder-bridge-class-thunderbridge-refusesstrangers"></a>`async refusesStrangers(): Promise<boolean>` | Whether the gateway turns away a caller carrying no token, asked by making one unauthenticated read it would have to refuse |
| <a id="thunder-bridge-class-thunderbridge-requestpayment"></a>`async requestPayment(asked: PaymentRequestInit): Promise<PaymentRequest>` | Ask to be paid for one thing |
| <a id="thunder-bridge-class-thunderbridge-mint"></a>`async mint(charge: Charge, options?: CreateOptions): Promise<MintedPayment>` | Ask the gateway for an invoice payable to the first address on your list that can issue a provable one, throws `NoWalletAvailableError` when none can and `GatewayCheatError` when what comes back is not what you asked for |
| <a id="thunder-bridge-class-thunderbridge-quote"></a>`async quote(charge: Charge): Promise<Quote>` | Ask which address would serve an amount without minting anything, throws `NoWalletAvailableError` when none would |
| <a id="thunder-bridge-class-thunderbridge-webhookkey"></a>`async webhookKey(): Promise<string>` | The key this gateway signs webhooks with when you registered none of your own |
| <a id="thunder-bridge-class-thunderbridge-payment"></a>`async payment(held: Held): Promise<Payment \| null>` | Read a payment back, null when the gateway has never heard of it |
| <a id="thunder-bridge-class-thunderbridge-payments"></a>`async payments(limit?: number): Promise<{ payments: Payment[]; scanned: number }>` | List what this gateway is watching, newest first |
| <a id="thunder-bridge-class-thunderbridge-settled"></a>`async settled(held: Held, options?: WaitOptions): Promise<Payment>` | Follow a payment over WebSocket until it is paid or expired, reconnecting through a drop |
| <a id="thunder-bridge-class-thunderbridge-firstsettled"></a>`async firstSettled(held: Held[], options?: WaitOptions): Promise<Payment \| null>` | Wait on several payments and keep the first one that is really paid, then stop waiting on the losers, which closes their sockets |
| <a id="thunder-bridge-class-thunderbridge-watch"></a>`async watch(handover: Handover): Promise<Payment>` | Hand over an invoice you obtained yourself so the gateway watches it without being told the address or the amount |
| <a id="thunder-bridge-class-thunderbridge-namefor"></a>`async nameFor(paymentHash: string): Promise<string \| null>` | What this payment is called, which you can work out before any gateway has heard of it |
| <a id="thunder-bridge-class-thunderbridge-attend"></a>`attend(options: AttendOptions): () => void` | Hold a socket open and answer what the gateway asks about this caller's own payments, so a watch addressed to this caller settles without anybody hosting a URL |
| <a id="thunder-bridge-class-thunderbridge-follow"></a>`follow(secret: string, options: FollowOptions): () => void` | Follow every payment made to one trigger, replayed from the recent ones on connect and then live, reconnecting on its own until the returned function is called |
| <a id="thunder-bridge-class-thunderbridge-ticket"></a>`async ticket(trigger: string, options?: TicketOptions): Promise<SocketTicket>` | A one minute pass onto one trigger's stream, for something that must hold neither the token nor the trigger secret |

### <a id="thunder-bridge-interface-thunderbridgeoptions"></a>ThunderBridgeOptions

```ts
interface ThunderBridgeOptions {
  /**
   * Sent as `Authorization: Bearer`, which a gateway started with
   * `GATEWAY_TOKEN` requires on every call, the socket handshake included. No
   * browser WebSocket can carry a header, so setting this also puts every socket
   * through a ticket
   */
  token?: string;

  /**
   * The same long lived server side secret your rail derives its preimages from.
   * Given here, every call carries a signature the gateway reads as your identity,
   * so a payment you create is handed back to you and to nobody else. Withheld,
   * you are anonymous and any holder of an id can read what it names
   */
  secret?: string;
}
```

How this instance talks to one gateway

### <a id="thunder-bridge-interface-ticketoptions"></a>TicketOptions

```ts
interface TicketOptions {
  /**
   * How many of this trigger's settlements the socket replays on connect, up to
   * the ceiling the gateway's operator set
   */
  replay?: number;
}
```

What a socket ticket opens beyond the trigger it names

### <a id="thunder-bridge-type-triggerconfig"></a>TriggerConfig

```ts
type TriggerConfig = TriggerSettings & VerifyPath;
```

The endpoint's settings and who the gateway polls. With `verifyThrough` the
address is resolved here and the gateway polls your `serve.lightningVerify`,
learning neither who is paid nor how much. With `gatewayMints` it quotes and
mints, and polls the wallet itself

### <a id="thunder-bridge-interface-triggersettings"></a>TriggerSettings

```ts
interface TriggerSettings {
  /** Priority list, quoted at payRequest and then pinned for the callback */
  paidTo: string | string[];

  /**
   * What this trigger costs right now, asked once per payRequest. `fiat` makes it
   * a live rate, and any function of your own makes it a time of day rule.
   *
   * Give it a `{ least, most }` range instead and the payer chooses inside it,
   * which is what a tip jar is. One amount pins the price and the wallet offers
   * no field to type in
   */
  amount: Amount | Range;

  /**
   * Signs the callback URL. Without it anyone could call the callback and make
   * this endpoint mint invoices on wallets of their choosing
   */
  secret: string;

  /** Groups every payment here so `follow` can watch the place, keep it off the QR */
  watchSecret?: string;

  /**
   * How many settlements of this place the gateway keeps replayable past the hour
   * it would otherwise forget them in, up to the ceiling its operator set. What a
   * page that opens later still gets to see. Needs `watchSecret`
   */
  replay?: number;

  /** How the endpoint reaches wallets, pinned to the address it verified unless you say otherwise */
  send?: Send;

  /** Override when a proxy hides the public URL from the request, no trailing slash */
  baseUrl?: string;

  /**
   * What the watcher needs and the gateway must not have. `data` returns it and
   * `secret` encrypts it, so there is no way to hand the gateway something it
   * can read. Needs 32 characters of randomness, not a passphrase, and every
   * watcher of this trigger holds the same one
   */
  sealed?: { secret: string; data: (minted: Minted) => unknown };
}
```

An LNURL-pay endpoint of your own: whose wallets it stands for, and what it charges

### <a id="thunder-bridge-function-unseal"></a>unseal

```ts
async function unseal(
	secret: string,
	sealed: string,
	paymentHash?: string,
): Promise<string | null>
```

Read a sealed blob back, null when it was sealed with another secret, edited
on the way, or is not one of ours. A secret too short to be a key throws,
because that is your bug rather than someone else's input

### <a id="thunder-bridge-class-unverifiedrecipienterror"></a>UnverifiedRecipientError

```ts
class UnverifiedRecipientError extends Error
```

Thrown when the recipient's own server could not be reached to check the
invoice against, a CORS-blocked browser or a provider that is down, this is
not proof the gateway cheated and it is not proof it did not

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-unverifiedrecipienterror-lnaddress"></a>`readonly lnAddress: string;` |  |
| <a id="thunder-bridge-class-unverifiedrecipienterror-paymentid"></a>`readonly paymentId: string;` |  |

### <a id="thunder-bridge-type-verifypath"></a>VerifyPath

```ts
type VerifyPath =
  | { verifyThrough: VerifyThrough; gatewayMints?: never }
  | { gatewayMints: true; verifyThrough?: never };
```

Who the gateway polls. `verifyThrough` is an endpoint of yours, which needs a
server and keeps the wallet and the amount from the gateway. `gatewayMints`
lets the gateway mint and poll the wallet itself, for a client with no server

### <a id="thunder-bridge-interface-verifythrough"></a>VerifyThrough

```ts
interface VerifyThrough {
  endpoint: string;
  secret: string;
}
```

Where your own verify endpoint is mounted, and the secret it was given

### <a id="thunder-bridge-interface-waitoptions"></a>WaitOptions

```ts
interface WaitOptions {
  /** Give up when this aborts, `AbortSignal.timeout(ms)` covers the usual case */
  signal?: AbortSignal;

  /**
   * Mint a short-lived ticket and put that in the socket URL instead of the
   * payment id. Implied by `token` and by `secret`. The id stays readable inside the ticket,
   * what changes is that a URL out of a log stops opening anything after a
   * minute
   */
  tickets?: boolean;
}
```

How long to wait on a payment, and what the socket URL is allowed to carry

### <a id="thunder-bridge-interface-walletfailure"></a>WalletFailure

```ts
interface WalletFailure {
  address: string;
  reason: WalletReason;
}
```

One wallet on the list that could not be used, and the reason it could not

### <a id="thunder-bridge-type-walletreason"></a>WalletReason

```ts
type WalletReason =
  | "address-unusable"
  | "unreachable"
  | "amount-not-accepted"
  | "cannot-prove-delivery"
  | "invoice-refused";
```

Why one wallet in the list could not be used

### <a id="thunder-bridge-interface-watchedpayment"></a>WatchedPayment

```ts
interface WatchedPayment {
	kind: "watched";
	lnAddress: null;
	amountMsat: null;
	bolt11: null;
	id: string;
	status: PaymentStatus;
	paymentHash: string;
	verifyUrl: string;
	preimage: string | null;
	expiresAt: number;
	createdAt: number;
	sealed: string | null;
}
```

A payment the gateway was handed rather than asked to mint. It was told a hash,
a URL and an expiry and nothing else, which is the point of `watch`, so the
address, the amount and the invoice are all absent rather than merely unknown

### <a id="thunder-bridge-interface-watchticketconfig"></a>WatchTicketConfig

```ts
interface WatchTicketConfig {
  /** The trigger to open, the same secret `serve.lnurlPay` groups its payments under */
  watchSecret: string;

  /**
   * How many of this trigger's settlements the socket replays on connect, so a
   * page opened late still shows what it missed, up to the gateway's ceiling
   */
  replay?: number;
}
```

A trigger's live stream is opened with a ticket rather than with the watch
secret, so something has to hold the secret and trade it for tickets. That is
what these two endpoints are, and they are the only place the gateway's token
has to be

### <a id="thunder-bridge-type-webhookcredential"></a>WebhookCredential

```ts
type WebhookCredential = { publicKey: string };
```

What checks a delivery: the hex the gateway publishes at `/webhook-key`. There
is no shared secret to register, so a gateway holds nothing of yours. Rotating
its cluster key rotates this too, so a signature that stops verifying is a
reason to read the key again before it is a reason to distrust the gateway

### <a id="thunder-bridge-interface-webhookhandlers"></a>WebhookHandlers

```ts
interface WebhookHandlers {
  /**
   * A settlement that proves itself: it says paid and its preimage hashes to the
   * payment hash it names. This is the only callback a shop needs
   */
  onSettled?: (settlement: SelfConsistent<Settlement>) => void | Promise<void>;

  /**
   * A delivery that carries no proof, so an expiry. Left unset, the handler
   * answers `202` and does nothing, because acting on an unproven claim is the
   * one thing this refuses to do
   */
  onUnproven?: (settlement: Settlement) => void | Promise<void>;

  /** A whole payment rather than a settlement, which is what an older gateway posts */
  onPayment?: (payment: Payment) => void | Promise<void>;

  /**
   * The key that checks the signature, fetched from the gateway once and kept
   * when you do not pass one. Pass it to pin the key you already read
   */
  credential?: WebhookCredential;

  /** How far the gateway's clock may drift from yours, five minutes by default */
  toleranceSecs?: number;

  /**
   * The URL you registered, when a proxy in front of you hands the request on
   * under another host or scheme. Left unset, the request's own URL is what the
   * delivery has to have been signed for
   */
  url?: string;
}
```

What to do with what the gateway delivers, and what to believe it with

### <a id="thunder-bridge-type-webhookoptions"></a>WebhookOptions

```ts
type WebhookOptions = { toleranceSecs?: number; url?: string };
```

How far the gateway's clock may drift from yours before a webhook is refused,
and the URL you registered when a proxy in front of you hands requests on under
another one. A delivery is signed for the URL it was sent to, so one made for
somebody else's endpoint is refused here

### <a id="thunder-bridge-interface-wrapallowance"></a>WrapAllowance

```ts
interface WrapAllowance {
  /** As a fraction of the recipient's amount, `0.01` by default */
  proportion?: number;

  /** The floor in millisatoshi whatever the fraction works out to, `1000` by default */
  baseMsat?: number;
}
```

What a wrapping operator may charge over the recipient's own amount. This is a
ceiling the client sets rather than a price the operator names, so it sits
above what any operator lists and refuses only the ones reaching past it

### <a id="thunder-bridge-function-wrapfeeceiling"></a>wrapFeeCeiling

```ts
function wrapFeeCeiling(amountMsat: number, allowance?: WrapAllowance): Msat
```

The most an operator may add over the recipient's own amount, in millisatoshi.
The proportion is what routing and the liquidity behind it costs, and the base
is the floor it never drops below, because a fraction of a small payment
rounds to nothing the operator can work for

### <a id="thunder-bridge-type-wraprefusalcode"></a>WrapRefusalCode

```ts
type WrapRefusalCode =
  | "undecodable"
  | "hash_mismatch"
  | "amount_below_recipient"
  | "fee_above_allowance"
  | "recipient_expires_first";
```

The way a wrapping operator was caught out. Every code is the wrapped invoice
failing to bind to the recipient's own, which is the only thing that makes
paying the wrap the same act as paying the recipient

### <a id="thunder-bridge-class-wraprefusederror"></a>WrapRefusedError

```ts
class WrapRefusedError extends Error
```

Thrown when a wrapped invoice does not bind to the recipient's. Paying it
would be paying the operator on its word rather than on the shared payment
hash, which is the whole of what makes wrapping safe

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-wraprefusederror-code"></a>`readonly code: WrapRefusalCode;` |  |

## `thunder-bridge/qr`

| Export | Kind | What it is |
|---|---|---|
| [`invoiceToDataUrl`](#thunder-bridge-qr-function-invoicetodataurl) | function | SVG data URL for an `<img>` `src` |
| [`invoiceToSvg`](#thunder-bridge-qr-function-invoicetosvg) | function | Render a BOLT11 invoice or a lightning address as an SVG QR code |
| [`lnurlEndpointToDataUrl`](#thunder-bridge-qr-function-lnurlendpointtodataurl) | function | SVG data URL of the endpoint's QR, for an `<img>` `src` |
| [`lnurlEndpointToSvg`](#thunder-bridge-qr-function-lnurlendpointtosvg) | function | Render your own LNURL-pay endpoint, the URL `serve.lnurlPay` is mounted on, as the QR a payer scans |
| [`QrOptions`](#thunder-bridge-qr-interface-qroptions) | interface | How the QR is drawn, which is the only thing about it worth configuring |
| [`qrToDataUrl`](#thunder-bridge-qr-function-qrtodataurl) | function | SVG data URL of a leg's QR, for an `<img>` `src` |
| [`qrToSvg`](#thunder-bridge-qr-function-qrtosvg) | function | Render any rail's `Leg.qr` as an SVG QR code |
| [`spdToDataUrl`](#thunder-bridge-qr-function-spdtodataurl) | function | SVG data URL of the bank transfer's QR, for an `<img>` `src` |
| [`spdToSvg`](#thunder-bridge-qr-function-spdtosvg) | function | Render the `spd` from `bankTransfer` as the QR a Czech banking app scans |
| [`toLnurl`](#thunder-bridge-qr-function-tolnurl) | function | Bech32-encode a pay endpoint as the `LNURL1` string LUD-01 defines, uppercase because that is the form it asks a QR to carry |

### <a id="thunder-bridge-qr-function-invoicetodataurl"></a>invoiceToDataUrl

```ts
function invoiceToDataUrl(destination: string, options?: QrOptions): string
```

SVG data URL for an `<img>` `src`

### <a id="thunder-bridge-qr-function-invoicetosvg"></a>invoiceToSvg

```ts
function invoiceToSvg(destination: string, options?: QrOptions): string
```

Render a BOLT11 invoice or a lightning address as an SVG QR code

### <a id="thunder-bridge-qr-function-lnurlendpointtodataurl"></a>lnurlEndpointToDataUrl

```ts
function lnurlEndpointToDataUrl(endpoint: string, options?: QrOptions): string
```

SVG data URL of the endpoint's QR, for an `<img>` `src`

### <a id="thunder-bridge-qr-function-lnurlendpointtosvg"></a>lnurlEndpointToSvg

```ts
function lnurlEndpointToSvg(endpoint: string, options?: QrOptions): string
```

Render your own LNURL-pay endpoint, the URL `serve.lnurlPay` is mounted on, as
the QR a payer scans. It takes the endpoint URL and does the bech32 itself, so
do not hand it the output of [`toLnurl`](#thunder-bridge-qr-function-tolnurl) - that is what this calls for you.

Nothing is minted and nothing expires, so this is the code a tip jar prints
once and an overlay shows all stream

### <a id="thunder-bridge-qr-interface-qroptions"></a>QrOptions

```ts
interface QrOptions {
  /** SVG width and height in pixels, defaults to 256 */
  size?: number;
  /** Dark module color, defaults to `#000` */
  color?: string;
}
```

How the QR is drawn, which is the only thing about it worth configuring

### <a id="thunder-bridge-qr-function-qrtodataurl"></a>qrToDataUrl

```ts
function qrToDataUrl(payload: string, options?: QrOptions): string
```

SVG data URL of a leg's QR, for an `<img>` `src`

### <a id="thunder-bridge-qr-function-qrtosvg"></a>qrToSvg

```ts
function qrToSvg(payload: string, options?: QrOptions): string
```

Render any rail's `Leg.qr` as an SVG QR code. Each rail states its own payload,
a BOLT11 invoice under the `LIGHTNING` scheme or a Short Payment Descriptor as
it stands, so this draws a leg without being told which rail made it

### <a id="thunder-bridge-qr-function-spdtodataurl"></a>spdToDataUrl

```ts
function spdToDataUrl(spd: string, options?: QrOptions): string
```

SVG data URL of the bank transfer's QR, for an `<img>` `src`

### <a id="thunder-bridge-qr-function-spdtosvg"></a>spdToSvg

```ts
function spdToSvg(spd: string, options?: QrOptions): string
```

Render the `spd` from `bankTransfer` as the QR a Czech banking app scans. The
payload is a Short Payment Descriptor, so it carries the account, the amount
and the reference the payer must leave on the transfer

### <a id="thunder-bridge-qr-function-tolnurl"></a>toLnurl

```ts
function toLnurl(endpoint: string): string
```

Bech32-encode a pay endpoint as the `LNURL1` string LUD-01 defines, uppercase
because that is the form it asks a QR to carry. An onion endpoint is http
rather than https, which LUD-17 spells out, so both are taken here

## `thunder-bridge/price`

| Export | Kind | What it is |
|---|---|---|
| [`AmountError`](#thunder-bridge-price-class-amounterror) | class | Thrown when a price cannot be held exactly |
| [`AmountFault`](#thunder-bridge-price-type-amountfault) | type | Why an amount was refused |
| [`bitstamp`](#thunder-bridge-price-function-bitstamp) | function | Bitstamp, CASP authorised by the CSSF in Luxembourg |
| [`coinbase`](#thunder-bridge-price-function-coinbase) | function | Coinbase, CASP authorised in Luxembourg |
| [`coinmate`](#thunder-bridge-price-function-coinmate) | function | Coinmate, on the ESMA CASP register, Czech and the one with a real BTC/CZK book |
| [`kraken`](#thunder-bridge-price-function-kraken) | function | Kraken, CASP authorised by the Central Bank of Ireland |
| [`medianOf`](#thunder-bridge-price-function-medianof) | function | Ask several venues and take the middle answer, refusing the lot when they disagree too much |
| [`MedianOptions`](#thunder-bridge-price-interface-medianoptions) | interface | How many venues have to agree, how far apart they may be, and how long an answer is held |
| [`minorScaleOf`](#thunder-bridge-price-function-minorscaleof) | function | The scale that minor unit implies, so 100 for a crown, 1 for a yen, 1000 for a dinar |
| [`minorUnitsOf`](#thunder-bridge-price-function-minorunitsof) | function | How many digits ISO 4217 gives the currency's minor unit, so 2 for a crown and a euro, 0 for a yen and 3 for a dinar |
| [`msatFor`](#thunder-bridge-price-function-msatfor) | function | What to ask for over Lightning for a price named in fiat, in millisatoshi |
| [`Ticker`](#thunder-bridge-price-type-ticker) | type | How many minor units of `currency` one bitcoin costs at one venue, so 134883815 is 1,348,838.15 CZK |

### <a id="thunder-bridge-price-class-amounterror"></a>AmountError

```ts
class AmountError extends Error
```

Thrown when a price cannot be held exactly. Every constructor of an amount
throws this rather than returning something approximate, because a payment
library that rounds silently moves the wrong money

| Member | What it does |
|---|---|
| <a id="thunder-bridge-price-class-amounterror-is"></a>`static is(failure: unknown): failure is AmountError` | Whether a failure is one of these, without asking whether it is this exact class |
| <a id="thunder-bridge-price-class-amounterror-code"></a>`readonly code: AmountFault;` |  |

### <a id="thunder-bridge-price-type-amountfault"></a>AmountFault

```ts
type AmountFault =
  | "not-whole-satoshi"
  | "not-whole-millisatoshi"
  | "not-a-decimal"
  | "too-precise"
  | "unknown-currency";
```

Why an amount was refused. A code rather than a message, because a caller can
only recover from a failure it can name and a message is free to be reworded

### <a id="thunder-bridge-price-function-bitstamp"></a>bitstamp

```ts
function bitstamp(baseUrl = "https://www.bitstamp.net"): Ticker
```

Bitstamp, CASP authorised by the CSSF in Luxembourg. Quotes EUR and USD, no CZK.

An unknown pair is answered with a `200` and the whole ticker list, whose first
entry is BTC/USD, so asking it for CZK and reading the number would quote a
bitcoin at 64,000 crowns. Anything but a single object is therefore refused

### <a id="thunder-bridge-price-function-coinbase"></a>coinbase

```ts
function coinbase(baseUrl = "https://api.coinbase.com"): Ticker
```

Coinbase, CASP authorised in Luxembourg. Quotes CZK, EUR and most fiat

### <a id="thunder-bridge-price-function-coinmate"></a>coinmate

```ts
function coinmate(baseUrl = "https://coinmate.io"): Ticker
```

Coinmate, on the ESMA CASP register, Czech and the one with a real BTC/CZK book

### <a id="thunder-bridge-price-function-kraken"></a>kraken

```ts
function kraken(baseUrl = "https://api.kraken.com"): Ticker
```

Kraken, CASP authorised by the Central Bank of Ireland. Quotes EUR and USD, no CZK

### <a id="thunder-bridge-price-function-medianof"></a>medianOf

```ts
function medianOf(
  tickers: Ticker[] = [coinbase(), kraken(), bitstamp(), coinmate()],
  options: MedianOptions = {},
): Ticker
```

Ask several venues and take the middle answer, refusing the lot when they
disagree too much.

The default is the four MiCA authorised venues below, and every one of them is
replaceable: pass your own list, or one venue, or a function that reads a price
you already have. A venue that does not quote the currency is skipped rather
than fatal, which for CZK leaves Coinbase and Coinmate.

The middle is taken rather than the mean so one stuck venue moves the answer by
nothing instead of by half its error, and the spread check is what catches the
stuck venue that stays inside the pack.

### <a id="thunder-bridge-price-interface-medianoptions"></a>MedianOptions

```ts
interface MedianOptions {
  /**
   * How many venues have to answer before a price is usable. Two is the floor
   * worth having, because one venue is a number nobody checked
   */
  minVenues?: number;

  /**
   * Refuse the lot when the cheapest and dearest answers are further apart than
   * this many basis points. Venues normally sit inside 50, so a wider spread means
   * one of them is broken or stale rather than that the market moved
   */
  maxSpreadBps?: number;

  /** Hold the last answer this long per currency, so an order page is not four requests */
  holdForSecs?: number;
}
```

How many venues have to agree, how far apart they may be, and how long an answer is held

### <a id="thunder-bridge-price-function-minorscaleof"></a>minorScaleOf

```ts
function minorScaleOf(currency: string): number
```

The scale that minor unit implies, so 100 for a crown, 1 for a yen, 1000 for a dinar

### <a id="thunder-bridge-price-function-minorunitsof"></a>minorUnitsOf

```ts
function minorUnitsOf(currency: string): number
```

How many digits ISO 4217 gives the currency's minor unit, so 2 for a crown and a
euro, 0 for a yen and 3 for a dinar.

There is no sane default here, which is why an unlisted code throws rather than
being treated as two. Assuming two turns 1000 yen into 10 and a dinar into a
tenth of itself, and a payment library that guesses at this is a payment library
that moves the wrong amount.

### <a id="thunder-bridge-price-function-msatfor"></a>msatFor

```ts
function msatFor(
  amountMinor: number,
  priceMinorPerBtc: number,
  options: { spreadBps?: number } = {},
): number
```

What to ask for over Lightning for a price named in fiat, in millisatoshi.

`priceMinorPerBtc` is what a [`Ticker`](#thunder-bridge-price-type-ticker) returns. The arithmetic is exact, in
BigInt, because a million crown order times a hundred billion millisatoshi
leaves what a double can count, and it rounds up, because the extra
millisatoshi is worth nothing and belongs to the recipient rather than to a
rounding rule.

`spreadBps` is yours to set, in basis points, and defaults to none. A Lightning
invoice lives an hour and a bank transfer takes days, so a shop pricing in fiat is
carrying that volatility whether or not it charges for it

### <a id="thunder-bridge-price-type-ticker"></a>Ticker

```ts
type Ticker = (currency: string) => Promise<number>;
```

How many minor units of `currency` one bitcoin costs at one venue, so 134883815
is 1,348,838.15 CZK. Throws when that venue does not quote that currency, which
is a normal answer rather than a fault: Kraken and Bitstamp have no CZK pair

This is the plugin seam for prices. Another venue is another function of this
shape

## `thunder-bridge/bank`

| Export | Kind | What it is |
|---|---|---|
| [`bankAgent`](#thunder-bridge-bank-function-bankagent) | function | Answer the gateway over a socket this device opens, so a transfer addressed to this caller settles from a till behind NAT, a browser tab or a phone |
| [`BankAgentConfig`](#thunder-bridge-bank-interface-bankagentconfig) | interface | What a caller needs to answer for its own transfers over a socket |
| [`BankOrder`](#thunder-bridge-bank-interface-bankorder) | interface | One order this caller is waiting on, and the account it is waiting on it in |
| [`BankTransfer`](#thunder-bridge-bank-interface-banktransfer) | interface | A transfer the gateway is now watching, and the descriptor the payer scans |
| [`BankTransferParams`](#thunder-bridge-bank-interface-banktransferparams) | interface | One transfer to ask for: what is owed, where it lands, and where its arrival is read back from |
| [`BankVerifyConfig`](#thunder-bridge-bank-interface-bankverifyconfig) | interface | The endpoint the gateway polls for a bank transfer, answering off your own statement |
| [`Credit`](#thunder-bridge-bank-interface-credit) | interface | One incoming payment as the bank booked it, in the smallest unit of its currency |
| [`FioConfig`](#thunder-bridge-bank-interface-fioconfig) | interface | A Fio account to read credits from, as its own API describes one |
| [`fioStatement`](#thunder-bridge-bank-function-fiostatement) | function | Read one Fio account as a `Statement`, so a bank transfer proves itself the way a Lightning payment does |
| [`Statement`](#thunder-bridge-bank-type-statement) | type | Recent credits on one account, oldest or newest first, it makes no difference |

### <a id="thunder-bridge-bank-function-bankagent"></a>bankAgent

```ts
function bankAgent(config: BankAgentConfig): () => void
```

Answer the gateway over a socket this device opens, so a transfer addressed to
this caller settles from a till behind NAT, a browser tab or a phone. The
preimage is derived here from the secret, so the gateway is told only that one
exists and can check it against the hash it already holds.

Call the returned function to stop attending. Whatever is still open is asked
again on the gateway's own schedule, so leaving and coming back loses nothing

### <a id="thunder-bridge-bank-interface-bankagentconfig"></a>BankAgentConfig

```ts
interface BankAgentConfig {
  /** The gateway holding the watches this caller raised */
  gateway: ThunderBridge;

  /** The same secret `bankTransfer` was given, never leaving this device */
  secret: string;

  /** What the payment the gateway is asking about was asking for, or null when it is none of ours */
  orders: (paymentHash: string) => Promise<BankOrder | null> | BankOrder | null;

  /** How far back a credit still counts, seven days by default */
  lookBackSecs?: number;

  /** Called when a connection drops or a frame is refused, the socket keeps going */
  onError?: (error: unknown) => void;
}
```

What a caller needs to answer for its own transfers over a socket

### <a id="thunder-bridge-bank-interface-bankorder"></a>BankOrder

```ts
interface BankOrder {
  iban: string;
  reference: string;
  amountMinor: number;
  currency?: string;
  expiresAt: number;
  statement: Statement;
}
```

One order this caller is waiting on, and the account it is waiting on it in

### <a id="thunder-bridge-bank-interface-banktransfer"></a>BankTransfer

```ts
interface BankTransfer {
  /** The watched payment's id at the gateway, which is how you read this order back */
  id: string;

  /** What the gateway was given, and what the preimage has to hash to */
  paymentHash: string;

  /** The same URL you mounted, carrying what to look for and a signature over it */
  verifyUrl: string;

  /** The payer scans this, it is a Short Payment Descriptor, the Czech QR platba format */
  spd: string;
}
```

A transfer the gateway is now watching, and the descriptor the payer scans

### <a id="thunder-bridge-bank-interface-banktransferparams"></a>BankTransferParams

```ts
interface BankTransferParams {
  /**
   * Long lived and server side, at least 32 characters. The preimage is derived
   * from it and the verify query is sealed with it, so losing it loses every proof
   */
  secret: string;

  /** What the payer must leave on the transfer, an order id or a nonce. It is matched, not stored */
  reference: string;

  /** The price in the smallest unit, so 48055 is 480.55 CZK */
  amountMinor: number;

  /** The account the money goes to, as an IBAN */
  iban: string;

  /**
   * Where `serve.bankVerify` is mounted, a public https URL with no query of
   * its own. Not needed when `answerBy` is "agent", because then nothing is polled
   */
  verifyUrl?: string;

  /**
   * How the gateway gets its answer. "poll" hands it a URL it fetches, which
   * needs a public host. "agent" hands it this caller's name instead, and the
   * socket `bankAgent` holds open answers for it, which needs no host at all
   */
  answerBy?: "poll" | "agent";

  /** When the offer dies, in unix seconds. Money in a bank moves on banking days, so give it days */
  expiresAt: number;

  /** Defaults to CZK */
  currency?: string;

  /** Up to ten digits, for accounting systems that still want one */
  variableSymbol?: string;

  /**
   * Groups this transfer with everything else paid to the same secret, so one
   * `followTrigger` socket hears about it. Give the Lightning leg of the same
   * order the same secret and both rails arrive on one stream
   */
  trigger?: string;

  /** How many settlements of that trigger the gateway keeps replayable past the hour, needs `trigger` */
  replay?: number;

  /**
   * Handed back on that stream, so a watcher learns which order settled without
   * asking anyone. It is sealed under `secret` for this transfer's payment hash,
   * so the gateway can neither read it nor move it onto another payment
   */
  sealed?: { secret: string; data: unknown };

  /**
   * Where the gateway posts once the money lands, a public https URL. Without one
   * a transfer is only ever learned by following the trigger or asking
   */
  webhookUrl?: string;

  /**
   * Register on a gateway you do not own anyway. The sealed verify URL tells its
   * operator nothing about the order, but the URL itself still answers whether
   * that order was paid. Say true only when that much is not worth hiding
   */
  allowPublicGateway?: boolean;
}
```

One transfer to ask for: what is owed, where it lands, and where its arrival is read back from

### <a id="thunder-bridge-bank-interface-bankverifyconfig"></a>BankVerifyConfig

```ts
interface BankVerifyConfig {
  /** The same secret `bankTransfer` was given */
  secret: string;

  /** The IBAN this endpoint answers for, refusing a question sealed for another account */
  iban: string;

  /** The account to read */
  statement: Statement;

  /** How far back a credit still counts, seven days by default */
  lookBackSecs?: number;

  /**
   * How often you want the gateway to ask, in seconds. It goes out as
   * `Cache-Control: max-age`, so the pace is yours to set rather than the
   * gateway's, and a bank that updates once a minute should say so instead of
   * being polled every few seconds. By default as often as the statement can have
   * anything new, which for `fioStatement` is thirty seconds divided by its tokens,
   * and thirty for a statement that does not say
   */
  pollEverySecs?: number;
}
```

The endpoint the gateway polls for a bank transfer, answering off your own statement

### <a id="thunder-bridge-bank-interface-credit"></a>Credit

```ts
interface Credit {
  amountMinor: number;
  currency: string;
  /** Whatever the payer wrote, wherever this bank puts it. Matching is a whole word, so noise around it is fine */
  reference: string;

  /**
   * Unix seconds. A bank that books a day rather than an instant, as Fio does,
   * gives the day's midnight in its own zone, so rendering this in UTC can show
   * the day before. Nothing here matches on it, it is yours to read
   */
  bookedAt: number;
}
```

One incoming payment as the bank booked it, in the smallest unit of its currency

### <a id="thunder-bridge-bank-interface-fioconfig"></a>FioConfig

```ts
interface FioConfig {
  /**
   * A token with "Sledování účtu" rights, which is read only and cannot move
   * money. One token is one account, which is why this takes no account number.
   *
   * Give it several and they are used in turn. Fio's window is per token rather
   * than per account, so five tokens on one account is a read every six seconds,
   * and generating another token for the same account is what Fio's own
   * documentation suggests when one is not enough
   */
  token: string | string[];

  /**
   * Fio's window for one token, 30 seconds. No token is ever asked twice inside
   * it, and the gap between reads is this divided by however many tokens were
   * given, so the answers stay evenly spaced rather than arriving in bursts.
   * Inside that gap the last answer is handed back. Only helps a process that
   * stays up
   */
  minIntervalSecs?: number;

  /**
   * The account every token has to read. Given, a read by a token that belongs to
   * another account throws instead of lending that account's credits to this one,
   * which is the mistake several tokens make easy
   */
  iban?: string;

  /** Override to point at a mock */
  baseUrl?: string;
}
```

A Fio account to read credits from, as its own API describes one

### <a id="thunder-bridge-bank-function-fiostatement"></a>fioStatement

```ts
function fioStatement(config: FioConfig): Statement
```

Read one Fio account as a [`Statement`](#thunder-bridge-bank-type-statement), so a bank transfer proves itself the
way a Lightning payment does.

The token is the read only kind, generated in internetbanking under Nastavení
and API, and it is the whole configuration: a token belongs to one account, so
there is no account number to get wrong. It cannot pay anyone, and the worst a
leaked one costs you is that someone else can read the statement.

Every field on a Fio transaction is optional and arrives as `null` when it is
absent, the amount carries its direction in its sign rather than in a flag,
and the date is a day and a UTC offset, `2026-07-15+0200`. This reads all
three the way the bank answers them and treats a missing field as absent
rather than guessing.

### <a id="thunder-bridge-bank-type-statement"></a>Statement

```ts
type Statement = ((sinceUnix: number) => Promise<Credit[]>) & {
  readonly freshEverySecs?: number;
};
```

Recent credits on one account, oldest or newest first, it makes no difference.
This is the whole plugin seam: a bank is a function of this shape, and
[`fioStatement`](#thunder-bridge-bank-function-fiostatement) is one implementation of it. One that knows how often it can
have anything new says so in `freshEverySecs`, and `bankVerify` then asks the
gateway to poll exactly that often

## `thunder-bridge/nwc`

| Export | Kind | What it is |
|---|---|---|
| [`askWallet`](#thunder-bridge-nwc-function-askwallet) | function | One NIP-47 call, for a method this SDK does not wrap |
| [`nwcConnection`](#thunder-bridge-nwc-function-nwcconnection) | function | Read a `nostr+walletconnect://` URI |
| [`NwcConnection`](#thunder-bridge-nwc-interface-nwcconnection) | interface | A wallet reachable over NIP-47, as its `nostr+walletconnect://` URI describes it |
| [`nwcHoldInvoice`](#thunder-bridge-nwc-function-nwcholdinvoice) | function | Mint a hold invoice on a hash the wallet does not hold the preimage for, which is what lets an operator be paid only by paying somebody else first |
| [`nwcInvoice`](#thunder-bridge-nwc-function-nwcinvoice) | function | Mint an invoice on the connected wallet, decoded so the caller need not trust its word |
| [`NwcInvoice`](#thunder-bridge-nwc-interface-nwcinvoice) | interface | A minted invoice and everything needed to watch it |
| [`nwcPay`](#thunder-bridge-nwc-function-nwcpay) | function | Pay an invoice and keep the preimage the network handed back |
| [`NwcRailConfig`](#thunder-bridge-nwc-interface-nwcrailconfig) | interface | A Lightning rail minting on a wallet of your own over NIP-47, bound once per shop |
| [`nwcSettlement`](#thunder-bridge-nwc-function-nwcsettlement) | function | The preimage the wallet released for this hash, null while it has released none |
| [`NwcVerifyConfig`](#thunder-bridge-nwc-interface-nwcverifyconfig) | interface | The endpoint the gateway polls for an NWC payment, answering off your own wallet |
| [`nwcVerifyUrl`](#thunder-bridge-nwc-function-nwcverifyurl) | function | The URL to hand the gateway, with the payment hash sealed inside it |

### <a id="thunder-bridge-nwc-function-askwallet"></a>askWallet

```ts
async function askWallet(
  connection: NwcConnection,
  method: string,
  params: Record<string, unknown>,
  timeoutMs = DEFAULT_ASK_TIMEOUT_MS,
): Promise<Record<string, unknown>>
```

One NIP-47 call, for a method this SDK does not wrap. The wallet's own info
event lists what it will answer, and anything it refuses comes back as a
`SellerWalletError` whose `reason` says which kind of refusal it was

### <a id="thunder-bridge-nwc-function-nwcconnection"></a>nwcConnection

```ts
function nwcConnection(uri: string): NwcConnection
```

Read a `nostr+walletconnect://` URI. Refuses a relay that is not `wss`, for the
reason the gateway refuses a verify URL that is not https

### <a id="thunder-bridge-nwc-interface-nwcconnection"></a>NwcConnection

```ts
interface NwcConnection {
  /** The wallet service's public key, which is what its answers have to be signed by */
  walletPubkey: string;

  /** Where to reach it, tried in order until one answers */
  relays: string[];

  /** Our own private key on this connection, and the only thing that authorises it */
  secret: string;
}
```

A wallet reachable over NIP-47, as its `nostr+walletconnect://` URI describes it

### <a id="thunder-bridge-nwc-function-nwcholdinvoice"></a>nwcHoldInvoice

```ts
async function nwcHoldInvoice(
  connection: NwcConnection,
  held: {
    paymentHash: string;
    amountMsat: number;
    description: string;
    expirySecs: number;
    minCltvExpiryDelta?: number;
  },
  timeoutMs = DEFAULT_ASK_TIMEOUT_MS,
): Promise<NwcInvoice>
```

Mint a hold invoice on a hash the wallet does not hold the preimage for, which
is what lets an operator be paid only by paying somebody else first. The hash
has to come from the recipient's own invoice, and the invoice that comes back
is decoded rather than believed

### <a id="thunder-bridge-nwc-function-nwcinvoice"></a>nwcInvoice

```ts
async function nwcInvoice(
  connection: NwcConnection,
  amountMsat: number,
  description: string,
  timeoutMs = DEFAULT_ASK_TIMEOUT_MS,
): Promise<NwcInvoice>
```

Mint an invoice on the connected wallet, decoded so the caller need not trust its word

### <a id="thunder-bridge-nwc-interface-nwcinvoice"></a>NwcInvoice

```ts
interface NwcInvoice {
  bolt11: string;
  paymentHash: string;
  expiresAt: number;
}
```

A minted invoice and everything needed to watch it

### <a id="thunder-bridge-nwc-function-nwcpay"></a>nwcPay

```ts
async function nwcPay(
  connection: NwcConnection,
  bolt11: string,
  timeoutMs = PAY_TIMEOUT_MS,
): Promise<string>
```

Pay an invoice and keep the preimage the network handed back. Whoever pays
learns it, which is what makes delivery provable to a recipient publishing no
LUD-21 of their own. A preimage that does not hash to the invoice's own hash is
a lie rather than a receipt, so it throws instead of being passed on

### <a id="thunder-bridge-nwc-interface-nwcrailconfig"></a>NwcRailConfig

```ts
interface NwcRailConfig {
	connection: NwcConnection;
	amount?: ((order: Order) => Amount) | undefined;
	rate?: Ticker | undefined;
	verifyThrough: VerifyThrough;
	description?: ((order: Order) => string) | undefined;
	sealed?: { secret: string; data: (order: Order) => unknown; } | undefined;
	trigger?: string | undefined;
	replay?: number | undefined;
	webhookUrl?: string | undefined;
	name?: string | undefined;
}
```

A Lightning rail minting on a wallet of your own over NIP-47, bound once per shop

### <a id="thunder-bridge-nwc-function-nwcsettlement"></a>nwcSettlement

```ts
async function nwcSettlement(
  connection: NwcConnection,
  paymentHash: string,
  timeoutMs = DEFAULT_ASK_TIMEOUT_MS,
): Promise<string | null>
```

The preimage the wallet released for this hash, null while it has released
none. A preimage that does not hash to what was asked for is a lie rather than
an answer, so it throws instead of being passed on

### <a id="thunder-bridge-nwc-interface-nwcverifyconfig"></a>NwcVerifyConfig

```ts
interface NwcVerifyConfig {
  /** The wallet this endpoint speaks for. It never leaves this process */
  connection: NwcConnection;

  /** The secret the payment hash was sealed with, and nothing else uses it */
  secret: string;

  /** How often the gateway should ask, in seconds, sent as `Cache-Control: max-age`, `5` by default */
  pollEverySecs?: number;

  /** How long one `lookup_invoice` may take before the wallet counts as unreachable, `10_000` by default */
  askTimeoutMs?: number;
}
```

The endpoint the gateway polls for an NWC payment, answering off your own wallet

### <a id="thunder-bridge-nwc-function-nwcverifyurl"></a>nwcVerifyUrl

```ts
async function nwcVerifyUrl(
  endpoint: string,
  paymentHash: string,
  secret: string,
): Promise<string>
```

The URL to hand the gateway, with the payment hash sealed inside it. Point it at
wherever `serve.nwcVerify` is mounted

## `thunder-bridge/page`

| Export | Kind | What it is |
|---|---|---|
| [`decodeInvoice`](#thunder-bridge-page-function-decodeinvoice) | function | Read a BOLT11 invoice without trusting anyone for its contents, an undecodable string or a BOLT12 offer yields an invoice with every field null |
| [`Invoice`](#thunder-bridge-page-interface-invoice) | interface | What a BOLT11 invoice says about itself, every field null when it does not carry one |
| [`NostrReceipts`](#thunder-bridge-page-interface-nostrreceipts) | interface | Where a wallet leaves its receipts for you, all of it public |
| [`PrintedCode`](#thunder-bridge-page-interface-printedcode) | interface | What a printed QR says, all of it in the part of the link no server is sent |
| [`printedLink`](#thunder-bridge-page-function-printedlink) | function | The link to print, which never expires |
| [`PrintedPayment`](#thunder-bridge-page-interface-printedpayment) | interface | What a phone tells the shop, first before it is paid and then again with the preimage |
| [`PrintedPaymentOptions`](#thunder-bridge-page-interface-printedpaymentoptions) | interface | What your page brings to a printed payment |
| [`readPrintedLink`](#thunder-bridge-page-function-readprintedlink) | function | What the link in the address bar says, null when it is not a printed one |
| [`resumePrintedPayment`](#thunder-bridge-page-function-resumeprintedpayment) | function | Pick up a payment this phone left unfinished, for a payer who paid in a wallet app and opened the link again |
| [`SellerWalletError`](#thunder-bridge-page-class-sellerwalleterror) | class | Thrown when a wallet did not give an invoice that can be proved, `reason` says why |
| [`ShownInvoice`](#thunder-bridge-page-interface-showninvoice) | interface | The invoice a page shows and where its wallet answers for it |
| [`startPrintedPayment`](#thunder-bridge-page-function-startprintedpayment) | function | Pay a printed code from the payer's phone |
| [`Watched`](#thunder-bridge-page-type-watched) | type | How a watch ended |
| [`watchInvoice`](#thunder-bridge-page-function-watchinvoice) | function | Watch one invoice from the payer's page, by asking the recipient's own wallet every three seconds and proving what it answers |
| [`WatchOptions`](#thunder-bridge-page-interface-watchoptions) | interface | What a watch may use besides the wallet |

### <a id="thunder-bridge-page-function-decodeinvoice"></a>decodeInvoice

```ts
function decodeInvoice(bolt11: string): Invoice
```

Read a BOLT11 invoice without trusting anyone for its contents, an
undecodable string or a BOLT12 offer yields an invoice with every field null

### <a id="thunder-bridge-page-interface-invoice"></a>Invoice

```ts
interface Invoice {
	paymentHash: string | null;
	descriptionHash: string | null;
	amountMsat: number | null;
	issuedAt: number | null;
	expiresAt: number | null;
}
```

What a BOLT11 invoice says about itself, every field null when it does not carry one

### <a id="thunder-bridge-page-interface-nostrreceipts"></a>NostrReceipts

```ts
interface NostrReceipts {
  /** From `randomShopId`, it only names you and opens nothing */
  shopId: string;

  /** Three or more, as `wss` URLs, because relays drop and refuse receipts */
  relays: string[];
}
```

Where a wallet leaves its receipts for you, all of it public

### <a id="thunder-bridge-page-interface-printedcode"></a>PrintedCode

```ts
interface PrintedCode {
  /** The Lightning address the payer's phone asks for an invoice */
  lightningAddress: string;

  leastMsat: number;
  mostMsat: number;

  /** From `randomId`, because it tells you which label was paid and nobody else anything */
  id: string;

  /** Where the wallet leaves its receipt, null to ask for none */
  nostrReceipts: NostrReceipts | null;
}
```

What a printed QR says, all of it in the part of the link no server is sent

### <a id="thunder-bridge-page-function-printedlink"></a>printedLink

```ts
function printedLink(page: string, printed: PrintedCode): string
```

The link to print, which never expires. `page` is a static page of yours. Throws
[`SellerWalletError`](#thunder-bridge-page-class-sellerwalleterror) for an address or a range nobody could pay, and it does not ask the wallet

### <a id="thunder-bridge-page-interface-printedpayment"></a>PrintedPayment

```ts
interface PrintedPayment extends ShownInvoice {
  printedCodeId: string;
  nostrReceiptRequest: string | null;
  preimage: string | null;
}
```

What a phone tells the shop, first before it is paid and then again with the preimage

### <a id="thunder-bridge-page-interface-printedpaymentoptions"></a>PrintedPaymentOptions

```ts
interface PrintedPaymentOptions {
  /** Show the payer this invoice */
  show: (invoice: ShownInvoice) => void;

  /**
   * Send this to your shop, which hands it to `expectPrintedPayment` while
   * `preimage` is null and to `recordPrintedPayment` once it is not. Pass on what
   * `recordPrintedPayment` answered. `expectPrintedPayment` answers nothing, so say "recorded" for
   * it. The payment never waits for this, so the shop may be down
   */
  tellShop: (payment: PrintedPayment) => Promise<"recorded" | "refused" | "try-again">;

  /** Where an unfinished payment is remembered, `localStorage` by default */
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">;

  /** Abort it to stop watching */
  signal?: AbortSignal;
}
```

What your page brings to a printed payment

### <a id="thunder-bridge-page-function-readprintedlink"></a>readPrintedLink

```ts
function readPrintedLink(link: string): PrintedCode | null
```

What the link in the address bar says, null when it is not a printed one

### <a id="thunder-bridge-page-function-resumeprintedpayment"></a>resumePrintedPayment

```ts
async function resumePrintedPayment(
  printed: PrintedCode,
  options: PrintedPaymentOptions,
): Promise<Watched | null>
```

Pick up a payment this phone left unfinished, for a payer who paid in a wallet app
and opened the link again. Null when there is none, or when its invoice ran out over a
day ago and the wallet, asked once more, does not prove it paid

### <a id="thunder-bridge-page-class-sellerwalleterror"></a>SellerWalletError

```ts
class SellerWalletError extends Error
```

Thrown when a wallet did not give an invoice that can be proved, `reason` says why

| Member | What it does |
|---|---|
| <a id="thunder-bridge-page-class-sellerwalleterror-reason"></a>`readonly reason: WalletReason;` |  |

### <a id="thunder-bridge-page-interface-showninvoice"></a>ShownInvoice

```ts
interface ShownInvoice {
  bolt11: string;
  verifyUrl: string;
}
```

The invoice a page shows and where its wallet answers for it

### <a id="thunder-bridge-page-function-startprintedpayment"></a>startPrintedPayment

```ts
async function startPrintedPayment(
  printed: PrintedCode,
  amountMsat: number,
  options: PrintedPaymentOptions,
): Promise<Watched>
```

Pay a printed code from the payer's phone. The invoice comes from the
recipient's own wallet and is checked here, so the shop does not have to answer

### <a id="thunder-bridge-page-type-watched"></a>Watched

```ts
type Watched =
  | { state: "paid"; preimage: string | null }
  | { state: "expired" }
  | { state: "stopped" };
```

How a watch ended. The preimage is the proof to hand your shop, and it is null
when the shop itself said the order is paid

### <a id="thunder-bridge-page-function-watchinvoice"></a>watchInvoice

```ts
async function watchInvoice(
  invoice: ShownInvoice,
  options: WatchOptions = {},
): Promise<Watched>
```

Watch one invoice from the payer's page, by asking the recipient's own wallet
every three seconds and proving what it answers. A hidden page asks nothing, and
one that is shown again asks at once. A wallet that answers 429 is left alone for as long as
its `Retry-After` says, an hour at most, or for 6 to 30 seconds when it names no
time. An invoice is "expired" only once the wallet, or
your shop, still says it is unpaid after it ran out.

"paid" here is what the payer sees. Your shop decides on the preimage alone

### <a id="thunder-bridge-page-interface-watchoptions"></a>WatchOptions

```ts
interface WatchOptions {
  /**
   * Ask your shop whether this order is paid. It is used once the wallet gave
   * three answers in a row that this page could not read. Null says nobody knows yet
   */
  askShop?: () => Promise<boolean | null>;

  /** Abort it to stop watching */
  signal?: AbortSignal;
}
```

What a watch may use besides the wallet

## `thunder-bridge/shop`

| Export | Kind | What it is |
|---|---|---|
| [`InvoiceAnswer`](#thunder-bridge-shop-type-invoiceanswer) | type | What to show a payer who opened an order's page |
| [`InvoiceState`](#thunder-bridge-shop-type-invoicestate) | type | Where an invoice stands: `open` is still asked about, `settled` was paid, `written-off` was clearly unpaid an hour or more after it ran out, `unresolved` had no clear answer a day after it ran out and was reported to you |
| [`NostrReceipts`](#thunder-bridge-shop-interface-nostrreceipts) | interface | Where a wallet leaves its receipts for you, all of it public |
| [`plainFetch`](#thunder-bridge-shop-const-plainfetch) | const | Plain fetching, for a runtime that cannot pin a connection to the address the guard checked, such as Cloudflare Workers |
| [`PlainFetchNeededError`](#thunder-bridge-shop-class-plainfetchneedederror) | class | Thrown where a runtime has no way to pin a connection and nobody chose `plainFetch` |
| [`randomId`](#thunder-bridge-shop-function-randomid) | function | An id to print in place of a label, which says nothing to anybody but you |
| [`randomShopId`](#thunder-bridge-shop-function-randomshopid) | function | A `shopId` for `NostrReceipts`, made once |
| [`RelayCursor`](#thunder-bridge-shop-interface-relaycursor) | interface | How far a relay's receipts are read, newest first, all in unix seconds |
| [`Shop`](#thunder-bridge-shop-class-shop) | class | A shop that takes Lightning with nothing running: a few functions, a small database and a schedule |
| [`ShopAnswer`](#thunder-bridge-shop-type-shopanswer) | type | What came of a phone's proof |
| [`ShopConfig`](#thunder-bridge-shop-interface-shopconfig) | interface | What a shop needs, none of which can move money |
| [`ShopOrder`](#thunder-bridge-shop-interface-shoporder) | interface | One order as the shop's own storage holds it |
| [`ShopProblem`](#thunder-bridge-shop-type-shopproblem) | type | What a shop is told about and has to look at itself |
| [`ShopStore`](#thunder-bridge-shop-interface-shopstore) | interface | The storage a shop brings |
| [`StoredInvoice`](#thunder-bridge-shop-interface-storedinvoice) | interface | One invoice somebody was shown, for an order or for a printed code |

### <a id="thunder-bridge-shop-type-invoiceanswer"></a>InvoiceAnswer

```ts
type InvoiceAnswer =
  | { state: "payable"; invoice: ShownInvoice }
  | { state: "paid" }
  | { state: "try-again" }
  | { state: "no-such-order" };
```

What to show a payer who opened an order's page. `try-again` means there is no invoice to
show yet, so call `requestInvoice` again in a few seconds. A wallet that can never be used gives
it too, and the reason is only in the log. `no-such-order` means no order has this id

### <a id="thunder-bridge-shop-type-invoicestate"></a>InvoiceState

```ts
type InvoiceState = "open" | "settled" | "written-off" | "unresolved";
```

Where an invoice stands: `open` is still asked about, `settled` was paid, `written-off` was
clearly unpaid an hour or more after it ran out, `unresolved` had no clear answer a day after it
ran out and was reported to you

### <a id="thunder-bridge-shop-interface-nostrreceipts"></a>NostrReceipts

```ts
interface NostrReceipts {
  /** From `randomShopId`, it only names you and opens nothing */
  shopId: string;

  /** Three or more, as `wss` URLs, because relays drop and refuse receipts */
  relays: string[];
}
```

Where a wallet leaves its receipts for you, all of it public

### <a id="thunder-bridge-shop-const-plainfetch"></a>plainFetch

```ts
plainFetch: Send = (url, sent, signal) =>
  fetch(url, {
    headers: sent.headers ?? {},
    redirect: "manual",
    signal,
  })
```

Plain fetching, for a runtime that cannot pin a connection to the address the
guard checked, such as Cloudflare Workers. Pass it as `walletFetch`. Every hop is still
checked before it is followed. What you give up is the pin, so a name that starts
resolving to a private address between the check and the connection is not caught

### <a id="thunder-bridge-shop-class-plainfetchneedederror"></a>PlainFetchNeededError

```ts
class PlainFetchNeededError extends Error
```

Thrown where a runtime has no way to pin a connection and nobody chose [`plainFetch`](#thunder-bridge-shop-const-plainfetch)

### <a id="thunder-bridge-shop-function-randomid"></a>randomId

```ts
function randomId(): string
```

An id to print in place of a label, which says nothing to anybody but you

### <a id="thunder-bridge-shop-function-randomshopid"></a>randomShopId

```ts
function randomShopId(): string
```

A `shopId` for [`NostrReceipts`](#thunder-bridge-shop-interface-nostrreceipts), made once. Its private half is thrown away here,
because nothing ever has to be signed or read with it

### <a id="thunder-bridge-shop-interface-relaycursor"></a>RelayCursor

```ts
interface RelayCursor {
  /** Where the read under way stops */
  sinceSecs: number;

  /** Where it goes on, null when it reached the end */
  untilSecs: number | null;

  /** Where the read after it stops */
  nextSinceSecs: number;
}
```

How far a relay's receipts are read, newest first, all in unix seconds

### <a id="thunder-bridge-shop-class-shop"></a>Shop

```ts
class Shop
```

A shop that takes Lightning with nothing running: a few functions, a small database and a
schedule. It mints at the recipient's own wallet, marks an order paid on a
preimage alone, and finds the payments of closed pages in `reconcile`, which you call
once a minute

| Member | What it does |
|---|---|
| <a id="thunder-bridge-shop-class-shop-createorder"></a>`async createOrder(amount: Amount, reference: string): Promise<string>` | Create an order at a price you set, and get the id its page goes by |
| <a id="thunder-bridge-shop-class-shop-requestinvoice"></a>`async requestInvoice(orderId: string): Promise<InvoiceAnswer>` | The invoice to show for an order |
| <a id="thunder-bridge-shop-class-shop-askwhetherpaid"></a>`async askWhetherPaid(orderId: string): Promise<boolean \| null>` | Ask the wallet whether an order is paid when its page could not, and confirm it if so |
| <a id="thunder-bridge-shop-class-shop-confirmpayment"></a>`async confirmPayment(orderId: string, preimage: unknown): Promise<boolean>` | Confirm an order from the preimage its page got |
| <a id="thunder-bridge-shop-class-shop-expectprintedpayment"></a>`async expectPrintedPayment(said: unknown): Promise<void>` | Keep an invoice a phone is about to pay, so a page that never comes back is still found |
| <a id="thunder-bridge-shop-class-shop-recordprintedpayment"></a>`async recordPrintedPayment(said: unknown): Promise<ShopAnswer>` | Record a sale a phone proved |
| <a id="thunder-bridge-shop-class-shop-reconcile"></a>`async reconcile(): Promise<void>` | One scheduled run: deliver the paid orders not delivered yet, read the wallet's receipts, and ask the wallet about what is still unpaid after them |

### <a id="thunder-bridge-shop-type-shopanswer"></a>ShopAnswer

```ts
type ShopAnswer = "recorded" | "refused" | "try-again";
```

What came of a phone's proof. `try-again` means the wallet gave no clear answer, so send the
proof again

### <a id="thunder-bridge-shop-interface-shopconfig"></a>ShopConfig

```ts
interface ShopConfig {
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
  rangeForPrintedCode?: (id: string) => Range | null | Promise<Range | null>;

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
  walletFetch?: Send;
}
```

What a shop needs, none of which can move money

### <a id="thunder-bridge-shop-interface-shoporder"></a>ShopOrder

```ts
interface ShopOrder {
  /** Made by `createOrder`, impossible to guess, and the same on every delivery attempt */
  id: string;

  /** What you call this order yourself */
  reference: string;

  amountMsat: number;

  /** The payment hash of the invoice that paid it, null while it is unpaid */
  paidWithHash: string | null;
}
```

One order as the shop's own storage holds it

### <a id="thunder-bridge-shop-type-shopproblem"></a>ShopProblem

```ts
type ShopProblem =
  | { kind: "paid-twice"; order: ShopOrder; paymentHash: string }
  | { kind: "unresolved"; invoice: StoredInvoice };
```

What a shop is told about and has to look at itself. `paid-twice` is a second payment of an
order, through another invoice. `unresolved` is an invoice with no clear answer a day after it
ran out, or a paid one whose order your storage no longer holds

### <a id="thunder-bridge-shop-interface-shopstore"></a>ShopStore

```ts
interface ShopStore {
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
```

The storage a shop brings. Every method that answers true or false is one
conditional write, and it has to be: two requests arriving together are told
apart by which of them was answered true. A time is unix time in the unit its name ends with

### <a id="thunder-bridge-shop-interface-storedinvoice"></a>StoredInvoice

```ts
interface StoredInvoice {
	paymentHash: string;
	amountMsat: number;
	expiresAtSecs: number;
	orderId: string | null;
	printedCodeId: string | null;
	nostrReceiptRequest: string | null;
	state: InvoiceState;
	bolt11: string;
	verifyUrl: string;
}
```

One invoice somebody was shown, for an order or for a printed code. Its
`verifyUrl` is empty when only the wallet's receipt told of it
