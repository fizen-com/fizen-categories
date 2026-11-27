# Changelog

## 0.1.0 (2026-11-27)

First release: the rules Fizen uses in its own apps.

- `categorize`: 30 categories for Polish bank transactions, with a company's own list of costs (`{ business: true }`).
- Split payments (MPP), invoices and KSeF numbers in titles, the bank's own fees, own transfers, currency exchanges, a company's VAT account, a loan instalment taken by the bank.
- Names: `merchantFromTitle`, `tidyMerchant`, `cleanParty`, `partyName`, `partyInTitle`, `cashDeposit`.
- Fizen API transactions as they come: `fromFizenTransaction`, `categorizeFizenTransaction`.
- Category names in Polish and English (`categoryLabel`), and the categories to offer by direction (`choicesFor`).
