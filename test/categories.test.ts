// Rule-based categories on Polish bank data as banks write it. Every name, account number and tax number is made up.

import { describe, expect, it } from "vitest";
import { cashDeposit, categorize, categoryLabel, choicesFor, cleanParty, isBankLoanPayment, isOwnMove, isVatAccountMove, merchantFromTitle, partyInTitle, partyName, tidyMerchant } from "../src/index.js";

const out = (counterparty: string, title: string, minor = -1000) => categorize({ counterparty, title, amount: { minor } });

describe("categorize", () => {
  it("does not make a bill of a company with Orange in its name (23.11.2026)", () => {
    const firm = (title: string) => categorize({ counterparty: "ABC Orange Garden Sp. z o.o.", title, amount: { minor: -1000 } }, { business: true });
    expect(firm("FS/000127/11/2026")).toBe("contractors");
    expect(firm("/VAT/4282,96/IDC/1111111111/INV/FS/000200/10/2026")).toBe("contractors");
    expect(firm("1111111111-20261102-69D836C00009-14")).toBe("contractors");
    expect(out("ABC Orange Garden Sp. z o.o.", "Czynsz")).toBe("housing");
    expect(out("Orange", "Abonament za listopad")).toBe("bills");
    expect(out("Nieznany", "ORANGE FLEX")).toBe("bills");
  });
  it("gives every company its own list of costs, and leaves a person's as it was (23.11.2026)", () => {
    const firm = (counterparty: string, title: string, minor = -1000) => categorize({ counterparty, title, amount: { minor } }, { business: true });
    expect(firm("X-KOM SP. Z O.O.", "Laptop")).toBe("equipment");
    expect(firm("Allegro", "Monitor")).toBe("equipment");
    expect(firm("Nieznany", "GOOGLE *ADS1234")).toBe("marketing");
    expect(firm("Agencja Reklamowa Nowak", "Usługa")).toBe("marketing");
    expect(firm("Nowak", "Kampania, usługi marketingowe")).toBe("marketing");
    expect(firm("Sklep ABC sp. z o.o.", "Reklamacja zamówienia")).toBe("other");
    expect(firm("Zarządca Biurowca sp. z o.o.", "Czynsz za biuro")).toBe("housing");
    expect(firm("Nieznany", "ZABKA Z9011")).toBe("other");
    expect(firm("Restauracja Smak sp. z o.o.", "FV 12/11/2026")).toBe("contractors");
    expect(firm("InPost sp. z o.o.", "Paczka")).toBe("other");
    expect(firm("Dostawca sp. z o.o.", "P10FVS/25/12/100045")).toBe("contractors");
    expect(firm("P4 Sp z oo", "Abonament")).toBe("bills");
    expect(firm("Motel One Warsaw Chopin Sp. z o.o.", "Nocleg")).toBe("travel");
    expect(firm("HAMPTON BY HILTON KRAKOW", "Płatność kartą")).toBe("travel");
    expect(firm("Klient sp. z o.o.", "Wynagrodzenie za projekt", 1000)).toBe("income");
    expect(out("X-KOM", "Laptop")).toBe("shopping");
    expect(out("Nieznany", "ZABKA Z9011")).toBe("groceries");
    expect(out("Nieznany", "GOOGLE *ADS1234")).not.toBe("marketing");
    const people = choicesFor("out");
    expect(people).toContain("groceries");
    expect(people).not.toContain("equipment");
    expect(people).not.toContain("marketing");
    const costs = choicesFor("out", true);
    expect(costs).toEqual(expect.arrayContaining(["payroll", "contractors", "housing", "equipment", "marketing"]));
    for (const c of ["groceries", "eating_out", "personal_care", "entertainment", "pets", "education", "health", "donations", "shopping"]) expect(costs).not.toContain(c);
    expect(choicesFor("in", true)).toContain("income");
    expect(choicesFor("in", true)).not.toContain("salary");
    expect(categoryLabel("pl", "housing", true)).toBe("Biuro i najem");
    expect(categoryLabel("pl", "housing")).toBe("Mieszkanie");
    expect(categoryLabel("en", "loans", true)).toBe("Leasing and financing");
    for (const c of costs) expect(categoryLabel("pl", c, true)).not.toBe(c);
  });
  it("does not take the company form SP ZOO for a pet shop (23.11.2026)", () => {
    for (const name of ["Firma SP ZOO", "Firma SP. ZOO", "Firma SP.ZOO", "Firma Spółka ZOO"]) expect(out(name, "Faktura")).toBe("other");
    expect(out("Sklep Zoo", "Karma")).toBe("pets");
    expect(out("Super Zoo SP ZOO", "Karma")).toBe("pets");
    expect(out("Maxi Zoo sp. z o.o.", "Karma")).toBe("pets");
    expect(out("Nieznany", "ZOOPLUS.PL")).toBe("pets");
  });
  it("knows the usual Polish merchants", () => {
    expect(out("Nieznany", "ZABKA Z9011 K.1")).toBe("groceries");
    expect(out("Nieznany", "JMP S.A. BIEDRONKA 500")).toBe("groceries");
    expect(out("Nieznany", "lisek.app")).toBe("groceries");
    expect(out("Nieznany", "HTTPS://PYSZNE.PL")).toBe("eating_out");
    expect(out("Nieznany", "MCDONALDS 479 MOP MA 0")).toBe("eating_out");
    expect(out("Nieznany", "UBER *EATS")).toBe("eating_out");
    expect(out("Nieznany", "UBR* PENDING.UBER.COM")).toBe("transport");
    expect(out("Nieznany", "ORLEN STACJA NR 1355")).toBe("transport");
    expect(out("Nieznany", "CIRCLE K LODZ, PRA")).toBe("transport");
    expect(out("Nieznany", "WWW.T-MOBILE.PL")).toBe("bills");
    expect(out("Orange Polska", "Internet światłowodowy")).toBe("bills");
    expect(out("Tauron Sprzedaż", "Energia elektryczna, prognoza")).toBe("bills");
    expect(out("Nieznany", "NETFLIX.COM")).toBe("entertainment");
    expect(out("Nieznany", "Google YouTubePremium")).toBe("entertainment");
    expect(out("Nieznany", "ANTHROPIC* CLAUDE SUB")).toBe("it_services");
    expect(out("ZAKŁAD UBEZPIECZEŃ SPOŁECZNYCH", "WPŁATA DO ZUS")).toBe("taxes");
    expect(out("Bank Hipoteczny", "Rata kredytu hipotecznego")).toBe("loans");
    expect(out("Wspólnota Mieszkaniowa Zielona 8", "Czynsz lokal 14")).toBe("housing");
    expect(out("Nieznany", "Apteka Melissa 1")).toBe("health");
    expect(out("Nieznany", "SINSAY")).toBe("shopping");
    expect(out("Nieznany", "UniCreditPL*InPost Mob")).toBe("shopping");
    expect(out("JAN KOWALSKI", "PRZELEW WŁASNY")).toBe("own_transfer");
    // A currency exchange between the user's own accounts (mBank) moves their own money, both ways.
    expect(out("Uznanie Natych. Transakcja Walut", "Uznanie natych. transakcja walut", 2000000)).toBe("own_transfer");
    expect(out("Obciążenie natych. transakcja walut", "Obciążenie natych. transakcja walut")).toBe("own_transfer");
    expect(out("Nieznany", "PAN WETERYNARZ")).toBe("pets");
    expect(out("GETIN NOBLE BANK SA", "5486924")).toBe("loans");
    expect(out("Nieznany", "OVHcloud")).toBe("it_services");
    expect(out("Nieznany", "GODADDY#1234567890")).toBe("it_services");
    expect(out("Nieznany", "UKVI ETAMOB00000000001")).toBe("travel");
    expect(out("Nieznany", "HMSHost Bristol")).toBe("travel");
    expect(out("Nieznany", "Silownia Atletyk Centrum")).toBe("health");
    // Parking, court fees, Apple and Grok.
    expect(out("Nieznany", "NEXTPARK WARSZAWA")).toBe("transport");
    expect(out("Nieznany", "EasyPark 12345")).toBe("transport");
    expect(out("SĄD REJONOWY DLA M.ST. WARSZAWY", "Opłata sądowa KW")).toBe("taxes");
    expect(out("Nieznany", "e-Sad oplata")).toBe("taxes");
    expect(out("Nieznany", "APPLE.COM/BILL")).toBe("it_services");
    expect(out("Nieznany", "X.AI GROK SUBSCRIPTION")).toBe("it_services");
  });

  it("knows insurance, and that a firm written 'SA' without dots is not a person (mBank, 5.11.2026)", () => {
    const iban = "PL61109010140000071219812874";
    const to = (counterparty: string, title: string) => categorize({ counterparty, counterpartyIban: iban, title, amount: { minor: -10000 } });
    expect(to("PZU ZYCIE SA", "PRZELEW ŚRODKÓW")).toBe("insurance");
    expect(to("UBEZPIECZENIOWY FUNDUSZ GWARANCYJNY", "PRZELEW ŚRODKÓW")).toBe("insurance");
    expect(to("TU ALLIANZ ZYCIE POLSKA SA", "Składka 123456")).toBe("insurance");
    expect(to("Jan Kowalski", "Polisa OC 2027")).toBe("insurance");
    // ZUS stays under taxes; ZUS's own name says "ubezpieczeń".
    expect(out("ZAKŁAD UBEZPIECZEŃ SPOŁECZNYCH", "WPŁATA DO ZUS")).toBe("taxes");
    // A firm "SA" with nothing the rules know is not a transfer to a person.
    expect(to("KOWALSKI TRANS SA", "PRZELEW ŚRODKÓW")).toBe("other");
    expect(to("ANNA WIŚNIEWSKA", "PRZELEW ŚRODKÓW")).toBe("people");
  });

  it("knows a pet shop from a pool, and a monthly top-up of an own account (5.11.2026)", () => {
    expect(out("Delfin", "DELFIN")).toBe("pets");
    expect(out("Nieznany", "Pływalnia Delfin")).toBe("health");
    expect(out("Rozl. Zawieszenia", "ROZL. ZAWIESZENIA 30-09-2026")).toBe("own_transfer");
  });

  it("counts a currency exchange between own accounts as an own transfer (mBank CompanyNet, 13.11.2026)", () => {
    expect(out("Tr. wym. walut; nr", "Tr. wym. walut; nr: 10000001; kurs: 4.2500; ; TNR: 100000000000000.000002", -500000)).toBe("own_transfer");
    expect(out("Tr. wym. walut; nr", "Tr. wym. walut; nr: 10000001; kurs: 4.2500; ; TNR: 100000000000000.000001", 1000000)).toBe("own_transfer");
  });

  it("does not take PKO BP companies for fuel", () => {
    expect(out("PKO BP FINAT sp. z o.o.", "Faktura 12/2026")).not.toBe("transport");
    expect(out("BP EUROPA SE", "STACJA PALIW 123")).toBe("transport");
  });

  it("tells transfers to people from payments to firms", () => {
    const iban = "PL61109010140000071219812874";
    expect(categorize({ counterparty: "EWA NOWAK - KAMIŃSKA", counterpartyIban: iban, title: "na zakupy", amount: { minor: -200000 } })).toBe("people");
    // mBank's default title for any transfer is not an own transfer.
    expect(categorize({ counterparty: "ANNA WIŚNIEWSKA .", counterpartyIban: iban, title: "PRZELEW ŚRODKÓW", amount: { minor: -20000 } })).toBe("people");
    expect(categorize({ counterparty: "SERWISOWO .", counterpartyIban: iban, title: "SERWIS/154/10/2026/PRO", amount: { minor: -9000 } })).toBe("other");
    expect(categorize({ counterparty: "Nowak Software Sp. z o.o.", counterpartyIban: iban, title: "Faktura 12", amount: { minor: -9000 } })).toBe("other");
    expect(categorize({ counterparty: "Jan Kowalski", title: "Płatność kartą", amount: { minor: -100 } })).toBe("other");
  });

  it("sorts incoming money into salary, own transfers and other income", () => {
    expect(out("PRZYKŁAD SPÓŁKA Z O.O.", "Wynagrodzenie", 300000)).toBe("salary");
    expect(out("Konto osobiste", "Przelew własny na oszczędności", 60000)).toBe("own_transfer");
    expect(out("ANNA WIŚNIEWSKA", "za obiad", 30000)).toBe("income");
  });
});

