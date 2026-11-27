// Categories of bank transactions: one per transaction, what the money was for (or where it came from).
// Rules on the counterparty's name, its account number and the title, written for Polish banks as their
// transactions really read. Fizen's API gives no category (only CREDIT or DEBIT), so this is how Fizen's own
// apps categorize; how a payment is made (every month, by card) is not a category.

export const CATEGORIES = [
  // Spending
  "groceries",
  "eating_out",
  "shopping",
  "transport",
  "housing",
  "loans",
  "bills",
  "insurance",
  "health",
  "personal_care",
  "entertainment",
  "it_services",
  "travel",
  "education",
  "pets",
  "donations",
  "taxes",
  "bank_fees",
  // Mostly a company's spending: invoices of suppliers and contractors, accounting and legal, pay.
  "contractors",
  "professional",
  "payroll",
  // Only on a company's list (choicesFor).
  "equipment",
  "marketing",
  // Both ways
  "cash",
  "people",
  "own_transfer",
  // Income
  "salary",
  "refunds",
  "income",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** Categories that only make sense for money coming in, and those only for money going out. */
export const INCOME_ONLY: readonly Category[] = ["salary", "refunds", "income"];
export const SPENDING_ONLY: readonly Category[] = ["groceries", "eating_out", "shopping", "transport", "housing", "loans", "bills", "health", "personal_care", "entertainment", "it_services", "travel", "education", "pets", "donations", "bank_fees", "contractors", "professional", "payroll", "equipment", "marketing"];
const COMPANY_ONLY: readonly Category[] = ["equipment", "marketing"];
// A company's own list (23.11.2026): costs of running a business, no groceries or pets. Same ids where the meaning is
// the same, so the reports, forecasts and the choices users already made keep working.
const COMPANY_OUT: readonly Category[] = ["payroll", "contractors", "housing", "bills", "it_services", "equipment", "marketing", "professional", "travel", "transport", "loans", "insurance", "taxes", "bank_fees", "cash", "people", "own_transfer", "other"];
const COMPANY_IN: readonly Category[] = ["income", "refunds", "taxes", "insurance", "cash", "people", "own_transfer"];
/** What the user can pick for a transaction, in this order. */
export const choicesFor = (direction: "in" | "out", business = false): Category[] =>
  business
    ? [...(direction === "in" ? COMPANY_IN : COMPANY_OUT)]
    : CATEGORIES.filter((c) => !COMPANY_ONLY.includes(c) && (direction === "in" ? !SPENDING_ONLY.includes(c) : !INCOME_ONLY.includes(c)));

export const CATEGORY_LABELS: Record<"pl" | "en", Record<Category, string>> = {
  pl: {
    groceries: "Zakupy spożywcze",
    eating_out: "Jedzenie na mieście i dostawy",
    shopping: "Zakupy",
    transport: "Transport i samochód",
    housing: "Mieszkanie",
    loans: "Kredyty i raty",
    bills: "Rachunki i telekomunikacja",
    insurance: "Ubezpieczenia",
    health: "Zdrowie i sport",
    personal_care: "Uroda i higiena",
    entertainment: "Rozrywka i media",
    it_services: "Oprogramowanie i usługi IT",
    travel: "Podróże",
    education: "Edukacja i dzieci",
    pets: "Zwierzęta",
    donations: "Darowizny i zbiórki",
    taxes: "Podatki, ZUS i opłaty urzędowe",
    bank_fees: "Opłaty bankowe",
    contractors: "Usługi i podwykonawcy",
    professional: "Księgowość, prawo i doradztwo",
    payroll: "Wynagrodzenia",
    equipment: "Sprzęt i wyposażenie",
    marketing: "Marketing i sprzedaż",
    cash: "Gotówka",
    people: "Osoby prywatne",
    own_transfer: "Przelewy własne",
    salary: "Wynagrodzenie",
    refunds: "Zwroty",
    income: "Inne wpływy",
    other: "Inne",
  },
  en: {
    groceries: "Groceries",
    eating_out: "Eating out and delivery",
    shopping: "Shopping",
    transport: "Transport and car",
    housing: "Housing",
    loans: "Loans and instalments",
    bills: "Bills and telecom",
    insurance: "Insurance",
    health: "Health and sport",
    personal_care: "Personal care",
    entertainment: "Entertainment and media",
    it_services: "Software and IT services",
    travel: "Travel",
    education: "Education and children",
    pets: "Pets",
    donations: "Donations and fundraisers",
    taxes: "Taxes, social security and official fees",
    bank_fees: "Bank fees",
    contractors: "Suppliers and contractors",
    professional: "Accounting, legal and advisory",
    payroll: "Payroll",
    equipment: "Equipment and furnishings",
    marketing: "Marketing and sales",
    cash: "Cash",
    people: "Private individuals",
    own_transfer: "Own transfers",
    salary: "Salary",
    refunds: "Refunds",
    income: "Other income",
    other: "Other",
  },
};

/** The same categories as a company reads them: "housing" is its office, "loans" its leasing. */
const COMPANY_LABELS: Record<"pl" | "en", Partial<Record<Category, string>>> = {
  pl: {
    housing: "Biuro i najem",
    bills: "Media i telekomunikacja",
    it_services: "Oprogramowanie i IT",
    contractors: "Podwykonawcy i usługi obce",
    travel: "Podróże służbowe",
    transport: "Samochody i transport",
    loans: "Leasing i finansowanie",
    taxes: "Podatki i ZUS",
    other: "Inne koszty",
  },
  en: {
    housing: "Office and rent",
    bills: "Utilities and telecom",
    it_services: "Software and IT",
    contractors: "Contractors and outsourced services",
    travel: "Business travel",
    transport: "Vehicles and transport",
    loans: "Leasing and financing",
    taxes: "Taxes and social security",
    other: "Other costs",
  },
};
/** A category's name for this reader: a company's own where it has one. */
export const categoryLabel = (lang: "pl" | "en", c: string, business = false) =>
  (business ? COMPANY_LABELS[lang][c as Category] : undefined) ?? CATEGORY_LABELS[lang][c as Category] ?? c;

/** Lower case, no Polish accents: "ŻABKA" and "Zabka" match the same rule. */
export const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/gi, "l").toLowerCase();

