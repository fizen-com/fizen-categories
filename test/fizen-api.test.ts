// Transactions as the Fizen API gives them, read for the rules. Every name and account number is made up.

import { describe, expect, it } from "vitest";
import { categorizeFizenTransaction, fromFizenTransaction, partyName, toIban } from "../src/index.js";

describe("Fizen API transactions", () => {
  it("reads a card payment: money out, the merchant from the title", () => {
    const t = { category: "DEBIT" as const, amount: "-23.50", title: "ZABKA Z9011 K.1", recipient: { nameAddress: "" } };
    expect(fromFizenTransaction(t)).toEqual({ counterparty: "Żabka", counterpartySource: "title", title: "ZABKA Z9011 K.1", amount: { minor: -2350 } });
    expect(categorizeFizenTransaction(t)).toBe("groceries");
  });

  it("reads a transfer: the other side by direction, its name without the address, its account as an IBAN", () => {
    const rent = { category: "DEBIT" as const, amount: "2400.00", title: "Czynsz lokal 14", sender: { nameAddress: "JAN KOWALSKI" }, recipient: { accountNumber: "61 1090 1014 0000 0712 1981 2874", nameAddress: "WSPÓLNOTA MIESZKANIOWA ZIELONA 8 90-001 ŁÓDŹ" } };
    expect(fromFizenTransaction(rent)).toEqual({ counterparty: "WSPÓLNOTA MIESZKANIOWA ZIELONA", counterpartyIban: "PL61109010140000071219812874", title: "Czynsz lokal 14", amount: { minor: -240000 } });
    expect(categorizeFizenTransaction(rent)).toBe("housing");
    const pay = { category: "CREDIT" as const, amount: "3980,00", description: "Wynagrodzenie 10/2026", sender: { accountNumber: "PL61109010140000071219812874", nameAddress: "NOWAK SOFTWARE SP. Z O.O. UL. DŁUGA 1" } };
    expect(categorizeFizenTransaction(pay)).toBe("salary");
    expect(categorizeFizenTransaction(pay, { business: true })).toBe("income");
  });

  it("takes the sign when the API gives no CREDIT or DEBIT, and the type when there is no text", () => {
    expect(fromFizenTransaction({ amount: "-10", type: "TRANSFER" })).toMatchObject({ title: "TRANSFER", amount: { minor: -1000 } });
    expect(fromFizenTransaction({ amount: "10.5", title: "", description: "Zwrot" })).toMatchObject({ title: "Zwrot", amount: { minor: 1050 } });
    expect(() => fromFizenTransaction({ amount: "dziesięć" })).toThrow(/not an amount/);
  });

  it("names nobody when the bank gives no name", () => {
    expect(partyName(undefined)).toBe("Nieznany");
    expect(partyName("  ")).toBe("Nieznany");
    expect(toIban("PL61 1090 1014 0000 0712 1981 2874")).toBe("PL61109010140000071219812874");
    expect(toIban("DE89 3704 0044 0532 0130 00")).toBe("DE89370400440532013000");
  });
});
