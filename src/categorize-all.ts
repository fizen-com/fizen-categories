// A whole list of transactions categorized the way Fizen's own apps do it, with what one transaction alone cannot
// tell: which accounts are the user's (moves between them are neither income nor spending), which is a company's VAT
// account, and the split payments a bank sends with nothing in them.

import { blankVatMoves } from "./blank-vat.js";
import { categorize, isBankLoanPayment, isOwnMove, isVatAccountMove, type Category, type TransactionInput } from "./categories.js";
import { toIban } from "./fizen-api.js";

/** One of the user's (or the company's) accounts the transactions come from. */
export type OwnAccount = {
  /** The id the transactions name in `accountId`. */
  id: string;
  /** Its account number: transfers to it from another of the accounts are moves, not spending. */
  iban?: string;
  /** The holder's name as the bank gives it: an account in that name elsewhere is the user's too. */
  holder?: string;
  /** The company's VAT account (MPP). */
  vatAccount?: boolean;
};

/** A transaction in a list: the rules' input, with where it is and when. */
export type ListTransaction = TransactionInput & {
  id: string;
  accountId: string;
  bookedAt: string;
  amount: { minor: number; currency: string };
  category?: string;
  categoryBy?: string;
};

export type CategorizeAllOptions = {
  /** The accounts the transactions come from (and any other accounts of the same person or company). */
  accounts?: OwnAccount[];
  /** A company's accounts: its own list of costs. */
  business?: boolean;
};

/**
 * Every transaction's category, in this order: a loan instalment the bank takes to the user's own loan account is
 * `loans`; a move to or from the company's VAT account is `own_transfer` with `vat: true`; a transfer between the
 * user's own accounts is `own_transfer` (cash put in under their own name stays `cash`); everything else by the rules.
 * Then the split payments a bank sent with nothing in them, known by their amounts (`vat: true`, and `vatFor` names the
 * payment the VAT came from). The transactions keep their other fields; the list keeps its order.
 */
export const categorizeAll = <T extends ListTransaction>(txs: T[], opts: CategorizeAllOptions = {}): (T & { category: Category; vat?: boolean; vatFor?: string })[] => {
  const accounts = opts.accounts ?? [];
  const own = {
    ibans: new Set(accounts.flatMap((a) => (a.iban ? [toIban(a.iban)] : []))),
    holders: accounts.flatMap((a) => (a.holder ? [a.holder] : [])),
  };
  const ibanOf = new Map(accounts.map((a) => [a.id, a.iban]));
  const ctx = { business: Boolean(opts.business) };
  const done = txs.map((t) => {
    const category = categorize(t, ctx);
    return isBankLoanPayment(t, own, ibanOf.get(t.accountId))
      ? { ...t, category: "loans" as const }
      : isVatAccountMove(t, ibanOf.get(t.accountId), ctx)
        ? { ...t, category: "own_transfer" as const, vat: true }
        : category !== "own_transfer" && category !== "cash" && isOwnMove(t, own)
          ? { ...t, category: "own_transfer" as const }
          : category === t.category
            ? (t as T & { category: Category })
            : { ...t, category };
  });
  const vatAccounts = new Set(accounts.filter((a) => a.vatAccount).map((a) => a.id));
  return blankVatMoves(done, vatAccounts, ctx.business) as (T & { category: Category; vat?: boolean; vatFor?: string })[];
};