/**
 * What the rules read of a transaction. `counterparty`: the other side's name as the bank gives it ("Nieznany" or "" when
 * none). `counterpartyIban`: its account number, if given. `amount.minor`: in grosze (cents), negative for money out.
 */
export type TransactionInput = { counterparty: string; counterpartyIban?: string; title: string; amount: { minor: number } };
type Tx = TransactionInput;
/** What the rules may know of the account besides the transaction: whether it is a company's (its own list of costs). */
export type CategoryContext = { business?: boolean };

/**
 * A split payment (MPP, "mechanizm podzielonej płatności"): the title in the form
 * "/VAT/230,00/IDC/2222222222/INV/FS2026_10_5/TXT/...". The payment of an invoice,
 * not a tax: the VAT part goes to the payee's VAT account (mBank CompanyNet, 12.11.2026).
 */
export const isSplitPayment = (title: string) => /^\s*\/vat\/[\d\s.,]+\/idc\//i.test(title);

/**
 * An invoice paid or settled: "Faktura FS2026/10/2", "FV nr 1524/06/2026", "Nr 3/09/2026",
 * "FIZEN 1/2026", "1536/2026", "36/8/2025". A number with a year after a slash.
 */
// Numbers padded with zeros ("FS/000127/11/2026"), a series before "FVS" ("P10FVS/25/12/100045") and a KSeF number as the title count too (23.11.2026).
const INVOICE = /\bfaktur|\bfv\b|\b\w*fvs?\/\d|\bfvat\b|\bf-ra\b|\binvoice\b|\bfs\s?\d{4}\b|\b0*\d{1,5}\/(\d{1,2}\/)?(19|20)\d{2}\b|\b(19|20)\d{2}\/\d{1,2}\/\d{1,5}\b|\b\d{10}-\d{8}-[0-9a-f]{12}-[0-9a-f]{2}\b/;
/** Accounting, legal and advisory work. */
const PROFESSIONAL = /ksiegow|biuro rachunkowe|rachunkowosc|kancelari|adwokac|adwokat|radca prawn|radcy prawn|notariusz|notarialn|doradztwo|doradca podatkow|biegly rewident|\baudyt|i wspolnicy|wspolnicyspolka/;
/** Pay for work: to an employee or under a contract of mandate. */
const PAYROLL = /wynagrodzeni|pensja|\bpensji\b|umowa zlecenie|umowa o dzielo|premia|payroll|\bwyplata za (styczen|luty|marzec|kwiecien|maj|czerwiec|lipiec|sierpien|wrzesien|pazdziernik|listopad|grudzien)/;