describe("merchantFromTitle", () => {
  it("names the merchant of a card payment from its title", () => {
    expect(merchantFromTitle("APPLE.COM/BILL")).toBe("Apple");
    expect(merchantFromTitle("OPENAI *CHATGPT SUBSCR")).toBe("OpenAI");
    expect(merchantFromTitle("X.AI GROK SUBSCRIPTION")).toBe("xAI (Grok)");
    expect(merchantFromTitle("NEXTPARK WARSZAWA")).toBe("NextPark");
    expect(merchantFromTitle("ANTHROPIC* CLAUDE SUB")).toBe("Anthropic");
    expect(merchantFromTitle("ZABKA Z9011 K.1")).toBe("Żabka");
    expect(merchantFromTitle("UBER *EATS")).toBe("Uber Eats");
    expect(merchantFromTitle("UBR* PENDING.UBER.COM")).toBe("Uber");
    expect(merchantFromTitle("UniCreditPL*InPost Mob")).toBe("InPost");
    expect(merchantFromTitle("GODADDY#1234567890")).toBe("GoDaddy");
  });
  it("cleans up a merchant it does not know", () => {
    expect(merchantFromTitle("SILOWNIA ATLETYK CENTRUM")).toBe("Silownia Atletyk Centrum");
    expect(merchantFromTitle("PAN WETERYNARZ 0123")).toBe("Pan Weterynarz");
    expect(merchantFromTitle("HTTPS://SKLEP-ROWEROWY.PL")).toBe("Sklep-Rowerowy.pl");
    expect(merchantFromTitle("PAYPAL *STEAM GAMES")).toBe("Steam Games");
    expect(merchantFromTitle("lisek.app")).toBe("lisek.app");
  });
  it("gives nothing for a title that names no merchant", () => {
    expect(merchantFromTitle("Płatność kartą")).toBeUndefined();
    expect(merchantFromTitle("")).toBeUndefined();
    expect(merchantFromTitle("1234 5678")).toBeUndefined();
  });
});

