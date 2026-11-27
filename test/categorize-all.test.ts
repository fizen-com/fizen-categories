// A list of transactions with the accounts they come from. Every name, account number and amount is made up.

import { describe, expect, it } from "vitest";
import { blankVatMoves, categorizeAll, MPP_PAYMENT, type ListTransaction } from "../src/index.js";

type Tx = ListTransaction & { vat?: boolean; vatFor?: string };
const t = (id: string, accountId: string, bookedAt: string, minor: number, extra: Partial<Tx> = {}): Tx => ({ id, accountId, bookedAt, amount: { minor, currency: "PLN" }, counterparty: "Nieznany", title: "", ...extra });

describe("categorizeAll", () => {
  const main = "PL10124000000000000000000003";
  const savings = "PL63114000000000000000000001";
  const accounts = [
    { id: "A", iban: main, holder: "ADAM PIOTR NOWAK SŁONECZNA 1" },
    { id: "B", iban: savings, holder: "ADAM PIOTR NOWAK" },
  ];

  it("knows moves between the user's accounts, by number and by the holder's name", () => {
    const out = categorizeAll(
      [
        t("1", "A", "2026-11-02", -50000, { counterparty: "Konto oszczędnościowe", counterpartyIban: savings, title: "PRZELEW ŚRODKÓW" }),
        t("2", "B", "2026-11-02", 50000, { counterparty: "NOWAK ADAM PIOTR", counterpartyIban: "PL55102000000000000000000009", title: "PRZELEW ŚRODKÓW" }),
        t("3", "A", "2026-11-03", -2000, { title: "ZABKA Z9011 K.1" }),
      ],
      { accounts },
    );
    expect(out.map((x) => x.category)).toEqual(["own_transfer", "own_transfer", "groceries"]);
  });

  it("keeps cash put in under the user's own name as cash, and a loan instalment the bank takes as a loan", () => {
    const out = categorizeAll(
      [
        t("1", "A", "2026-11-02", 50000, { counterparty: "ADAM PIOTR NOWAK", counterpartyIban: main, title: "WPŁATA GOTÓWKOWA W ODDZIALE" }),
        t("2", "A", "2026-11-05", -300000, { counterparty: "ADAM PIOTR NOWAK SŁONECZ", counterpartyIban: "PL62124000000000000000000002" }),
      ],
      { accounts },
    );
    expect(out.map((x) => x.category)).toEqual(["cash", "loans"]);
  });

  it("knows a company's VAT account, and the split payments a bank sent with nothing in them", () => {
    const company = [
      { id: "M", iban: "PL02114011080000123456001001" },
      { id: "V", iban: "PL45114011080000123456001003", vatAccount: true },
    ];
    const out = categorizeAll(
      [
        t("vatpart", "M", "2026-11-04", -23000, { counterpartyIban: "PL45114011080000123456001003", title: "/VAT/230,00/IDC/2222222222/INV/FS2026_10_5/TXT/FS2026_10_5" }),
        t("pay", "M", "2026-11-10", 246000),
        t("move", "M", "2026-11-10", -46000),
        t("back", "M", "2026-11-20", 46000),
        t("fv", "M", "2026-11-12", 100000, { counterparty: "KLIENT SP. Z O.O.", counterpartyIban: "PL55102000000000000000000009", title: "FV 1/11/2026" }),
      ],
      { accounts: company, business: true },
    );
    const by = Object.fromEntries(out.map((x) => [x.id, x]));
    expect(by.vatpart).toMatchObject({ category: "own_transfer", vat: true });
    expect(by.pay).toMatchObject({ category: "income", counterparty: MPP_PAYMENT });
    expect(by.move).toMatchObject({ category: "own_transfer", vat: true, vatFor: "pay", counterparty: "Rachunek VAT" });
    expect(by.back).toMatchObject({ category: "own_transfer", vat: true });
    expect(by.fv).toMatchObject({ category: "income" });
    expect(out.map((x) => x.id)).toEqual(["vatpart", "pay", "move", "back", "fv"]);
  });

  it("works without accounts, as the rules alone", () => {
    expect(categorizeAll([t("1", "A", "2026-11-02", -2000, { title: "ORLEN STACJA NR 1" })])[0].category).toBe("transport");
  });
});

describe("the VAT moves by their amounts", () => {
  const c = (id: string, accountId: string, bookedAt: string, minor: number, extra: Partial<Tx> = {}) => t(id, accountId, bookedAt, minor, { category: minor > 0 ? "income" : "other", ...extra });
  it("pairs each move once, at 8% too, and between the account and its linked VAT account", () => {
    const out = blankVatMoves(
      [
        c("p", "M", "2026-11-04", 108000), // 1 080,00 at 8%: 80,00
        c("v", "M", "2026-11-04", -8000),
        c("x", "M", "2026-11-04", -8000), // a second one of the same amount: no second payment, stays
        c("r1", "M", "2026-11-20", 8000), // back once
        c("r2", "M", "2026-11-21", 8000), // not twice
        c("late", "M", "2027-02-01", 8000), // too late for the second move
        c("o", "N", "2026-11-05", -20000), // another account and its VAT account
        c("i", "V", "2026-11-05", 20000),
      ],
      new Set(["V"]),
      true,
    );
    const by = Object.fromEntries(out.map((x) => [x.id, x]));
    expect(by.v).toMatchObject({ vat: true, vatFor: "p" });
    expect(by.x.vat).toBeUndefined();
    expect(by.r1.vat).toBe(true);
    expect(by.r2.vat).toBeUndefined();
    expect(by.late.vat).toBeUndefined();
    expect(by.o).toMatchObject({ vat: true, category: "own_transfer" });
    expect(by.i).toMatchObject({ vat: true, category: "own_transfer" });
  });

  it("on a person's account only when the payment is blank too, and back in two parts", () => {
    const out = blankVatMoves([c("a", "M", "2026-11-04", 246000), c("b", "M", "2026-11-04", -46000), c("p1", "M", "2026-11-07", 4), c("p2", "M", "2026-11-18", 45996)], new Set(), false);
    const by = Object.fromEntries(out.map((x) => [x.id, x]));
    expect(by.b).toMatchObject({ vat: true, vatFor: "a" });
    expect(by.p1).toMatchObject({ vat: true, category: "own_transfer" });
    expect(by.p2).toMatchObject({ vat: true, category: "own_transfer" });
    const named = blankVatMoves([c("a", "M", "2026-11-04", 246000, { counterparty: "JAN NOWAK", counterpartyIban: "PL55102000000000000000000009", title: "Za lekcje" }), c("b", "M", "2026-11-04", -46000)], new Set(), false);
    expect(named[1].vat).toBeUndefined();
  });

  it("keeps the user's own category", () => {
    const out = blankVatMoves([c("p", "M", "2026-11-04", 246000), c("v", "M", "2026-11-04", -46000, { category: "taxes", categoryBy: "user" })], new Set(), true);
    expect(out[1]).toMatchObject({ category: "taxes" });
  });
});