// "Przelew środków" is just mBank's default title for any transfer, so it is not here.
// "Rozl. zawieszenia": a monthly top-up of the user's own account (5.11.2026).
// Money put into a brokerage account or treasury bonds is still the user's: moved, not spent.
// A currency exchange between the user's own accounts at one bank (mBank: "Uznanie natych. transakcja walut")
// moves their own money: neither income nor spending (9.11.2026: exchanges had been counted as income).
// "Tr. wym. walut; nr: ...; kurs: ..." is mBank's exchange between the client's own currency accounts (13.11.2026).
const OWN = /transakcja walut|wymiana walut|wym\.? ?walut|currency exchange|przelew wlasny|na oszczednosci|rozl(\.|iczenie)? zawieszenia|\bxtb\b|x-trade brokers|dom maklerski|rachunek maklerski|obligacje skarbowe|obligacjeskarbowe|doladowanie revolut|revolut.{0,20}(top.?up|doladowan)|wise.{0,20}top.?up/;
const TAXES = /\bzus\b|zaklad ubezpieczen spolecznych|\bkrus\b|urzad skarbowy|podatek|\bpit\b|\bvat\b|mikrorachunek|oplata sadowa|\bsad (rejonowy|okregowy|apelacyjny)|e-?sad\b|ministerstwo sprawiedliwosci|\bekw\b|ksiegi wieczyste|\bkrs\b|oplata skarbowa|urzad (miasta|gminy)|starostwo|mandat|urzad patentowy|\bknf\b|komisji nadzoru finansowego|naczelnik urzedu skarbowego|zajecia egzekucyjn|zajecie egzekucyjn/;
/** The text a tax rule reads: an invoice "with VAT" and a split payment's VAT part are not a tax. */
const taxText = (text: string) => text.replace(/\/vat\/[\d\s.,]+\/idc\/.*$/s, " ").replace(/faktur\w*\s+vat|\bfvat\b|\bfv\s+vat\b|vat\s+nr\b/g, " ");
/** The bank's own charges, named in the title; only when the bank itself charged (fromBank). */
const BANK_FEE = /prowizj|oplaty i prowizje|oplata (miesieczna )?za (prowadzenie|obsluge|karte\b|kart[ey] (debet|kredyt|platnicz)|przelew|wyplat|pakiet|konto|rachunek|sms|powiadomien|wydanie|wznowienie|zestawieni|przewalutowan|blik)|abonament za (konto|rachunek|karte|pakiet)|koszt przelewu|obsluga karty|oplata\W{0,3}sms|sms po zuzyciu|oplata za (system|admin|informacje|uzytkownik|real\.? zajecia|realizacj)|oplaty grupowe|oplata ryczaltowa|uslug[ai]? camt|\bmt9\d\d|miesieczne uzytkowanie karty|prow\. od|oplata za zestawienie/;
const INTEREST = /odsetk|odset|kapitalizacj|oprocentowan|\binterest\b/;
const BANKS = /\bbank\b|velobank|\bmbank\b|inteligo|\bpko\b|pekao|santander|\bing\b|millennium|alior|bnp paribas|credit agricole|nest bank|bank pocztowy|\bbos\b|erste|citi ?handlowy/;

/**
 * The operator, in folded "counterparty title" text. The bare word is not enough: "ABC Orange Garden Sp. z o.o."
 * is another company (23.11.2026), so it counts only as the operator's name or at the start, without a company's own name after it.
 */
export const ORANGE = /\borange[ .](polska|pl|flex)\b|^\s*(nieznany )?orange\b(?! \S+ (sp\b|s\.?a\b|spolka))/;