describe("isOwnMove", () => {
  const own = { ibans: new Set(["PL61109010140000071219812874"]), holders: ["MAREK LEWANDOWSKI"] };
  it("knows the user's own accounts by number and by holder", () => {
    expect(isOwnMove({ counterparty: "Ktokolwiek", counterpartyIban: "PL61 1090 1014 0000 0712 1981 2874" }, own)).toBe(true);
    expect(isOwnMove({ counterparty: "Marek Lewandowski" }, own)).toBe(true); // an account of theirs in another bank
    expect(isOwnMove({ counterparty: "LEWANDOWSKI MAREK." }, own)).toBe(true); // either order
    expect(isOwnMove({ counterparty: "Marek Nowak" }, own)).toBe(false);
    expect(isOwnMove({ counterparty: "Lewandowski Sp. z o.o." }, own)).toBe(false);
    expect(isOwnMove({ counterparty: "Marek" }, { ibans: new Set(), holders: ["Marek"] })).toBe(false); // one word is not enough
    // The holder as a bank gives it, with an address after the name.
    const withAddress = { ibans: new Set<string>(), holders: ["MAREK LEWANDOWSKI KRAKOW OS. ZIELONE 12 M.5"] };
    expect(isOwnMove({ counterparty: "MAREK LEWANDOWSKI" }, withAddress)).toBe(true);
    expect(isOwnMove({ counterparty: "MAREK LEWANDOWSKI CA24" }, withAddress)).toBe(true);
    expect(isOwnMove({ counterparty: "Kraków Zielone" }, withAddress)).toBe(false);
  });
});

