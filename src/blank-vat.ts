// Split payments (MPP) whose operations a bank sends with nothing in them. Bank Millennium (22.11.2026, a sole trader's
// account on the bank's regular service): no title, no counterparty and no account number for every month's three
// operations: the customer's payment, the bank moving its VAT part to the VAT account the same day, and that VAT coming
// back some days later (once in two parts). Read one by one they look like "Nieznany", "other" and "income", and the
// moves inflate income and spending. Another app reading the same account shows "Przeksięgowanie VAT-Przelew d..." with
// the VAT account on the other side, so the bank has it; until it sends it, the moves are known by their amounts.
// Only operations with nothing in them are touched.

/** What these rules read of a transaction, and what they set. */
export type BlankVatTransaction = {
  id: string;
  accountId: string;
  bookedAt: string;
  title: string;
  counterparty: string;
  counterpartyIban?: string;
  amount: { minor: number; currency: string };
  category?: string;
  /** Set when the user chose the category: such a transaction is left as it is. */
  categoryBy?: string;
  vat?: boolean;
  vatFor?: string;
  counterpartySource?: string;
};

/** VAT rates in Poland: the VAT part of a gross amount at each. */
const RATES = [23, 8, 5];
const vatPart = (gross: number, rate: number) => Math.round((gross * rate) / (100 + rate));

/** An operation the bank gave nothing for: no title, no name, no account number. */
export const isBlank = (t: Pick<BlankVatTransaction, "title" | "counterparty" | "counterpartyIban">) => !t.title.trim() && t.counterparty === "Nieznany" && !t.counterpartyIban;

/** What the page shows for a split payment's payment whose payer the bank did not give. */
export const MPP_PAYMENT = "Wpłata w podzielonej płatności (MPP)";
export const VAT_ACCOUNT = "Rachunek VAT";

/**
 * The VAT moves among a company's operations that came with nothing in them, read from the amounts:
 * 1. the same day on two of the company's accounts, the same amount out of one and into the other: a move between them;
 * 2. money out the VAT part (23, 8 or 5%) of money in on the same account the same day: the bank moving the payment's
 *    VAT to the VAT account (`vatFor` names the payment, so the page shows them as one row);
 * 3. money in, within two months of a VAT move out of the same account, up to what of it has not come back: the VAT
 *    coming back (in one part or more: 0,04 and the rest, 2026).
 * A move is out of the sums ("own_transfer", `vat`); the payment stays income. The user's own choices come on top.
 * On a person's account (a sole trader on the bank's regular service) the payment must be blank as well.
 */
export const blankVatMoves = <T extends BlankVatTransaction>(txs: T[], vatAccounts: Set<string>, business: boolean): T[] => {
  if (!txs.some(isBlank)) return txs;
  const out = [...txs];
  const done = new Set<number>();
  const move = (i: number, extra?: Partial<BlankVatTransaction>) => {
    out[i] = { ...out[i], category: "own_transfer", vat: true, counterparty: VAT_ACCOUNT, counterpartySource: "bank", ...extra };
    done.add(i);
  };
  const blank = (i: number) => !done.has(i) && !out[i].categoryBy && isBlank(out[i]);
  const order = out.map((_, i) => i).sort((a, b) => out[a].bookedAt.localeCompare(out[b].bookedAt) || a - b);

  // 1. Between two of the company's accounts the same day (the VAT account linked too).
  for (const i of order) {
    if (!blank(i)) continue;
    const t = out[i];
    const j = order.find((k) => k !== i && !done.has(k) && out[k].accountId !== t.accountId && out[k].bookedAt === t.bookedAt && out[k].amount.currency === t.amount.currency && out[k].amount.minor === -t.amount.minor && (isBlank(out[k]) || vatAccounts.has(out[k].accountId) || vatAccounts.has(t.accountId)));
    if (j === undefined || !(vatAccounts.has(t.accountId) || vatAccounts.has(out[j].accountId))) continue;
    move(i);
    if (isBlank(out[j]) && !out[j].categoryBy) move(j);
  }

  // 2. The payment's VAT part moved to the VAT account the same day.
  const paid = new Set<number>();
  for (const i of order) {
    if (!blank(i) || out[i].amount.minor >= 0) continue;
    const t = out[i];
    const vat = -t.amount.minor;
    const j = order.find(
      (k) =>
        !paid.has(k) &&
        !done.has(k) &&
        out[k].accountId === t.accountId &&
        out[k].bookedAt === t.bookedAt &&
        out[k].amount.currency === t.amount.currency &&
        out[k].amount.minor > vat &&
        (business || isBlank(out[k])) &&
        RATES.some((r) => Math.abs(vatPart(out[k].amount.minor, r) - vat) <= 1),
    );
    if (j === undefined) continue;
    paid.add(j);
    move(i, { vatFor: out[j].id });
    if (isBlank(out[j]) && !out[j].categoryBy) out[j] = { ...out[j], counterparty: MPP_PAYMENT, counterpartySource: "bank" };
  }

  // 3. The VAT coming back from the VAT account: within two months of a move out of the same account, at most what of
  // it is still to come back; a part that is exactly what is left goes first to that move.
  const left = new Map<number, number>();
  for (const i of order) if (out[i].vat && out[i].amount.minor < 0) left.set(i, -out[i].amount.minor);
  const days = (a: string, b: string) => (Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000;
  for (const i of order) {
    if (!blank(i) || paid.has(i) || out[i].amount.minor <= 0) continue;
    const t = out[i];
    const open = order.filter((x) => (left.get(x) ?? 0) >= t.amount.minor && out[x].accountId === t.accountId && out[x].amount.currency === t.amount.currency && days(out[x].bookedAt, t.bookedAt) >= 0 && days(out[x].bookedAt, t.bookedAt) <= 62);
    const k = open.find((x) => left.get(x) === t.amount.minor) ?? open[0];
    if (k === undefined) continue;
    left.set(k, left.get(k)! - t.amount.minor);
    move(i);
  }
  return out;
};