// First match wins, so the order matters: "Uber Eats" is food before "Uber" is
// transport, "Amazon Prime" is entertainment before Amazon is shopping, "Google
// Play" is software before "Play" is a phone bill.
const RULES: [Category, RegExp][] = [
  // After taxes (ZUS is "Zakład Ubezpieczeń Społecznych"), before loans ("ubezpieczenie kredytu" is insurance).
  ["insurance", /ubezpiecz|\bpolis[aey]\b|fundusz gwarancyjny|\bufg\b|\bpzu\b|allianz|\bwarta\b|ergo hestia|\bhestia\b|generali|\baviva\b|\baxa\b|uniqa|compensa|\blink4\b|nationale-nederlanden|\bnn (zycie|ptu|tue)\b|metlife|interrisk|wiener|proama|\byouca\b|benefia|saltus|\btuw\b|\btuir\b/],
  ["loans", /hipote|kredyt|pozyczk|\brata\b|\braty\b|leasing|splata zadluzenia|getin|noble bank|\bpaypo\b|twisto|allegro pay|smartney|vivus|wonga|provident/],
  ["housing", /czynsz|wspolnota|spoldzielni|najem|wynajem|administracja nieruch|zarzadca nieruch|oplata eksploatacyjna|fundusz remontowy/],
  ["cash", /wyplata z bankomatu|wyplata gotowki|wyplata w bankomacie|bankomat|\batm\b|cash withdrawal/],
  ["it_services", /ovh|godaddy|fly\.io|hetzner|digitalocean|cloudflare|vercel|netlify|heroku|amazon web services|\baws\b|google cloud|google one|google workspace|g ?suite|google play|home\.pl|nazwa\.pl|cyber_folks|linode|apple\.com|\bapple\b|itunes|icloud|openai|chatgpt|anthropic|claude|\bgrok\b|\bx\.ai\b|\bxai\b|github|notion|figma|obsidian|lovable|stackblitz|cursor|bluedot|adobe|dropbox|microsoft|mailspring|supabase|650 industries|\bexpo\b|polar\.sh|polar\s*\*|uxkin|openrouter|replicate|twilio|smsapi|resend|postmark|sendgrid|railway|sentry|jetbrains|1password|bitwarden|\bzoom\b|slack|atlassian|canva\b|linear\.app|linkedin|postman|operator chmury|\bchmura\b|\bhosting|krajowa izba rozlicz|certum|\bkir\b/],
  ["entertainment", /netflix|spotify|youtube|\bhbo\b|max\.com|disney|canal\+|player\.pl|polsat box|viaplay|skyshowtime|amazon prime|prime video|audioteka|storytel|empik go|legimi|tidal|deezer|twitch|patreon|x corp|steam|playstation|\bpsn\b|xbox|nintendo|epic games|\bkino\b|cinema city|multikino|helios|ebilet|eventim|biletyna|kupbilecik|teatr|filharmoni|muzeum|koncert/],
  ["education", /szkola|przedszkol|zlobek|uczelni|uniwersytet|politechnik|czesne|szkolenie|kursy\b|korepetycj|udemy|coursera|duolingo|\blingo\b|babbel|librus|wyprawka|zajecia dodatkowe/],
  ["donations", /fundacja|stowarzyszenie|zrzutka|pomagam\.pl|siepomaga|patronite|darowizna|charytatyw|caritas|\bwosp\b|unicef|\bpck\b|zbiorka/],
  ["travel", /ukvi|e-?visa|vfs global|tlscontact|\besta\b|hmshost|baltona|duty free|airport|lotnisk|ryanair|wizz|\blot\b|lufthansa|\bklm\b|norwegian|easyjet|kiwi\.com|esky|booking\.com|airbnb|expedia|hotels\.com|hotel|hostel|nocleg|pensjonat|radisson|hilton|marriott|novotel|\bibis\b|mercure|scandic|holiday inn|best western|sheraton|hyatt|itaka|wakacje\.pl|\btui\b|flixbus|nomad ?esim|airalo|holafly/],
  ["bills", ORANGE],
  ["bills", /t-mobile|\bplay\b|polkomtel|\bplus\b|netia|\bupc\b|vectra|inea|tauron|\bpge\b|enea|energa|e\.on|innogy|stoen|fortum|pgnig|gazownia|wodociag|mpwik|internet|energia|wywoz smieci|gospodarka odpadami/],
  ["eating_out", /pyszne|glovo|uber\W*eats|wolt|bolt food|mcdonald|\bkfc\b|burger|pizza|restaur|bistro|kawiarn|coffee|\bcafe\b|kebab|sushi|starbucks|costa coffee|healthy food|destresso|sklad wina|bar mleczny|selecta/],
  ["groceries", /zabka|biedronka|\blidl\b|auchan|carrefour|kaufland|\bnetto\b|\bdino\b|\baldi\b|stokrotka|lewiatan|polomarket|spolem|top market|freshmarket|lisek|frisco|delikatesy|\bmarket\b|\bkiwi\b|rema 1000|\bcoop\b|\bmeny\b|\bspar\b|\brimi\b|tesco|sainsbury|\bbilla\b|\bpenny\b|\bedeka\b|\brewe\b|albert heijn|mercadona|monoprix|intermarche/],
  ["transport", /orlen|(?<!pko\s?)\bbp\b|shell|circle ?k\b|\bmoya\b|\bamic\b|lotos|\bmol\b|\bst1\b|stacja paliw|\besso\b|\baral\b|\bomv\b|uno-x|paliwo|\buber\b|\bbolt\b|free ?now|itaxi|\btaxi\b|\bpkp\b|intercity|koleo|jakdojade|\bmpk\b|\bztm\b|parking|next ?park|easypark|mobilet|skycash|apcoa|\bspp\b|strefa platnego|autostrad|\bppo\b|stalexport|e-?toll|viatoll|myjnia|wulkaniz|autoserwis|warsztat samoch|stacja kontroli pojazd|przeglad techniczny|panek|traficar|\blime\b/],
  ["health", /apteka|lekarz|medicover|luxmed|lux med|enel-med|diagnostyka|\balab\b|synevo|dentyst|stomatolog|szpital|przychodnia|optyk|fizjoterap|rehabilit|psycholog|psychoterap|atletyk|silownia|\bgym\b|fitness|trening|basen|plywalni|aquapark|multisport|crossfit|whoop/],
  ["personal_care", /fryzjer|barber|kosmetycz|salon urody|manicure|pedicure|\bspa\b|rossmann|\bhebe\b|douglas|sephora|notino|super-?pharm/],
  // Delfin: a pet shop chain (a pool of that name says "basen", "plywalnia" or "aquapark", which health takes first).
  // "SP ZOO" is a limited company (spółka z o.o.), not a pet shop (23.11.2026).
  ["pets", /weteryn|zoo ?plus|(?<!\bsp[.\s]*|\bspolka\s+)\bzoo\b|maxi zoo|kakadu|zoologiczn|\bdelfin\b/],
  ["shopping", /allegro|amazon|zalando|sinsay|reserved|h&m|\bzara\b|ikea|\bjysk\b|empik|media ?markt|rtv euro|euro rtv|x-kom|komputronik|morele|neonet|decathlon|shopify|aliexpress|\btemu\b|inpost|castorama|leroy|\bolx\b|vinted|answear|eobuwie|\bccc\b|deichmann|pepco|\baction\b|tk ?maxx|smyk|\bobi\b|bricomarche/],
];
const rule = (text: string) => RULES.find(([, re]) => re.test(text))?.[0];

