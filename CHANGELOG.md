# Changelog

## 0.2.0 (2026-11-27)

- `categorizeAll(transactions, { accounts, business })`: a whole list categorized exactly as Fizen's own apps do it: a loan instalment the bank takes, moves to and from a company's VAT account, moves between the user's own accounts, then everything else by the rules.
- `blankVatMoves`: split payments (MPP) a bank sends with no title, counterparty or account number (Bank Millennium), known by their amounts. Part of `categorizeAll`.

## 0.1.0 (2026-11-27)

First release: the rules Fizen uses in its own apps.

- `categorize`: 30 categories for Polish bank transactions, with a company's own list of costs (`{ business: true }`).
- Split payments (MPP), invoices and KSeF numbers in titles, the bank's own fees, own transfers, currency exchanges, a company's VAT account, a loan instalment taken by the bank.
- Names: `merchantFromTitle`, `tidyMerchant`, `cleanParty`, `partyName`, `partyInTitle`, `cashDeposit`.
- Fizen API transactions as they come: `fromFizenTransaction`, `categorizeFizenTransaction`.
- Category names in Polish and English (`categoryLabel`), and the categories to offer by direction (`choicesFor`).
