# Fizen Categories

**What was this money for?** Categories for Polish bank transactions, the merchant behind a card payment, and tidy counterparty names. Plain rules, no AI, no network, no dependencies.

[![npm](https://img.shields.io/npm/v/fizen-categories)](https://www.npmjs.com/package/fizen-categories)
[![CI](https://github.com/fizen-com/fizen-categories/actions/workflows/ci.yml/badge.svg)](https://github.com/fizen-com/fizen-categories/actions/workflows/ci.yml)
[![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue)](LICENSE)

[Polski](https://github.com/fizen-com/fizen-categories/blob/main/docs/README.pl.md)

Open Banking gives you transactions, not meaning: an amount, a name the bank cut off, a title the card terminal wrote (`ZABKA Z9011 K.1`, `ANTHROPIC* CLAUDE SUB`, `/VAT/230,00/IDC/...`). This package turns them into one of 30 categories, as people and companies read their spending. These are the same rules [Fizen](https://fizen.com) uses in its own apps, open so you can use them, check them and improve them.

```ts
import { categorize, merchantFromTitle, cleanParty } from "fizen-categories";

categorize({ counterparty: "Nieznany", title: "ZABKA Z9011 K.1", amount: { minor: -2350 } });
// "groceries"

categorize({ counterparty: "ZAKŁAD UBEZPIECZEŃ SPOŁECZNYCH", title: "WPŁATA DO ZUS", amount: { minor: -169000 } });
// "taxes"

categorize({ counterparty: "DOSTAWCA SP Z O O", counterpartyIban: "PL61109010140000071219812874", title: "FV 12/11/2026", amount: { minor: -92250 } }, { business: true });
// "contractors"

merchantFromTitle("UBER *EATS"); // "Uber Eats"
cleanParty("KOWALSKI LAB SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ UL.DŁUGA"); // "KOWALSKI LAB sp. z o.o."
```

## What it knows

- **Polish merchants and services**: shops, fuel, transport, telecom and energy, insurers, banks, streaming, software, travel, with the usual traps handled ("Uber Eats" is food, "Uber" is transport; "Google Play" is software, "Play" is a phone bill; "PKO BP Leasing" is not a BP fuel station; "SP ZOO" is a company form, not a pet shop).
- **People and companies**: a transfer to a name of two to four plain words is a person; a legal form (`SA`, `sp. z o.o.`, `GmbH`) or an institution is not. A friend paying you back for Netflix is a person, not entertainment.
- **Money coming in**: salary, refunds, platform payouts, interest, tax returns and benefits.
- **The bank's own charges**: fees and overdraft interest, told apart from payments that merely say "opłata".
- **Company accounts** (`{ business: true }`): a list of business costs (payroll, contractors, office, equipment, marketing, accounting and legal), invoices recognised by their numbers, KSeF numbers as titles, and split payments (MPP, "mechanizm podzielonej płatności") read as an invoice paid, not a tax.
- **Your own money moving**: transfers between your accounts, currency exchanges, savings, brokerage top-ups, moves to and from a company's VAT account, and a loan instalment the bank takes to your own loan account.

## Install

```bash
npm install fizen-categories
```

Node.js 20 or newer. ES module, TypeScript types included.

## Use

### Any bank data

Give `categorize` what the bank gave you:

```ts
import { categorize, type TransactionInput } from "fizen-categories";

const tx: TransactionInput = {
  counterparty: "Tauron Sprzedaż", // the other side's name; "Nieznany" or "" when the bank gives none
  counterpartyIban: "PL61109010140000071219812874", // optional
  title: "Energia elektryczna, prognoza",
  amount: { minor: -18000 }, // grosze (cents), negative for money out
};
categorize(tx); // "bills"
```

### Fizen API transactions

Transactions from the [Fizen API](https://docs.fizen.com) (`GET /ais/{bank}/transactions`) can go in as they are. The package reads the direction, takes the other side's name without its address, writes its account number as an IBAN, and names a card payment by its merchant:

```ts
import { categorizeFizenTransaction, fromFizenTransaction } from "fizen-categories";

for (const t of response.transactions) {
  const tx = fromFizenTransaction(t); // { counterparty: "Żabka", counterpartySource: "title", title, amount }
  console.log(tx.counterparty, categorizeFizenTransaction(t));
}
```

For a company's account, pass `{ business: true }` as the second argument.

### A whole list, as Fizen does it

`categorizeAll` gives the same result as Fizen's own apps: it knows which accounts are the user's, so moves between them are neither income nor spending, and it reads split payments (MPP) a bank sent with nothing in them by their amounts.

```ts
import { categorizeAll } from "fizen-categories";

const out = categorizeAll(transactions, {
  // the accounts the transactions come from: `id` is what each transaction names in `accountId`
  accounts: [
    { id: "acc-1", iban: "PL61109010140000071219812874", holder: "JAN KOWALSKI" },
    { id: "acc-2", iban: "PL45114011080000123456001003", vatAccount: true }, // a company's VAT account
  ],
  business: true, // a company's accounts
});
// each transaction gets `category`; VAT moves also `vat: true`, and `vatFor` names the payment the VAT came from
```

Each transaction needs `id`, `accountId`, `bookedAt` (`YYYY-MM-DD`), `counterparty`, `title` and `amount: { minor, currency }`; `counterpartyIban` when the bank gives it. A transaction with `categoryBy` set (the user chose its category) is left as it is by the split payment rules.

### Your own accounts, one by one

Whether a transfer moves money between the user's own accounts depends on which accounts are theirs, so the package asks:

```ts
import { isOwnMove, isBankLoanPayment, isVatAccountMove } from "fizen-categories";

const own = { ibans: new Set(["PL61109010140000071219812874"]), holders: ["JAN KOWALSKI"] };
isOwnMove({ counterparty: "KOWALSKI JAN" }, own); // true: the holder's name, either order
isVatAccountMove(tx, accountIban, { business: true }); // a move to or from the company's VAT account
```

Treat such moves as `own_transfer` so they count neither as income nor as spending.

### Labels and choices

```ts
import { CATEGORIES, categoryLabel, choicesFor } from "fizen-categories";

categoryLabel("pl", "housing"); // "Mieszkanie"
categoryLabel("pl", "housing", true); // "Biuro i najem": a company's own name for it
choicesFor("out"); // the categories a person can pick for money out, in order
choicesFor("in", true); // a company's, for money in
```

### Names

| Function | Gives |
| --- | --- |
| `merchantFromTitle(title)` | The merchant of a card payment: `"OPENAI *CHATGPT SUBSCR"` is `"OpenAI"`, `"PAYPAL *STEAM GAMES"` is `"Steam Games"`; `undefined` when the title names none |
| `tidyMerchant(name)` | A card merchant's usual name: `"LinkedIn*P1234567890"` is `"LinkedIn"` |
| `cleanParty(name)` | A company's name with its legal form short and the address gone |
| `partyName(nameAddress)` | A name without the address banks write after it |
| `partyInTitle(title)` | Whom a bank's own booking names in its title (`"... dla: NACZELNIK URZĘDU SKARBOWEGO"`) |
| `cashDeposit(title)` | A cash deposit machine, named |

## Categories

| Id | Name | Person | Company |
| --- | --- | :---: | :---: |
| `groceries` | Groceries | ✓ |  |
| `eating_out` | Eating out and delivery | ✓ |  |
| `shopping` | Shopping | ✓ |  |
| `transport` | Transport and car | ✓ | Vehicles and transport |
| `housing` | Housing | ✓ | Office and rent |
| `loans` | Loans and instalments | ✓ | Leasing and financing |
| `bills` | Bills and telecom | ✓ | Utilities and telecom |
| `insurance` | Insurance | ✓ | ✓ |
| `health` | Health and sport | ✓ |  |
| `personal_care` | Personal care | ✓ |  |
| `entertainment` | Entertainment and media | ✓ |  |
| `it_services` | Software and IT services | ✓ | Software and IT |
| `travel` | Travel | ✓ | Business travel |
| `education` | Education and children | ✓ |  |
| `pets` | Pets | ✓ |  |
| `donations` | Donations and fundraisers | ✓ |  |
| `taxes` | Taxes, social security and official fees | ✓ | Taxes and social security |
| `bank_fees` | Bank fees | ✓ | ✓ |
| `contractors` | Suppliers and contractors | ✓ | Contractors and outsourced services |
| `professional` | Accounting, legal and advisory | ✓ | ✓ |
| `payroll` | Payroll | ✓ | ✓ |
| `equipment` | Equipment and furnishings |  | ✓ |
| `marketing` | Marketing and sales |  | ✓ |
| `cash` | Cash | ✓ | ✓ |
| `people` | Private individuals | ✓ | ✓ |
| `own_transfer` | Own transfers | ✓ | ✓ |
| `salary` | Salary | ✓ |  |
| `refunds` | Refunds | ✓ | ✓ |
| `income` | Other income | ✓ | ✓ |
| `other` | Other | ✓ | Other costs |

On a company's account, what fits no business cost (a grocery shop, a cinema) is `other`, and a shop is `equipment`.

## How it works

Every rule reads the counterparty and the title together, in lower case and without Polish letters (`ŻABKA` and `zabka` are the same). Money in and money out have their own order of checks; for money out the first rule that matches wins, so the order in [`src/categories.ts`](src/categories.ts) matters and is commented. Each rule that came from a real bank's way of writing has a test with a made-up example.

What the rules cannot know, they leave: a transfer to a firm they do not recognise is `other`. Let your users correct it and keep their choice on top of the rules (Fizen keeps one per transaction, and one per counterparty and direction for later ones).

## Disclaimer

This is open-source software under the [Apache License 2.0](LICENSE), provided **as is, without warranty** of any kind. It is not part of the Fizen API service and not covered by Fizen's agreements or support. Categories are a best guess from rules and **can be wrong**: do not use them alone for tax, accounting, credit or legal decisions. You are responsible for how you use the results and for any version you change. The only official sources are this repository and the npm package [`fizen-categories`](https://www.npmjs.com/package/fizen-categories).

## Contributing

A merchant missing or a transaction in the wrong category? Open an issue or a pull request with the rule and a test. **Use made-up names, account numbers and amounts, never a real person's data.** See [CONTRIBUTING.md](CONTRIBUTING.md).

## Related

- [Fizen API](https://docs.fizen.com): account information (PSD2 AIS) for banks in Poland and Central Europe.
- [fizen-mcp](https://github.com/fizen-com/fizen-mcp): MCP server for the Fizen API, for AI coding assistants.

---

FIZEN Sp. z o.o., account information service provider supervised by the Polish Financial Supervision Authority (KNF, AISP13/2022). [fizen.com](https://fizen.com)