/** Advertising and marketing services, for a company. "reklam" alone would take a "reklamacja" (a complaint) too. */
const MARKETING = /\bmarketing|\breklam(a|y|e|ie|owa|owe|owy|owych|owej)\b|agencja reklam|google\W*ads|adwords|facebook|facebk|meta platforms|linkedin\W*ads|tiktok|mailchimp|hubspot|semrush|ahrefs|getresponse|freshmail|pozycjonowan|\bseo\b/;
// Suppliers a company pays under a name the general rules do not know: P4 is the operator Play.
const COMPANY_RULES: [Category, RegExp][] = [
  ["bills", /\bp4 sp/],
  ["travel", /\bmotel\b|\bhampton\b/],
];
const NOT_A_COMPANY_COST: readonly Category[] = ["groceries", "eating_out", "entertainment", "health", "personal_care", "education", "pets", "donations"];
/** What a rule found, on a company's list: a shop is equipment, a parcel is not; what fits no cost line is "other". */
const companyCategory = (c: Category, text: string): Category =>
  c === "shopping" ? (/inpost/.test(text) ? "other" : "equipment") : NOT_A_COMPANY_COST.includes(c) ? "other" : c;

/** The bank charged it itself: no counterparty account, no name, or the name is a bank's. */
const fromBank = (t: Tx) => {
  const party = fold(t.counterparty ?? "").trim();
  return !t.counterpartyIban || party === "" || party === "nieznany" || BANKS.test(party);
};