describe("data quality", () => {
  it("cuts mBank's name and address at the bracket", () => {
    expect(partyName("ADAM NOWAK POL [UL. LIPOWA 8 M.23,")).toBe("ADAM NOWAK");
    expect(partyName("JAN KOWALSKI UL. ZIELONA 8 90-001 ŁÓDŹ")).toBe("JAN KOWALSKI");
  });
  it("names a municipal office's case number, not 'Ug @'", () => {
    expect(merchantFromTitle("UG 12345678/2022 @ 2026-10-20")).toBe("Urząd Gminy");
    expect(categorize({ counterparty: "Urząd Gminy", title: "UG 12345678/2022 @ 2026-10-20", amount: { minor: -10000 } })).toBe("taxes");
    expect(merchantFromTitle("SKLEP @ WARSZAWA")).toBe("Sklep Warszawa");
  });
  it("knows a cash deposit machine, and counts it as cash coming in", () => {
    expect(cashDeposit("WPŁATA GOTÓWKOWA WPŁATOMAT EURONET 1234 WARSZAWA")).toBe("Wpłata gotówkowa (Euronet)");
    expect(cashDeposit("Przelew środków")).toBeUndefined();
    // Cash put in is money coming in (5.11.2026: counted, not hidden as an own transfer).
    expect(categorize({ counterparty: "Wpłata gotówkowa (Euronet)", title: "WPŁATOMAT EURONET", amount: { minor: 1000000 } })).toBe("cash");
    expect(categorize({ counterparty: "JAN KOWALSKI", counterpartyIban: "PL61109010140000071219812874", title: "WPŁATA GOTÓWKOWA W ODDZIALE", amount: { minor: 50000 } })).toBe("cash");
  });
});

