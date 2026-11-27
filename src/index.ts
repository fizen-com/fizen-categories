// fizen-categories: categories of Polish bank transactions, the merchant behind a card payment, tidy counterparty names.

export {
  CATEGORIES,
  CATEGORY_LABELS,
  INCOME_ONLY,
  SPENDING_ONLY,
  ORANGE,
  categorize,
  categoryLabel,
  choicesFor,
  fold,
  isBankLoanPayment,
  isInterest,
  isOwnMove,
  isSplitPayment,
  isVatAccountMove,
  type Category,
  type CategoryContext,
  type TransactionInput,
} from "./categories.js";
export { cashDeposit, cleanParty, merchantFromTitle, partyInTitle, tidyMerchant } from "./merchants.js";
export { categorizeFizenTransaction, fromFizenTransaction, partyName, toIban, type FizenApiTransaction } from "./fizen-api.js";
export { categorizeAll, type CategorizeAllOptions, type ListTransaction, type OwnAccount } from "./categorize-all.js";
export { blankVatMoves, isBlank, MPP_PAYMENT, VAT_ACCOUNT, type BlankVatTransaction } from "./blank-vat.js";
