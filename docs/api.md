# The whole surface

Generated from the TSDoc on each export by [`tools/api-reference.ts`](../tools/api-reference.ts).
Change the comment in the source, never this file. Run `bun tools/api-reference.ts` after
changing an export or its comment, and CI refuses a diff.

## `thunder-bridge`

| Export | Kind | What it is |
|---|---|---|
| [`Amount`](#thunder-bridge-type-amount) | type | What a payment is worth |
| [`AmountError`](#thunder-bridge-class-amounterror) | class | Thrown when an amount cannot be held exactly |
| [`AmountFault`](#thunder-bridge-type-amountfault) | type | Why an amount was refused |
| [`AmountRange`](#thunder-bridge-interface-amountrange) | interface | What a printed code may be paid with |
| [`decodeInvoice`](#thunder-bridge-function-decodeinvoice) | function | Read a BOLT11 invoice without trusting anyone for its contents, an undecodable string or a BOLT12 offer yields an invoice with every field null |
| [`fiat`](#thunder-bridge-function-fiat) | function | A price named in fiat, converted when `Shop` creates the order or `invoiceFrom` mints |
| [`FiatOptions`](#thunder-bridge-interface-fiatoptions) | interface | How a fiat price is turned into millisatoshi |
| [`Invoice`](#thunder-bridge-interface-invoice) | interface | What a BOLT11 invoice says about itself, a field is null when the invoice does not carry it |
| [`invoiceFrom`](#thunder-bridge-function-invoicefrom) | function | An invoice from the first address on the list that will issue one, with the URL its wallet answers "was it paid" at |
| [`msat`](#thunder-bridge-function-msat) | function | An exact number of millisatoshi, for a price already in the smallest unit |
| [`Msat`](#thunder-bridge-type-msat) | type | A whole number of millisatoshi that came from `sats`, `msat` or `fiat`, and could not have come from anywhere else |
| [`NoWalletAvailableError`](#thunder-bridge-class-nowalletavailableerror) | class | Thrown when no wallet on your list could issue a provable invoice, `wallets` says why each refused |
| [`plainFetch`](#thunder-bridge-const-plainfetch) | const | Plain fetching, for a runtime that cannot pin a connection to the address the guard checked, such as Cloudflare Workers |
| [`PlainFetchNeededError`](#thunder-bridge-class-plainfetchneedederror) | class | Thrown where a runtime has no way to pin a connection and nobody chose `plainFetch` |
| [`preimageMatchesHash`](#thunder-bridge-function-preimagematcheshash) | function | True when `preimage` is the secret behind `paymentHash` |
| [`Resolved`](#thunder-bridge-type-resolved) | type | An invoice a lightning address issued, `expiresAtSecs` is in unix seconds |
| [`sats`](#thunder-bridge-function-sats) | function | A whole number of satoshi, so `sats(21)` is 21000 millisatoshi |
| [`WalletFailure`](#thunder-bridge-type-walletfailure) | type | One wallet on the list that could not be used, and the reason it could not |
| [`WalletFetch`](#thunder-bridge-type-walletfetch) | type | Sends one GET to a wallet |
| [`WalletReason`](#thunder-bridge-type-walletreason) | type | Why a wallet gave no invoice that can be used |

### <a id="thunder-bridge-type-amount"></a>Amount

```ts
type Amount = Msat | (() => Msat | Promise<Msat>);
```

What a payment is worth. A [`Msat`](#thunder-bridge-type-msat) is a price known now, and a function is one
worked out when `Shop` creates the order or [`invoiceFrom`](#thunder-bridge-function-invoicefrom) mints, as a fiat price is.

Build one with [`sats`](#thunder-bridge-function-sats), [`msat`](#thunder-bridge-function-msat) or [`fiat`](#thunder-bridge-function-fiat)

### <a id="thunder-bridge-class-amounterror"></a>AmountError

```ts
class AmountError extends Error
```

Thrown when an amount cannot be held exactly. [`sats`](#thunder-bridge-function-sats), [`msat`](#thunder-bridge-function-msat) and a [`fiat`](#thunder-bridge-function-fiat) price given as a
string throw it instead of rounding what you gave. A [`fiat`](#thunder-bridge-function-fiat) price given as a number is
rounded to the currency's minor unit

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-amounterror-is"></a>`static is(failure: unknown): failure is AmountError` | Whether a failure is one of these, without asking whether it is this exact class. Every entry point carries its own copy of the class, so a price refused inside `thunder-bridge/price` is not `instanceof` the [`AmountError`](#thunder-bridge-class-amounterror) imported from `thunder-bridge`. The name and the code are the same in every copy, so this holds where `instanceof` does not |
| <a id="thunder-bridge-class-amounterror-code"></a>`readonly code: AmountFault;` |  |

### <a id="thunder-bridge-type-amountfault"></a>AmountFault

```ts
type AmountFault =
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
```

Why an amount was refused. A code rather than a message, because a caller can
only recover from a failure it can name and a message is free to be reworded

### <a id="thunder-bridge-interface-amountrange"></a>AmountRange

```ts
interface AmountRange {
  least: Amount;
  most: Amount;
}
```

What a printed code may be paid with. Both ends are asked each time a payment is
checked, so a fiat range moves with the rate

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

A price named in fiat, converted when `Shop` creates the order or [`invoiceFrom`](#thunder-bridge-function-invoicefrom) mints.

`currency` is one `decimalsOf` knows. The default rate also needs two exchanges that quote it,
which in December 2026 held for CZK, EUR, GBP, JPY and USD. Pass a `rate` for any other.

Name it as a string and it is read digit by digit, exactly. Name it as a
number and it is rounded to the currency's ISO 4217 minor unit, because
binary floating point cannot hold 4.99 and a payment library that pretends
otherwise moves the wrong amount.

The default rate is held for 60 seconds, but only in the value this returns. To share it between
prices, pass one `medianOf()` from `thunder-bridge/price` as `rate`. Without it each call of
[`fiat`](#thunder-bridge-function-fiat) asks four exchanges.

The answer is rounded up to a whole satoshi, because a wallet issues an
invoice in satoshi and refuses a fraction of one. Up rather than down, so the
rounding is never the shop's loss. `msatFor` is the raw conversion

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
   * What you add over the rate, in basis points, none by default. The rate moves
   * while an order waits to be paid, so a shop pricing in fiat carries that volatility
   * whether or not it charges for it
   */
  spreadBps?: number;
}
```

How a fiat price is turned into millisatoshi

### <a id="thunder-bridge-interface-invoice"></a>Invoice

```ts
interface Invoice {
	paymentHash: string | null;
	descriptionHash: string | null;
	amountMsat: number | null;
	issuedAtSecs: number | null;
	expiresAtSecs: number | null;
}
```

What a BOLT11 invoice says about itself, a field is null when the invoice does not carry it.
`issuedAtSecs` and `expiresAtSecs` are unix seconds, and an invoice that names no expiry runs out an
hour after it was issued, as BOLT11 says

### <a id="thunder-bridge-function-invoicefrom"></a>invoiceFrom

```ts
async function invoiceFrom(
  lightningAddresses: string | string[],
  amount: Amount,
  walletFetch: WalletFetch = pinnedToTheAddressWeVerified,
): Promise<Resolved>
```

An invoice from the first address on the list that will issue one, with the URL its wallet
answers "was it paid" at. It is checked to be for this amount and to commit to the metadata
of its address. `Shop` also asks that URL before it shows an invoice, this does not.

Server side: it resolves hostnames and refuses a private one, which no browser can
do. Throws [`NoWalletAvailableError`](#thunder-bridge-class-nowalletavailableerror) when no address on the list would serve. The whole list
gets 30 seconds, and an address it did not get to is missing from `wallets`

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
class NoWalletAvailableError extends Error
```

Thrown when no wallet on your list could issue a provable invoice, `wallets` says why each refused

| Member | What it does |
|---|---|
| <a id="thunder-bridge-class-nowalletavailableerror-wallets"></a>`readonly wallets: WalletFailure[];` |  |

### <a id="thunder-bridge-const-plainfetch"></a>plainFetch

```ts
plainFetch: WalletFetch = (url, sent, signal) =>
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

### <a id="thunder-bridge-type-resolved"></a>Resolved

```ts
type Resolved = {
	address: string;
	bolt11: string;
	verifyUrl: string;
	paymentHash: string;
	expiresAtSecs: number;
};
```

An invoice a lightning address issued, `expiresAtSecs` is in unix seconds

### <a id="thunder-bridge-function-sats"></a>sats

```ts
function sats(whole: number): Msat
```

A whole number of satoshi, so `sats(21)` is 21000 millisatoshi

### <a id="thunder-bridge-type-walletfailure"></a>WalletFailure

```ts
type WalletFailure = { address: string; reason: WalletReason };
```

One wallet on the list that could not be used, and the reason it could not

### <a id="thunder-bridge-type-walletfetch"></a>WalletFetch

```ts
type WalletFetch = (
	url: string,
	sent: Sent,
	signal: AbortSignal,
	at: readonly Verified[],
) => Promise<Response>;
```

Sends one GET to a wallet. Return a redirect as it came and never follow it, because every
hop is checked before the next request. `sent.headers` holds the headers to send and `signal`
ends the request. `at` holds the addresses that were checked, each an `address` and a `family`
of 4 or 6. Connect to one of them, or the name is resolved again and nobody checks the result

### <a id="thunder-bridge-type-walletreason"></a>WalletReason

```ts
type WalletReason =
	/** Not a Lightning address on a public host */
	| "address-unusable"
	/**
	 * No answer, an error, an answer of another shape than LUD-06 asks for, or a host that
	 * resolves to a private address
	 */
	| "unreachable"
	/** The wallet, or the printed code, does not take this amount */
	| "amount-not-accepted"
	/**
	 * Nobody could prove a payment there. The metadata does not name the address, the wallet is
	 * known to keep the preimage, or its LUD-21 `verify` address is missing, on another origin or
	 * about another invoice
	 */
	| "cannot-prove-delivery"
	/** The invoice cannot be decoded, is for another amount, does not commit to what was asked, or is not unpaid */
	| "invoice-refused";
```

Why a wallet gave no invoice that can be used

## `thunder-bridge/qr`

| Export | Kind | What it is |
|---|---|---|
| [`invoiceToDataUrl`](#thunder-bridge-qr-function-invoicetodataurl) | function | SVG data URL for an `<img>` `src` |
| [`invoiceToSvg`](#thunder-bridge-qr-function-invoicetosvg) | function | Render a BOLT11 invoice or a lightning address as an SVG QR code |
| [`lnurlEndpointToDataUrl`](#thunder-bridge-qr-function-lnurlendpointtodataurl) | function | SVG data URL of the endpoint's QR, for an `<img>` `src` |
| [`lnurlEndpointToSvg`](#thunder-bridge-qr-function-lnurlendpointtosvg) | function | Render the URL of an LNURL-pay endpoint as the QR a payer scans |
| [`QrOptions`](#thunder-bridge-qr-interface-qroptions) | interface | How the QR is drawn, which is the only thing about it worth configuring |
| [`qrToDataUrl`](#thunder-bridge-qr-function-qrtodataurl) | function | SVG data URL of any text's QR, for an `<img>` `src` |
| [`qrToSvg`](#thunder-bridge-qr-function-qrtosvg) | function | Render any text as an SVG QR code, exactly as it was given |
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

Render the URL of an LNURL-pay endpoint as the QR a payer scans. It does the bech32
itself, so do not hand it the output of [`toLnurl`](#thunder-bridge-qr-function-tolnurl). This package serves no endpoint. The
one of `you@wallet.example` is `https://wallet.example/.well-known/lnurlp/you`.

Nothing is minted and nothing expires, so this is the code a tip jar prints
once and an overlay shows all stream

### <a id="thunder-bridge-qr-interface-qroptions"></a>QrOptions

```ts
interface QrOptions {
  /** SVG width and height in pixels, defaults to 256 */
  size?: number;
  /** Dark module color as hex, `rgb()`, `rgba()` or a name, `#000` by default. Others throw */
  color?: string;
}
```

How the QR is drawn, which is the only thing about it worth configuring

### <a id="thunder-bridge-qr-function-qrtodataurl"></a>qrToDataUrl

```ts
function qrToDataUrl(payload: string, options?: QrOptions): string
```

SVG data URL of any text's QR, for an `<img>` `src`

### <a id="thunder-bridge-qr-function-qrtosvg"></a>qrToSvg

```ts
function qrToSvg(payload: string, options?: QrOptions): string
```

Render any text as an SVG QR code, exactly as it was given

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
| [`AmountError`](#thunder-bridge-price-class-amounterror) | class | Thrown when an amount cannot be held exactly |
| [`AmountFault`](#thunder-bridge-price-type-amountfault) | type | Why an amount was refused |
| [`bitstamp`](#thunder-bridge-price-function-bitstamp) | function | Bitstamp, CASP authorised by the CSSF in Luxembourg |
| [`coinbase`](#thunder-bridge-price-function-coinbase) | function | Coinbase, CASP authorised in Luxembourg |
| [`coinmate`](#thunder-bridge-price-function-coinmate) | function | Coinmate, on the ESMA CASP register, Czech and the one with a real BTC/CZK book |
| [`decimalsOf`](#thunder-bridge-price-function-decimalsof) | function | How many digits ISO 4217 gives the currency's minor unit, so 2 for a crown and a euro, 0 for a yen and 3 for a dinar |
| [`kraken`](#thunder-bridge-price-function-kraken) | function | Kraken, CASP authorised by the Central Bank of Ireland |
| [`medianOf`](#thunder-bridge-price-function-medianof) | function | Ask several venues and take the middle answer, refusing the lot when they disagree too much |
| [`MedianOptions`](#thunder-bridge-price-interface-medianoptions) | interface | How many venues have to agree, how far apart they may be, and how long an answer is held |
| [`minorUnitsPerMajor`](#thunder-bridge-price-function-minorunitspermajor) | function | The scale that minor unit implies, so 100 for a crown, 1 for a yen, 1000 for a dinar |
| [`msatFor`](#thunder-bridge-price-function-msatfor) | function | What to ask for over Lightning for a price named in fiat, in millisatoshi |
| [`Ticker`](#thunder-bridge-price-type-ticker) | type | How many minor units of `currency` one bitcoin costs at one venue, so 134883815 is 1,348,838.15 CZK |

### <a id="thunder-bridge-price-class-amounterror"></a>AmountError

```ts
class AmountError extends Error
```

Thrown when an amount cannot be held exactly. `sats`, `msat` and a `fiat` price given as a
string throw it instead of rounding what you gave. A `fiat` price given as a number is
rounded to the currency's minor unit

| Member | What it does |
|---|---|
| <a id="thunder-bridge-price-class-amounterror-is"></a>`static is(failure: unknown): failure is AmountError` | Whether a failure is one of these, without asking whether it is this exact class. Every entry point carries its own copy of the class, so a price refused inside `thunder-bridge/price` is not `instanceof` the [`AmountError`](#thunder-bridge-price-class-amounterror) imported from `thunder-bridge`. The name and the code are the same in every copy, so this holds where `instanceof` does not |
| <a id="thunder-bridge-price-class-amounterror-code"></a>`readonly code: AmountFault;` |  |

### <a id="thunder-bridge-price-type-amountfault"></a>AmountFault

```ts
type AmountFault =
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
```

Why an amount was refused. A code rather than a message, because a caller can
only recover from a failure it can name and a message is free to be reworded

### <a id="thunder-bridge-price-function-bitstamp"></a>bitstamp

```ts
function bitstamp(baseUrl = "https://www.bitstamp.net"): Ticker
```

Bitstamp, CASP authorised by the CSSF in Luxembourg. Quotes EUR, GBP and USD, no CZK.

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

### <a id="thunder-bridge-price-function-decimalsof"></a>decimalsOf

```ts
function decimalsOf(currency: string): number
```

How many digits ISO 4217 gives the currency's minor unit, so 2 for a crown and a
euro, 0 for a yen and 3 for a dinar.

It knows BHD, BIF, CLP, CZK, DJF, EUR, GBP, ISK, IQD, JOD, JPY, KRW, KWD, LYD, OMR, PLN,
PYG, RWF, TND, UGX, USD, VND, VUV, XAF, XOF and XPF. Any other code throws an [`AmountError`](#thunder-bridge-price-class-amounterror),
because a guess of two would turn 1000 yen into 10.

### <a id="thunder-bridge-price-function-kraken"></a>kraken

```ts
function kraken(baseUrl = "https://api.kraken.com"): Ticker
```

Kraken, CASP authorised by the Central Bank of Ireland. Quotes EUR, GBP, JPY and USD, no CZK

### <a id="thunder-bridge-price-function-medianof"></a>medianOf

```ts
function medianOf(
  tickers: Ticker[] = [coinbase(), kraken(), bitstamp(), coinmate()],
  options: MedianOptions = {},
): Ticker
```

Ask several venues and take the middle answer, refusing the lot when they
disagree too much.

The default is [`coinbase`](#thunder-bridge-price-function-coinbase), [`kraken`](#thunder-bridge-price-function-kraken), [`bitstamp`](#thunder-bridge-price-function-bitstamp) and [`coinmate`](#thunder-bridge-price-function-coinmate). Pass your own list to
replace them, and set `minVenues` to 1 when it holds a single one, because two have to
answer by default. A venue that does not quote the currency is skipped rather
than fatal, which for CZK leaves Coinbase and Coinmate.

With three answers or more, one stuck venue hardly moves the middle. With two, as for CZK,
the middle is their mean and moves by half the error.

### <a id="thunder-bridge-price-interface-medianoptions"></a>MedianOptions

```ts
interface MedianOptions {
  /**
   * How many venues have to answer before a price is usable, 2 by default, because one
   * venue is a number nobody checked
   */
  minVenues?: number;

  /**
   * Refuse the lot when the cheapest and dearest answers are further apart than
   * this many basis points, 200 by default. Venues normally sit inside 50, so a wider
   * spread means one of them is broken or stale rather than that the market moved
   */
  maxSpreadBps?: number;

  /** How long the last answer is held per currency, 60 seconds by default */
  holdForSecs?: number;
}
```

How many venues have to agree, how far apart they may be, and how long an answer is held

### <a id="thunder-bridge-price-function-minorunitspermajor"></a>minorUnitsPerMajor

```ts
function minorUnitsPerMajor(currency: string): number
```

The scale that minor unit implies, so 100 for a crown, 1 for a yen, 1000 for a dinar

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

`spreadBps` is what you add over the rate, in basis points, none by default

### <a id="thunder-bridge-price-type-ticker"></a>Ticker

```ts
type Ticker = (currency: string) => Promise<number>;
```

How many minor units of `currency` one bitcoin costs at one venue, so 134883815
is 1,348,838.15 CZK. Throws when that venue does not quote that currency, which
is a normal answer rather than a fault: Kraken and Bitstamp have no CZK pair

This is the plugin seam for prices. Another venue is another function of this
shape

## `thunder-bridge/page`

| Export | Kind | What it is |
|---|---|---|
| [`decodeInvoice`](#thunder-bridge-page-function-decodeinvoice) | function | Read a BOLT11 invoice without trusting anyone for its contents, an undecodable string or a BOLT12 offer yields an invoice with every field null |
| [`Invoice`](#thunder-bridge-page-interface-invoice) | interface | What a BOLT11 invoice says about itself, a field is null when the invoice does not carry it |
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
	issuedAtSecs: number | null;
	expiresAtSecs: number | null;
}
```

What a BOLT11 invoice says about itself, a field is null when the invoice does not carry it.
`issuedAtSecs` and `expiresAtSecs` are unix seconds, and an invoice that names no expiry runs out an
hour after it was issued, as BOLT11 says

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
plainFetch: WalletFetch = (url, sent, signal) =>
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
| <a id="thunder-bridge-shop-class-shop-requestinvoice"></a>`async requestInvoice(orderId: string): Promise<InvoiceAnswer>` | The invoice to show for an order. An invoice that can still be paid is shown again, and another is minted only once the wallet said every earlier one is unpaid |
| <a id="thunder-bridge-shop-class-shop-askwhetherpaid"></a>`async askWhetherPaid(orderId: string): Promise<boolean \| null>` | Ask the wallet whether an order is paid when its page could not, and confirm it if so. However often it is called, one order costs the wallet one question every three seconds. Null when the wallet gave no clear answer or was asked less than three seconds ago, so nobody knows yet. False for an order that does not exist |
| <a id="thunder-bridge-shop-class-shop-confirmpayment"></a>`async confirmPayment(orderId: string, preimage: unknown): Promise<boolean>` | Confirm an order from the preimage its page got. True when it belongs to an invoice of this order, also when it is sent again. Only a preimage ever confirms an order |
| <a id="thunder-bridge-shop-class-shop-expectprintedpayment"></a>`async expectPrintedPayment(said: unknown): Promise<void>` | Keep an invoice a phone is about to pay, so a page that never comes back is still found |
| <a id="thunder-bridge-shop-class-shop-recordprintedpayment"></a>`async recordPrintedPayment(said: unknown): Promise<ShopAnswer>` | Record a sale a phone proved. It is a report and delivers nothing, because the phone asked for the invoice: your wallet has the last word on it |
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
	/** Unix seconds */
	expiresAtSecs: number;
	/** The order it was minted for, null when a payer's phone asked for it */
	orderId: string | null;
	/** The id of the printed code it was asked for under, null when it belongs to an order */
	printedCodeId: string | null;
	nostrReceiptRequest: string | null;
	state: InvoiceState;
	bolt11: string;
	verifyUrl: string;
}
```

One invoice somebody was shown, for an order or for a printed code. Its
`verifyUrl` is empty when only the wallet's receipt told of it