describe("a loan instalment the bank takes (Pekao, 6.11.2026)", () => {
  // The account at Pekao (bank 124), the same person's account at mBank (114) linked too; the loan account at Pekao is not.
  const pekao = "PL10124000000000000000000003";
  const loan = "PL62124000000000000000000002";
  const own = { ibans: new Set([pekao, "PL63114000000000000000000001"]), holders: ["ADAM PIOTR NOWAK SŁONECZNA"] };
  const t = (minor: number, counterpartyIban: string | undefined, title = "") => ({ amount: { minor }, title, counterparty: "ADAM PIOTR NOWAK SŁONECZ", counterpartyIban });
  it("is a loan: money out, no title, to an unlinked account in the user's own name at the same bank", () => {
    expect(isBankLoanPayment(t(-400000, loan), own, pekao)).toBe(true);
    expect(isBankLoanPayment(t(-4000, loan), own, pekao)).toBe(true);
  });
  it("is not a loan when it is a real move, has a title, comes in, or goes to another bank or another person", () => {
    expect(isBankLoanPayment(t(-500000, "PL63114000000000000000000001"), own, pekao)).toBe(false); // a linked account
    expect(isBankLoanPayment(t(-100000, loan, "Przelew własny na oszczędności"), own, pekao)).toBe(false);
    expect(isBankLoanPayment(t(400000, loan), own, pekao)).toBe(false);
    expect(isBankLoanPayment(t(-100000, "PL62105000000000000000000002"), own, pekao)).toBe(false); // another bank
    expect(isBankLoanPayment({ ...t(-100000, loan), counterparty: "Anna Nowak" }, own, pekao)).toBe(false);
    expect(isBankLoanPayment(t(-100000, undefined), own, pekao)).toBe(false);
  });
});

