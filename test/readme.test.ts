// The examples in the README give what the README says.

import { describe, expect, it } from "vitest";
import { categorize, categoryLabel, cleanParty, isOwnMove, merchantFromTitle, tidyMerchant } from "../src/index.js";

describe("README examples", () => {
  it("categorizes as shown", () => {
    expect(categorize({ counterparty: "Nieznany", title: "ZABKA Z9011 K.1", amount: { minor: -2350 } })).toBe("groceries");
    expect(categorize({ counterparty: "ZAKŁAD UBEZPIECZEŃ SPOŁECZNYCH", title: "WPŁATA DO ZUS", amount: { minor: -169000 } })).toBe("taxes");
    expect(categorize({ counterparty: "DOSTAWCA SP Z O O", counterpartyIban: "PL61109010140000071219812874", title: "FV 12/11/2026", amount: { minor: -92250 } }, { business: true })).toBe("contractors");
    expect(categorize({ counterparty: "Tauron Sprzedaż", counterpartyIban: "PL61109010140000071219812874", title: "Energia elektryczna, prognoza", amount: { minor: -18000 } })).toBe("bills");
  });

  it("names as shown", () => {
    expect(merchantFromTitle("UBER *EATS")).toBe("Uber Eats");
    expect(merchantFromTitle("OPENAI *CHATGPT SUBSCR")).toBe("OpenAI");
    expect(merchantFromTitle("PAYPAL *STEAM GAMES")).toBe("Steam Games");
    expect(tidyMerchant("LinkedIn*P1234567890")).toBe("LinkedIn");
    expect(cleanParty("KOWALSKI LAB SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ UL.DŁUGA")).toBe("KOWALSKI LAB sp. z o.o.");
    expect(categoryLabel("pl", "housing")).toBe("Mieszkanie");
    expect(categoryLabel("pl", "housing", true)).toBe("Biuro i najem");
  });

  it("knows own accounts as shown", () => {
    const own = { ibans: new Set(["PL61109010140000071219812874"]), holders: ["JAN KOWALSKI"] };
    expect(isOwnMove({ counterparty: "KOWALSKI JAN" }, own)).toBe(true);
  });
});
