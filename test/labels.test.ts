import { describe, expect, it } from "vitest";
import { CATEGORIES, CATEGORY_LABELS, INCOME_ONLY, SPENDING_ONLY, categoryLabel, choicesFor } from "../src/index.js";

describe("the list of categories", () => {
  it("names every category in Polish and English", () => {
    for (const lang of ["pl", "en"] as const) for (const c of CATEGORIES) expect(CATEGORY_LABELS[lang][c], `${lang} ${c}`).toBeTruthy();
    expect(Object.keys(CATEGORY_LABELS.pl).sort()).toEqual([...CATEGORIES].sort());
  });

  it("offers every category in at least one direction, for a person or a company", () => {
    const offered = new Set([...choicesFor("in"), ...choicesFor("out"), ...choicesFor("in", true), ...choicesFor("out", true)]);
    for (const c of CATEGORIES) expect(offered.has(c), c).toBe(true);
    for (const c of INCOME_ONLY) expect(SPENDING_ONLY).not.toContain(c);
  });

  it("gives an unknown id back as it is", () => {
    expect(categoryLabel("en", "not-a-category")).toBe("not-a-category");
  });
});