/** A transfer to or from a person: an account number and a name of two to four plain words, no company form. */
const toPerson = (t: Tx) => {
  if (!t.counterpartyIban) return false;
  // The name without the address banks add after it ("JAN NOWAK UL.KWIATOWA ...").
  const name = fold(t.counterparty)
    .replace(/\s(ul|al|os|pl|ulica|aleja|osiedle)\b\.?.*$/, "")
    .replace(/[.\s]+$/, "")
    .trim();
  // A company form ("SA" too, mBank drops the dots) or an institution, not a person.
  if (/\b(sp|s\.a|sa|s\.?k\.?a|spolka|z o\.o|zoo|ltd|gmbh|ag|se|bv|llc|plc|inc|bank|urzad|fundacja|stowarzyszenie|fundusz|towarzystwo|zaklad|instytut|uniwersytet|szkola|przedszkole|gmina|kancelaria|komornik|imoje|payu|przelewy|tpay|dotpay|paynow|platnosci|online)\b|\d/.test(name)) return false;
  const words = name.split(/\s+/).filter(Boolean);
  return words.length >= 2 && words.length <= 4 && words.every((w) => /^[\p{L}-]+$/u.test(w));
};

/**
 * A move between the user's own accounts that the title does not name: the
 * other side is one of their connected accounts, or its name is the account
 * holder's (an account of theirs elsewhere, as a bank's own app sees it).
 */
// The holders' names as word pairs, worked out once per list (not once per transaction: 20 accounts of one company
// and 2 500 transactions made 50 000 of them on every read, 13.11.2026).
const holderPairs = new WeakMap<string[], string[][]>();
const pairsOf = (holders: string[]) => {
  let pairs = holderPairs.get(holders);
  if (!pairs) {
    const seen = new Map<string, string[]>();
    for (const h of holders) {
      // The holder's name: the first two words (banks add the address after it, in many forms).
      const hw = fold(h).replace(/[^\p{L}\s-]/gu, " ").split(/\s+/).filter(Boolean).slice(0, 2);
      if (hw.length === 2) seen.set(hw.join(" "), hw);
    }
    pairs = [...seen.values()];
    holderPairs.set(holders, pairs);
  }
  return pairs;
};

export const isOwnMove = (t: { counterparty: string; counterpartyIban?: string }, own: { ibans: Set<string>; holders: string[] }) => {
  if (t.counterpartyIban && own.ibans.has(t.counterpartyIban.replace(/\s/g, "").toUpperCase())) return true;
  const pairs = pairsOf(own.holders);
  if (!pairs.length) return false;
  const words = new Set(fold(t.counterparty).replace(/[^\p{L}\s-]/gu, " ").split(/\s+/).filter(Boolean));
  return pairs.some((hw) => hw.every((w) => words.has(w)));
};

/**
 * A loan instalment the bank takes from the account itself: money out to an
 * account in the user's own name at the same bank, not one of their linked
 * accounts, with no title (Pekao 2026: the mortgage instalment and its
 * interest go to the loan account, the holder as the other side). A loan,
 * not a move between the user's accounts. `accountIban`: the account it left.
 */
export const isBankLoanPayment = (t: { amount: { minor: number }; title: string; counterparty: string; counterpartyIban?: string }, own: { ibans: Set<string>; holders: string[] }, accountIban?: string) => {
  const to = t.counterpartyIban?.replace(/\s/g, "").toUpperCase();
  const from = accountIban?.replace(/\s/g, "").toUpperCase();
  if (t.amount.minor >= 0 || t.title.trim() || !to || !from || own.ibans.has(to)) return false;
  // The same bank: the 3 digits after "PL" and the check digits (Pekao 124).
  if (!/^PL\d{26}$/.test(to) || !/^PL\d{26}$/.test(from) || to.slice(4, 7) !== from.slice(4, 7)) return false;
  return isOwnMove({ counterparty: t.counterparty }, own);
};

/** Whether this is interest the bank paid or charged (bank costs on the spending page). */
export const isInterest = (t: Tx) => fromBank(t) && INTEREST.test(fold(`${t.counterparty} ${t.title}`));

