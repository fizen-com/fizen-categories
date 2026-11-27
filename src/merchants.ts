// The merchant behind a card payment, from its title, and tidy names of counterparties. Banks give card payments
// no counterparty, only a title the card terminal wrote ("ANTHROPIC* CLAUDE SUB", "ZABKA Z9011 K.1",
// "GODADDY#1234567890"), and company names cut off, broken by spaces and with the address glued on.

import { fold } from "./categories.js";

// Known names first, written the way people know them. First match wins:
// "Uber Eats" before "Uber", "YouTube" before "Google".
const KNOWN: [RegExp, string][] = [
  [/uber\W*eats/, "Uber Eats"],
  [/\buber\b|\bubr\b/, "Uber"],
  [/bolt\W*food/, "Bolt Food"],
  [/\bbolt\b/, "Bolt"],
  [/apple\.com|\bitunes\b|\bapple\b/, "Apple"],
  [/openai|chatgpt/, "OpenAI"],
  [/anthropic|claude\.ai/, "Anthropic"],
  [/\bgrok\b|\bx\.ai\b|\bxai\b/, "xAI (Grok)"],
  [/next\s?park/, "NextPark"],
  [/youtube/, "YouTube"],
  [/google/, "Google"],
  [/netflix/, "Netflix"],
  [/spotify/, "Spotify"],
  [/github/, "GitHub"],
  [/microsoft|msft/, "Microsoft"],
  [/amazon|amzn/, "Amazon"],
  [/allegro/, "Allegro"],
  [/inpost/, "InPost"],
  [/godaddy/, "GoDaddy"],
  [/\bovh/, "OVHcloud"],
  [/zabka/, "Żabka"],
  [/biedronka/, "Biedronka"],
  [/\blidl\b/, "Lidl"],
  [/auchan/, "Auchan"],
  [/carrefour/, "Carrefour"],
  [/kaufland/, "Kaufland"],
  [/rossmann/, "Rossmann"],
  [/orlen/, "Orlen"],
  [/circle k/, "Circle K"],
  [/mcdonald/, "McDonald's"],
  [/\bkfc\b/, "KFC"],
  [/starbucks/, "Starbucks"],
  [/pyszne/, "Pyszne.pl"],
  [/glovo/, "Glovo"],
  [/\bwolt\b/, "Wolt"],
  [/t-mobile/, "T-Mobile"],
  [/jakdojade/, "Jakdojade"],
  [/koleo/, "Koleo"],
  [/intercity/, "PKP Intercity"],
  [/ryanair/, "Ryanair"],
  [/wizz/, "Wizz Air"],
  [/booking\.com/, "Booking.com"],
  [/airbnb/, "Airbnb"],
  [/linkedin/, "LinkedIn"],
  [/postman/, "Postman"],
  [/\bslack\b/, "Slack"],
  [/smsapi/, "SMSAPI"],
  [/montonio/, "Montonio"],
  [/krajowa izba rozlicz/, "Krajowa Izba Rozliczeniowa"],
];

/** Card processors that put their own name before the merchant's: "PAYPAL *STEAM". */
const PROCESSOR = /^(paypal|sumup|sq|payu|przelewy24|p24|tpay|unicreditpl|zen|revolut|stripe)\s*\*\s*/i;

/** Titles that name no merchant at all. */
const GENERIC = /^(platnosc karta|zakup przy uzyciu karty|transakcja karta|wyplata z bankomatu|przelew srodkow|oplata|prowizja)\b/;

/**
 * The merchant's name from a card payment's title, or undefined when the title
 * names none. Known merchants get their usual name; otherwise the title is
 * cleaned of web prefixes, processor names, store numbers and codes.
 */
