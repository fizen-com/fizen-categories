// Transactions as the Fizen API gives them (GET /ais/{bank}/transactions), read into what the rules need: the other
// side's name without its address, its account number as an IBAN, the amount in grosze with a sign, and a card
// payment named by its merchant. The same reading Fizen's own apps do.

import { categorize, type Category, type CategoryContext, type TransactionInput } from "./categories.js";
import { cashDeposit, merchantFromTitle } from "./merchants.js";

/** One transaction from the Fizen API, the fields this package reads (docs.fizen.com). */
export type FizenApiTransaction = {
  category?: "CREDIT" | "DEBIT";
  type?: string;
  amount: string;
  title?: string;
  description?: string;
  sender?: { accountNumber?: string; nameAddress?: string };
  recipient?: { accountNumber?: string; nameAddress?: string };
};

/**
 * A party's name without the address banks write after it: "JAN KOWALSKI UL. ZIELONA 8 90-001 ŁÓDŹ" is
 * "JAN KOWALSKI", "JAN KOWALSKI POL [UL. ..." too. "Nieznany" (unknown) when there is no name.
 */
export const partyName = (nameAddress?: string) =>
  // Cut to a bank's longest name field first: the patterns below backtrack on a long run of spaces.
  (nameAddress ?? "")
    .slice(0, 300)
    .replace(/\s*[[(].*$/, "")
    .replace(/\s+\d{2}-\d{3}.*$/, "")
    .replace(/\s+(ul|al|os|pl|aleja|ulica|osiedle|plac)\.?\s.*$/i, "")
    // "UL.SULEJKOWSKA": the street word glued to the street (mBank CompanyNet).
    .replace(/\s+(ul|al|os)\.\p{L}.*$/iu, "")
    .replace(/\s+\S*\d.*$/, "")
    .replace(/[\s,;]+$/, "")
    .replace(/\s+(POL|PL)$/, "")
    .trim() || "Nieznany";

/** A Polish account number as an IBAN ("PL" and 26 digits); others as given, without spaces. */
export const toIban = (n: string) => {
  const s = n.replace(/[\s-]/g, "").toUpperCase();
  return /^\d{26}$/.test(s) ? `PL${s}` : s;
};

/** An amount as the API writes it ("123.45", "-12,30") in grosze. */
const toMinor = (value: string) => {
  const s = value.trim().replace(",", ".").replace(/^[-+]/, "");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) throw new Error(`fizen-categories: not an amount: ${value}`);
  const [whole, frac = ""] = s.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
};

/** A Fizen API transaction as the rules read it. `counterpartySource: "title"`: the name came from a card payment's title. */
export const fromFizenTransaction = (t: FizenApiTransaction): TransactionInput & { counterpartySource?: "title" } => {
  const debit = t.category === "DEBIT" || (!t.category && t.amount.trim().startsWith("-"));
  const minor = toMinor(t.amount);
  const other = debit ? t.recipient : t.sender;
  const tx: TransactionInput = {
    counterparty: partyName(other?.nameAddress),
    ...(other?.accountNumber ? { counterpartyIban: toIban(other.accountNumber) } : {}),
    // The first text given: a bank may send an empty title beside the description.
    title: t.title?.trim() || t.description?.trim() || (t.title == null && t.description == null ? (t.type ?? "") : ""),
    amount: { minor: debit ? -minor : minor },
  };
  // A card payment: no counterparty and no account, but the title names the merchant. A cash deposit names the machine.
  const cash = tx.counterparty === "Nieznany" ? cashDeposit(tx.title) : undefined;
  const merchant = cash ?? (tx.counterparty === "Nieznany" && !tx.counterpartyIban ? merchantFromTitle(tx.title) : undefined);
  return merchant ? { ...tx, counterparty: merchant, counterpartySource: "title" } : tx;
};

/** The category of a Fizen API transaction, read as above. */
export const categorizeFizenTransaction = (t: FizenApiTransaction, ctx?: CategoryContext): Category => categorize(fromFizenTransaction(t), ctx);