/**
 * A company's VAT account (MPP) on the other side: the same bank and client number as the account,
 * no name (mBank CompanyNet: …123456001001 and its VAT account …123456001003, 12.11.2026).
 * Only for a company: two people's accounts may sit that close.
 */
export const isVatAccountMove = (t: { counterparty: string; counterpartyIban?: string; title: string }, accountIban: string | undefined, ctx?: CategoryContext) => {
  const to = t.counterpartyIban?.replace(/\s/g, "").toUpperCase();
  const from = accountIban?.replace(/\s/g, "").toUpperCase();
  // Millennium's own words for the move to or from the VAT account: "Przeksięgowanie VAT-Przelew d..." (22.11.2026).
  if (/^\s*przeksiegowanie\s+vat\b/.test(fold(t.title ?? ""))) return true;
  if (!to || fold(t.counterparty ?? "").trim() !== "nieznany") return false;
  // The split payment's own VAT part, whatever account: money moved to the VAT account.
  if (isSplitPayment(t.title)) return true;
  if (!ctx?.business || !from || !/^PL\d{26}$/.test(to) || !/^PL\d{26}$/.test(from)) return false;
  return to !== from && to.slice(4, 25) === from.slice(4, 25);
};

/** The category of one transaction by the rules A user's own choice, where an app keeps one, should come on top. */
export const categorize = (t: Tx, ctx?: CategoryContext): Category => {
  const text = fold(`${t.counterparty} ${t.title}`);
  const taxes = taxText(text);
  const business = Boolean(ctx?.business);
  if (t.amount.minor > 0) {
    if (OWN.test(text)) return "own_transfer";
    // Cash put in at a machine or a branch is money coming in (cash taken out is "cash" spending), not a move between accounts.
    if (/wplatomat|wplata gotowk|cash deposit|\bcdm\b/.test(text)) return "cash";
    // A customer paying an invoice by split payment: income, not a tax (the "/VAT/" in the title is the invoice's VAT).
    if (isSplitPayment(t.title) && fold(t.counterparty).trim() !== "nieznany") return "income";
    if (TAXES.test(taxes) || /zwrot podatku|800\s?\+|swiadczeni|zasilek|\bmops\b|\bgops\b/.test(taxes)) return "taxes";
    // A company paid for an invoice: income, also from a sole trader who reads like a person.
    if (business && INVOICE.test(text) && !/zwrot|refund|nadplat/.test(text)) return "income";
    if (/wynagrodzenie|pensja|salary|payroll|premia/.test(text)) return business ? "income" : "salary";
    // Interest the bank paid is income; the spending page shows it with the bank's costs.
    if (fromBank(t) && INTEREST.test(text)) return "income";
    // Friends paying back are people, whatever the title says ("Netflix za październik").
    if (toPerson(t)) return "people";
    if (rule(text) === "insurance") return "insurance";
    // A platform paying the user out (X's creator payouts) is income, not money back.
    if (/payout|paid features|revenue share|wyplata srodkow/.test(text)) return "income";
    // Money back from a shop or a service: a refund, as the title says or as the merchant shows.
    if (/zwrot|refund|reklamacj|chargeback|storno|anulowan/.test(text) || rule(text)) return "refunds";
    return "income";
  }
  if (OWN.test(text)) return "own_transfer";
  if (TAXES.test(taxes)) return "taxes";
  // The bank's own charges, and the interest on an overdraft.
  if (fromBank(t) && (BANK_FEE.test(text) || INTEREST.test(text))) return "bank_fees";
  if (PROFESSIONAL.test(text)) return "professional";
  if (business && MARKETING.test(text)) return "marketing";
  const found = (business ? COMPANY_RULES.find(([, re]) => re.test(text))?.[0] : undefined) ?? rule(text);
  const byRule = found && business ? companyCategory(found, text) : found;
  // On a company's list "other" is no answer yet: an invoice below still makes it a supplier's.
  if (byRule && byRule !== "other") return byRule;
  // Pay: a company's to its people; anyone's under a contract of mandate.
  if (PAYROLL.test(text) && (business || toPerson(t))) return business ? "payroll" : "people";
  // A company paying an invoice to a supplier or contractor (a sole trader too, who reads like a person).
  if (business && INVOICE.test(text)) return "contractors";
  return toPerson(t) ? "people" : "other";
};