export const merchantFromTitle = (title: string): string | undefined => {
  const folded = fold(title);
  if (!folded.trim() || GENERIC.test(folded.trim())) return undefined;
  // "UG 40908523/2022 @ 2026-10-20": a municipal office's case number (tax, waste fees).
  if (/^ug\b\s*\d/.test(folded.trim())) return "Urząd Gminy";
  const known = KNOWN.find(([re]) => re.test(folded));
  if (known) return known[1];
  let s = title.replace(PROCESSOR, "").replace(/^https?:\/\//i, "").replace(/^www\./i, "");
  // "BRAND* PRODUCT": the brand is before the star.
  s = s.split("*")[0];
  // Store numbers and codes: any word with a digit, "#..." and what follows.
  s = s.replace(/#.*$/, "");
  const words = s.split(/[\s,/]+/).filter((w) => w && !/\d/.test(w) && /\p{L}/u.test(w));
  const name = words.slice(0, 4).join(" ").replace(/[.\-:;]+$/, "").trim();
  if (!/\p{L}.*\p{L}/u.test(name)) return undefined;
  // ALL CAPS from the terminal reads better as Title Case; mixed case stays.
  return name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : name;
};

/** A cash deposit machine ("WPŁATOMAT EURONET ..."), named from the title, or undefined. */
export const cashDeposit = (title: string): string | undefined => {
  const f = fold(title);
  if (!/wplatomat|wplata gotowk|cash deposit|\bcdm\b/.test(f)) return undefined;
  const op = /euronet/.test(f) ? "Euronet" : /planet ?cash/.test(f) ? "Planet Cash" : /cardtronics/.test(f) ? "Cardtronics" : undefined;
  return op ? `Wpłata gotówkowa (${op})` : "Wpłata gotówkowa";
};

// Company names as banks write them: the legal form in full, cut off by the field's length and broken by
// spaces ("SPÓŁKA Z OGRANICZONĄ ODPOWI EDZIALNOŚCIĄ", "SPÓŁKA Z OGRANICZONĄ ODPO OLIMPIJSKA"), and a
// piece of the street after it ("UL.SULEJKOWSKA"). mBank CompanyNet, 12.11.2026.
const FORMS: [RegExp, string][] = [
  // "Z OGANICZONĄ": a bank's typo for the same form (mBank, 12.11.2026).
  [/^zog\p{L}{0,2}nicz/u, "sp. z o.o."],
  [/^akcyjn/, "S.A."],
  [/^komandytowo-?akcyjn/, "S.K.A."],
  [/^komandytow/, "sp.k."],
  [/^jawn/, "sp.j."],
  [/^partnersk/, "sp.p."],
  [/^cywiln/, "s.c."],
];

/**
 * A counterparty's name, tidy: the legal form short ("sp. z o.o.", "S.A.") and nothing after it (the
 * address the bank glued on), "SP. Z O. O." written one way. Other names as they are.
 */
export const cleanParty = (name: string): string => {
  // The street glued on ("UL.SULEJKOWSKA"), in a name saved before nameOf cut it.
  // Cut to a bank's longest name field first: the patterns below backtrack on a long run of spaces (review 17.11.2026).
  const raw = name.slice(0, 300).trim().replace(/\s+(ul|al|os)\.\s?\p{L}.*$/iu, "").trim();
  const folded = fold(raw);
  // "SPÓŁKA ..." spelled out, or squeezed ("SPÓŁKAZOGRANICZONĄ..."): the name before it, the form after.
  // Glued to the word before it too ("iWspólnicySpółka Jawna").
  const at = folded.search(/spolka\s*(z\s*o|akcyjn|komandyt|jawn|partnersk|cywiln)/);
  if (at > 0) {
    const rest = folded.slice(at + "spolka".length).replace(/[\s.]+/g, "");
    const form = FORMS.find(([re]) => re.test(rest))?.[1];
    if (form) return `${raw.slice(0, at).trim().replace(/[\s,]+$/, "")} ${form}`;
  }
  // "SP. Z O. O.", "SP Z O O", "Sp. z o.o." and what follows it.
  const short = /\bsp\.?\s*z\s*o\.?\s*o\b\.?/.exec(folded);
  if (short && short.index > 0) {
    // Already written well ("Nowak Software Sp. z o.o."): as it is.
    if (!raw.slice(short.index + short[0].length).trim() && /^sp\. z o\.o\.?$/i.test(raw.slice(short.index, short.index + short[0].length))) return raw;
    return `${raw.slice(0, short.index).trim().replace(/[\s,]+$/, "")} sp. z o.o.`;
  }
  const sa = /\bs\.?\s?a\.?(?=\s|$)/.exec(folded);
  if (sa && sa.index > 0 && /\s/.test(folded[sa.index - 1] ?? "")) return `${raw.slice(0, sa.index).trim()} S.A.`;
  return raw === name.trim() ? name.trim() : raw;
};

/**
 * Who a bank's own booking names in its title, when the counterparty field is empty: a seizure paid
 * "dla: NACZELNIK URZĘDU SKARBOWEGO ŁÓDŹ Ś RÓDMIEŚCIE" (mBank). Undefined: the title names nobody.
 */
export const partyInTitle = (title: string): string | undefined => {
  const m = /\bdla:\s*([^;]+)/i.exec(title);
  const who = m?.[1]?.replace(/\s+/g, " ").trim();
  return who && /\p{L}{3}/u.test(who) ? who : undefined;
};

/**
 * A card merchant's name as a bank gave it, tidy: a known one by its usual name ("Google CLOUD" is
 * Google), else the part before a code ("LinkedIn*P3114392012", "Google Workspace_example.com"). A name
 * with a number in it stays whole ("360 Ksiegowosc").
 */
export const tidyMerchant = (name: string): string => {
  const known = KNOWN.find(([re]) => re.test(fold(name)));
  if (known) return known[1];
  const head = name.split(/[*#_]/)[0].trim();
  return head && head !== name.trim() && /\p{L}{2}/u.test(head) ? head : name;
};
