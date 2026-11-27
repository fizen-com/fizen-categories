// More cases as banks write them (5.11.2026): card payments, the bank's own charges, money coming in.
// Every name and account number is made up.

import { describe, expect, it } from "vitest";
import { categorize, choicesFor } from "../src/index.js";

const iban = "PL61109010140000071219812874";
const card = (title: string, zl = -10) => categorize({ counterparty: "Nieznany", title, amount: { minor: zl * 100 } });
const to = (counterparty: string, title: string, zl = -10, withIban = true) => categorize({ counterparty, counterpartyIban: withIban ? iban : undefined, title, amount: { minor: zl * 100 } });

describe("categories as banks write them", () => {
  it("names what the money was for, not how it was paid (no 'subscriptions' category)", () => {
    expect(card("NETFLIX.COM")).toBe("entertainment");
    expect(card("SPOTIFY P2F3A")).toBe("entertainment");
    expect(card("MAILSPRING PRO")).toBe("it_services");
    expect(card("SUPABASE")).toBe("it_services");
    expect(card("650 INDUSTRIES (EXPO)")).toBe("it_services");
    expect(card("POLAR* UXKIN")).toBe("it_services");
    expect(card("GOOGLE *Google Play Apps")).toBe("it_services"); // not the Play phone network
  });

  it("knows fuel, tolls, hotels and shops abroad", () => {
    expect(card("MOL STACJA 123 K.3")).toBe("transport");
    expect(card("ST1 OSLO")).toBe("transport");
    expect(card("STACJA PALIW 7167_")).toBe("transport");
    expect(card("PPO PUNKT POBORU 2")).toBe("transport");
    expect(card("Opłata za parking Strefa")).toBe("transport"); // "opłata", but not the bank's
    expect(card("Radisson BLU")).toBe("travel");
    expect(card("AER*KIWI 101 OSLO")).toBe("groceries");
    expect(card("Selecta Oslo AS")).toBe("eating_out");
    expect(card("DELFIN")).toBe("pets");
  });

  it("tells the bank's own charges from payments that say 'opłata'", () => {
    expect(card("Opłata za obsługę kartydebetowej*12345678 za miesiąc 10.2026")).toBe("bank_fees");
    expect(card("OPŁATA MIESIĘCZNA ZA KARTĘ 123456******7890, 17.09-16.10")).toBe("bank_fees");
    expect(card("OPŁATA - SMS PO ZUŻYCIU ABONAMENTU")).toBe("bank_fees");
    expect(to("VeloBank S.A. Rondo Ignacego Daszyńskiego", "Opłaty i prowizje - Prowizja za przelew natychmiastowy", -5, false)).toBe("bank_fees");
    expect(to("mBank S.A.", "Odsetki od salda debetowego", -6)).toBe("bank_fees");
    expect(to("PGE Obrót", "Opłata za energię", -100)).toBe("bills");
    expect(card("Podatek od odsetek")).toBe("taxes");
    expect(card("WYPŁATA Z BANKOMATU EURONET WARSZAWA", -200)).toBe("cash");
  });

  it("splits loans from housing and knows insurance, education, donations, personal care", () => {
    expect(to("Bank Hipoteczny", "Rata kredytu hipotecznego", -2000)).toBe("loans");
    expect(card("PAYPO SP Z O O")).toBe("loans");
    expect(card("Allegro Pay rata")).toBe("loans");
    expect(to("Wspólnota Mieszkaniowa Zielona 8", "Czynsz lokal 14")).toBe("housing");
    expect(to("PZU ZYCIE SA", "PRZELEW ŚRODKÓW")).toBe("insurance");
    expect(to("Przedszkole Niepubliczne Słoneczko", "Czesne listopad")).toBe("education");
    expect(to("Fundacja WOŚP", "Darowizna")).toBe("donations");
    expect(card("BARBER SHOP KRAKOW")).toBe("personal_care");
    expect(card("ROSSMANN 123")).toBe("personal_care");
    expect(card("CINEMA CITY ARKADIA")).toBe("entertainment");
    expect(to("KRAJOWY INTEGRATOR PŁATNOŚCI S.A.", "/OPT/X/////M-A98BFX")).toBe("other"); // Tpay hides the shop
  });

  it("knows money coming in: friends paying back, refunds, payouts, interest, taxes", () => {
    // A friend paying back for Netflix is a person, whatever the title says; the address after the name does not matter.
    expect(to("PIOTR ZIELIŃSKI UL.KWIATOWA", "NETFLIX I SPOTIFY STY`26 - GRU`26", 200)).toBe("people");
    expect(to("TOMASZ WÓJCIK UL.LIPOWA", "SPOTIFY FAMILY", 7)).toBe("people");
    expect(to("ANNA K WIŚNIEWSKA .", "za obiad", 300)).toBe("people");
    expect(to("Nowak Software Sp. z o.o.", "Wynagrodzenie 10/2026", 9000)).toBe("salary");
    expect(to("Nowak Software Sp. z o.o.", "Faktura 12/2026", 1000)).toBe("income");
    expect(card("ZWROT ALLEGRO.PL", 80)).toBe("refunds");
    expect(card("ZALANDO", 100)).toBe("refunds");
    expect(card("X CORP. PAID FEATURES", 10)).toBe("income");
    expect(card("Kapitalizacja odsetek", 30)).toBe("income");
    expect(to("URZĄD SKARBOWY WARSZAWA", "Zwrot podatku PIT-37", 1000)).toBe("taxes");
    expect(to("EWA NOWAK - KAMIŃSKA", "na zakupy", -2000)).toBe("people");
  });

  it("offers each direction only the categories that fit it", () => {
    expect(choicesFor("out")).toContain("bank_fees");
    expect(choicesFor("out")).not.toContain("salary");
    expect(choicesFor("in")).toContain("refunds");
    expect(choicesFor("in")).not.toContain("groceries");
    expect(choicesFor("in")).toContain("people");
    expect(choicesFor("in")).toContain("cash");
  });
});