// A company's account as mBank CompanyNet gives it (12.11.2026): split payments, the VAT account,
// the bank's own charges, invoices of suppliers and customers, pay. Names made up.
describe("a company's transactions", () => {
  const biz = { business: true };
  const iban = "PL61109010140000071219812874";
  const tx = (counterparty: string, title: string, minor: number, withIban = true) => ({ counterparty, counterpartyIban: withIban ? iban : undefined, title, amount: { minor } });

  it("reads a split payment as an invoice paid, not a tax, and its VAT part as a move to the VAT account", () => {
    const mpp = "/VAT/230,00/IDC/2222222222/INV/FS2026_10_5/TXT/FS2026_10_5";
    expect(categorize(tx("KLIENT SPÓŁKA Z OGRANICZONĄ ODPOWI EDZIALNOŚCIĄ", mpp, 123000), biz)).toBe("income");
    expect(categorize(tx("BIURO RACHUNKOWE SP Z O O", "/VAT/158,70/IDC/3333333333/INV/1762/2025/TXT/księgowość", -80000), biz)).toBe("professional");
    // The VAT part: no name, the company's VAT account (same bank and client number).
    const main = "PL02114011080000123456001001";
    const vat = { counterparty: "Nieznany", counterpartyIban: "PL45114011080000123456001003", title: mpp, amount: { minor: -20000 } };
    expect(isVatAccountMove(vat, main, biz)).toBe(true);
    expect(isVatAccountMove({ ...vat, title: "ZUS za 08/2026" }, main, biz)).toBe(true);
    // A person's account at the same bank, a stranger's next door: not theirs.
    expect(isVatAccountMove({ ...vat, title: "ZUS za 08/2026" }, main, {})).toBe(false);
    expect(isVatAccountMove({ ...vat, counterparty: "JAN NOWAK", title: "za obiad" }, main, biz)).toBe(false);
  });

  it("names the bank's own charges as fees, and a seizure as a tax", () => {
    for (const t of ["Opłata za system CompanyNet; TNR: 1", "Opłata za admin.rachunkiem; TNR: 2", "Usługa CAMT5X lub MT9XX; TNR: 3", "Opłaty grupowe ; TNR: 4", "Opłata ryczałtowa ; TNR: 5", "200 Miesięczne użytkowanie karty; nr karty: 1234", "01-01 Prow. od wypłaty w bankomacie; karta nr: 1"])
      expect(categorize(tx("Nieznany", t, -1000, false), biz)).toBe("bank_fees");
    const seizure = "Spłata zajęcia egzekucyjnego; na rach.: 00101000000000000000000000; dla: NACZELNIK URZĘDU SKARBOWEGO ŁÓDŹ";
    expect(categorize(tx("Nieznany", seizure, -400000, false), biz)).toBe("taxes");
    expect(partyInTitle(seizure)).toBe("NACZELNIK URZĘDU SKARBOWEGO ŁÓDŹ");
  });

  it("sorts suppliers, contractors, accounting and law, pay and customers' payments", () => {
    expect(categorize(tx("DOSTAWCA SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ", "1536/2026", -90000), biz)).toBe("contractors");
    expect(categorize(tx("JAN KOWALSKI", "Faktura FIRMA 5/2026", -2000000), biz)).toBe("contractors");
    expect(categorize(tx("Kowalski Nowak i Wspólnicy Spółka Jawna", "Faktura VAT Nr 014/02/2025", -300000), biz)).toBe("professional");
    expect(categorize(tx("ANNA NOWAK", "Wynagrodzenie za Grudzień 2025", -30000), biz)).toBe("payroll");
    expect(categorize(tx("PIOTR NOWAK STUDIO UL.DLUGA", "FAKTURA FS2026/08/7", 100000), biz)).toBe("income");
    expect(categorize(tx("CHMURA SPÓŁKA Z O O", "FAKTURA NUMER 166/11/2025 - ZWROT NADPŁATY", 700000), biz)).toBe("refunds");
    expect(categorize(tx("Operator Chmury Krajowej Sp. z o.o.", "Faktura numer 245/08/2026", -800000), biz)).toBe("it_services");
    expect(categorize(tx("Urząd Patentowy RP NBP", "znak towarowy", -100000), biz)).toBe("taxes");
    // A person's account keeps its rules: an invoice to a firm stays "other", pay to a person is "people".
    expect(categorize(tx("DOSTAWCA SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ", "1536/2026", -90000))).toBe("other");
    expect(categorize(tx("ANNA NOWAK", "Wynagrodzenie za Grudzień 2025", -30000))).toBe("people");
  });

  it("names companies and card merchants as people read them", () => {
    expect(cleanParty("KOWALSKI LAB SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ U")).toBe("KOWALSKI LAB sp. z o.o.");
    expect(cleanParty("24IT SPÓŁKA Z OGRANICZONĄ ODPOWIEDZ IALNOŚCIĄ UL.LĘBORS")).toBe("24IT sp. z o.o.");
    expect(cleanParty("MOZAIKA SPÓŁKA Z OGRANICZONĄ ODPO OLIMPIJSKA")).toBe("MOZAIKA sp. z o.o.");
    expect(cleanParty("SZYBKI TRANSFER SPÓŁKA Z OGANICZONĄ ODPOWIEDZIALNOŚCIĄ")).toBe("SZYBKI TRANSFER sp. z o.o.");
    expect(cleanParty("PRZYKŁAD SPÓŁKA AKCYJNA Zamknięta")).toBe("PRZYKŁAD S.A.");
    expect(cleanParty("PKO BP FINAT SP. Z O. O.")).toBe("PKO BP FINAT sp. z o.o.");
    expect(cleanParty("Nowak Software Sp. z o.o.")).toBe("Nowak Software Sp. z o.o.");
    expect(cleanParty("PAWEŁ NOWAK STUDIO UL.SULEJKOWSKA")).toBe("PAWEŁ NOWAK STUDIO");
    expect(cleanParty("Jan Kowalski")).toBe("Jan Kowalski");
    expect(tidyMerchant("LinkedIn*P1234567890")).toBe("LinkedIn");
    expect(tidyMerchant("Google Workspace_example.com")).toBe("Google");
    expect(tidyMerchant("POSTMAN TEAM")).toBe("Postman");
    expect(tidyMerchant("360 Ksiegowosc")).toBe("360 Ksiegowosc");
    expect(partyName("PAWEŁ NOWAK STUDIO UL.SULEJKOWSKA 44")).toBe("PAWEŁ NOWAK STUDIO");
  });
});
