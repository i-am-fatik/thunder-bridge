import {
  decodeInvoice,
  type PrintedCode,
  type PrintedPayment,
  readPrintedLink,
  resumePrintedPayment,
  type ShownInvoice,
  startPrintedPayment,
  watchInvoice,
} from "thunder-bridge/page";
import { invoiceToSvg } from "thunder-bridge/qr";

const NOT_KNOWN_YET = 202;
const TRY_AGAIN_MS = 3000;
const MSAT_PER_SAT = 1000;

const at = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function say(text: string) {
  at("standing").textContent = text;
}

function askTheWallet() {
  at("menu").hidden = true;
  say("Asking the wallet for an invoice");
}

function show({ bolt11 }: ShownInvoice, purpose: string) {
  const sats = Number(decodeInvoice(bolt11).amountMsat) / MSAT_PER_SAT;
  at("what").textContent = `${sats} sats ${purpose}`;
  at("qr").innerHTML = invoiceToSvg(bolt11);
  at<HTMLAnchorElement>("wallet").href = `lightning:${bolt11}`;
  at("invoice").hidden = false;
  say("Waiting for the payment");
}

function close(text: string) {
  at("invoice").hidden = true;
  say(text);
}

async function post(path: string, body: unknown = {}) {
  const answer = await fetch(path, {
    method: "POST",
    keepalive: true,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  return answer.json();
}

async function buy(product: string) {
  askTheWallet();
  const { id } = await post("/orders", { product });
  history.replaceState(null, "", `?order=${id}`);
  await payOrder(id);
}

async function payOrder(id: string): Promise<void> {
  askTheWallet();
  const payable = await post(`/orders/${id}/invoice`).catch(() => ({ state: "try-again" }));
  if (payable.state === "paid") {
    return close("Paid, thank you");
  }
  if (payable.state === "no-such-order") {
    return close("There is no such order");
  }
  if (payable.state === "try-again") {
    close("There is no invoice yet, trying again");
    await new Promise((waited) => setTimeout(waited, TRY_AGAIN_MS));
    return payOrder(id);
  }

  show(payable.invoice, `for ${payable.what}`);
  const watched = await watchInvoice(payable.invoice, {
    askShop: async () => {
      const answer = await fetch(`/orders/${id}`);
      return answer.status === NOT_KNOWN_YET ? null : (await answer.json()).paid;
    },
  });
  if (watched.state === "expired") {
    close("This invoice ran out, asking for another");
    await new Promise((waited) => setTimeout(waited, TRY_AGAIN_MS));
    return payOrder(id);
  }
  close("Paid, thank you");
  if (watched.state === "paid" && watched.preimage !== null) {
    await post(`/orders/${id}/confirm`, { preimage: watched.preimage }).catch(() => {});
  }
}

async function payTable(printed: PrintedCode) {
  at("menu").hidden = true;
  const options = {
    show: (invoice: ShownInvoice) => show(invoice, `to ${printed.lightningAddress}`),
    tellShop: async (payment: PrintedPayment) => (await post("/phone", payment)).answer,
  };
  const ended = ({ state }: { state: string }) =>
    close(state === "paid" ? "Paid, thank you" : "This invoice ran out, scan the code again");

  const left = await resumePrintedPayment(printed, options);
  if (left !== null) {
    return ended(left);
  }
  const amount = at<HTMLInputElement>("amount");
  amount.min = String(Math.ceil(printed.leastMsat / MSAT_PER_SAT));
  amount.max = String(Math.floor(printed.mostMsat / MSAT_PER_SAT));
  amount.value = amount.min;
  amount.readOnly = amount.min === amount.max;
  at("table").hidden = false;
  at<HTMLFormElement>("table").onsubmit = async (submitted) => {
    submitted.preventDefault();
    at("table").hidden = true;
    askTheWallet();
    try {
      ended(await startPrintedPayment(printed, amount.valueAsNumber * MSAT_PER_SAT, options));
    } catch {
      at("table").hidden = false;
      close("The wallet gave no invoice that can be checked, try again");
    }
  };
}

const printed = readPrintedLink(location.href);
const order = new URLSearchParams(location.search).get("order");
if (printed !== null) {
  void payTable(printed);
} else if (order !== null) {
  void payOrder(order);
} else {
  at("buy").onclick = () =>
    buy("coffee").catch(() => {
      at("menu").hidden = false;
      say("The shop does not answer, try again");
    });
}
