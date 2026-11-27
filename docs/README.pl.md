# Fizen Categories

**Na co poszły te pieniądze?** Kategorie transakcji z polskich banków, sprzedawca stojący za płatnością kartą i czytelne nazwy kontrahentów. Same reguły: bez AI, bez sieci, bez zależności.

[English](../README.md)

Open Banking daje transakcje, ale nie ich znaczenie: kwotę, nazwę uciętą przez bank, tytuł wpisany przez terminal (`ZABKA Z9011 K.1`, `ANTHROPIC* CLAUDE SUB`, `/VAT/230,00/IDC/...`). Ta biblioteka przypisuje każdej z nich jedną z 30 kategorii, tak jak ludzie i firmy myślą o swoich wydatkach. To te same reguły, których [Fizen](https://fizen.com) używa we własnych aplikacjach, otwarte, żeby można było z nich korzystać, sprawdzać je i poprawiać.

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

## Co rozpoznaje

- **Polskich sprzedawców i usługi**: sklepy, paliwo, transport, telekomunikację i energię, ubezpieczycieli, banki, streaming, oprogramowanie, podróże. Typowe pułapki są obsłużone: „Uber Eats” to jedzenie, a „Uber” transport; „Google Play” to oprogramowanie, a „Play” rachunek za telefon; „PKO BP Leasing” to nie stacja BP; „SP ZOO” to forma spółki, a nie sklep zoologiczny.
- **Osoby i firmy**: przelew do nazwy złożonej z dwóch do czterech zwykłych słów to osoba; forma prawna (`SA`, `sp. z o.o.`, `GmbH`) albo instytucja już nie. Znajomy oddający za Netflixa to osoba, a nie rozrywka.
- **Wpływy**: wynagrodzenie, zwroty, wypłaty z platform, odsetki, zwroty podatku i świadczenia.
- **Opłaty samego banku**: prowizje i odsetki od debetu, odróżnione od płatności, które tylko mają w tytule słowo „opłata”.
- **Rachunki firmowe** (`{ business: true }`): lista kosztów firmy (wynagrodzenia, podwykonawcy, biuro, sprzęt, marketing, księgowość i prawo), faktury rozpoznawane po numerach, numery KSeF jako tytuły i podzielona płatność (MPP) czytana jako zapłata faktury, a nie podatek.
- **Ruchy własnych pieniędzy**: przelewy między własnymi rachunkami, wymiana walut, oszczędności, zasilenie rachunku maklerskiego, przeniesienia na rachunek VAT firmy i z powrotem oraz rata kredytu, którą bank pobiera na własny rachunek kredytowy klienta.

## Instalacja

```bash
npm install fizen-categories
```

Node.js 20 lub nowszy. Moduł ES, typy TypeScript w paczce.

## Użycie

### Dowolne dane z banku

```ts
import { categorize, type TransactionInput } from "fizen-categories";

const tx: TransactionInput = {
  counterparty: "Tauron Sprzedaż", // nazwa drugiej strony; "Nieznany" albo "", gdy bank jej nie podaje
  counterpartyIban: "PL61109010140000071219812874", // opcjonalnie
  title: "Energia elektryczna, prognoza",
  amount: { minor: -18000 }, // w groszach, ujemna dla wydatków
};
categorize(tx); // "bills"
```

### Transakcje z Fizen API

Transakcje z [Fizen API](https://docs.fizen.com) (`GET /ais/{bank}/transactions`) można podać bez zmian. Biblioteka odczyta kierunek, odetnie adres od nazwy drugiej strony, zapisze jej rachunek jako IBAN i nazwie płatność kartą po sprzedawcy:

```ts
import { categorizeFizenTransaction, fromFizenTransaction } from "fizen-categories";

for (const t of response.transactions) {
  const tx = fromFizenTransaction(t); // { counterparty: "Żabka", counterpartySource: "title", title, amount }
  console.log(tx.counterparty, categorizeFizenTransaction(t));
}
```

Dla rachunku firmy podaj `{ business: true }` jako drugi argument.

### Cała lista, tak jak w Fizen

`categorizeAll` daje ten sam wynik co aplikacje Fizen: wie, które rachunki należą do użytkownika, więc przelewy między nimi nie są ani wpływem, ani wydatkiem, i rozpoznaje po kwotach podzieloną płatność (MPP), którą bank przysłał bez żadnych opisów.

```ts
import { categorizeAll } from "fizen-categories";

const out = categorizeAll(transactions, {
  // rachunki, z których pochodzą transakcje: `id` to to, co transakcja podaje w `accountId`
  accounts: [
    { id: "acc-1", iban: "PL61109010140000071219812874", holder: "JAN KOWALSKI" },
    { id: "acc-2", iban: "PL45114011080000123456001003", vatAccount: true }, // rachunek VAT firmy
  ],
  business: true, // rachunki firmy
});
// każda transakcja dostaje `category`; przeniesienia VAT także `vat: true`, a `vatFor` wskazuje płatność, z której VAT pochodzi
```

Każda transakcja potrzebuje `id`, `accountId`, `bookedAt` (`RRRR-MM-DD`), `counterparty`, `title` i `amount: { minor, currency }`; `counterpartyIban`, gdy bank go podaje. Transakcji z ustawionym `categoryBy` (kategorię wybrał użytkownik) reguły podzielonej płatności nie zmieniają.

### Własne rachunki, pojedynczo

To, czy przelew przenosi pieniądze między rachunkami tej samej osoby, zależy od tego, które rachunki są jej, więc biblioteka o nie pyta:

```ts
import { isOwnMove, isBankLoanPayment, isVatAccountMove } from "fizen-categories";

const own = { ibans: new Set(["PL61109010140000071219812874"]), holders: ["JAN KOWALSKI"] };
isOwnMove({ counterparty: "KOWALSKI JAN" }, own); // true: imię i nazwisko posiadacza, w dowolnej kolejności
isVatAccountMove(tx, accountIban, { business: true }); // przeniesienie na rachunek VAT firmy albo z niego
```

Takie ruchy oznaczaj jako `own_transfer`, żeby nie liczyły się ani jako wpływy, ani jako wydatki.

### Nazwy kategorii i wybór

```ts
import { CATEGORIES, categoryLabel, choicesFor } from "fizen-categories";

categoryLabel("pl", "housing"); // "Mieszkanie"
categoryLabel("pl", "housing", true); // "Biuro i najem": nazwa dla firmy
choicesFor("out"); // kategorie, które osoba może wybrać dla wydatku, po kolei
choicesFor("in", true); // kategorie firmy dla wpływu
```

### Nazwy kontrahentów

| Funkcja | Zwraca |
| --- | --- |
| `merchantFromTitle(title)` | Sprzedawcę z płatności kartą: `"OPENAI *CHATGPT SUBSCR"` to `"OpenAI"`, `"PAYPAL *STEAM GAMES"` to `"Steam Games"`; `undefined`, gdy tytuł nikogo nie nazywa |
| `tidyMerchant(name)` | Zwykłą nazwę sprzedawcy: `"LinkedIn*P1234567890"` to `"LinkedIn"` |
| `cleanParty(name)` | Nazwę firmy ze skróconą formą prawną i bez adresu |
| `partyName(nameAddress)` | Nazwę bez adresu, który banki dopisują po niej |
| `partyInTitle(title)` | Kogo bank wskazuje w tytule własnej operacji (`"... dla: NACZELNIK URZĘDU SKARBOWEGO"`) |
| `cashDeposit(title)` | Nazwę wpłatomatu |

## Kategorie

| Id | Nazwa | Osoba | Firma |
| --- | --- | :---: | :---: |
| `groceries` | Zakupy spożywcze | ✓ |  |
| `eating_out` | Jedzenie na mieście i dostawy | ✓ |  |
| `shopping` | Zakupy | ✓ |  |
| `transport` | Transport i samochód | ✓ | Samochody i transport |
| `housing` | Mieszkanie | ✓ | Biuro i najem |
| `loans` | Kredyty i raty | ✓ | Leasing i finansowanie |
| `bills` | Rachunki i telekomunikacja | ✓ | Media i telekomunikacja |
| `insurance` | Ubezpieczenia | ✓ | ✓ |
| `health` | Zdrowie i sport | ✓ |  |
| `personal_care` | Uroda i higiena | ✓ |  |
| `entertainment` | Rozrywka i media | ✓ |  |
| `it_services` | Oprogramowanie i usługi IT | ✓ | Oprogramowanie i IT |
| `travel` | Podróże | ✓ | Podróże służbowe |
| `education` | Edukacja i dzieci | ✓ |  |
| `pets` | Zwierzęta | ✓ |  |
| `donations` | Darowizny i zbiórki | ✓ |  |
| `taxes` | Podatki, ZUS i opłaty urzędowe | ✓ | Podatki i ZUS |
| `bank_fees` | Opłaty bankowe | ✓ | ✓ |
| `contractors` | Usługi i podwykonawcy | ✓ | Podwykonawcy i usługi obce |
| `professional` | Księgowość, prawo i doradztwo | ✓ | ✓ |
| `payroll` | Wynagrodzenia | ✓ | ✓ |
| `equipment` | Sprzęt i wyposażenie |  | ✓ |
| `marketing` | Marketing i sprzedaż |  | ✓ |
| `cash` | Gotówka | ✓ | ✓ |
| `people` | Osoby prywatne | ✓ | ✓ |
| `own_transfer` | Przelewy własne | ✓ | ✓ |
| `salary` | Wynagrodzenie | ✓ |  |
| `refunds` | Zwroty | ✓ | ✓ |
| `income` | Inne wpływy | ✓ | ✓ |
| `other` | Inne | ✓ | Inne koszty |

Na rachunku firmy to, co nie jest kosztem firmy (sklep spożywczy, kino), trafia do `other`, a zakupy w sklepie do `equipment`.

## Jak to działa

Każda reguła czyta razem nazwę kontrahenta i tytuł, małymi literami i bez polskich znaków (`ŻABKA` i `zabka` to to samo). Wpływy i wydatki mają osobną kolejność sprawdzeń; dla wydatków wygrywa pierwsza pasująca reguła, więc kolejność w [`src/categories.ts`](../src/categories.ts) ma znaczenie i jest opisana w komentarzach. Każda reguła wzięta z tego, jak naprawdę pisze dany bank, ma test na zmyślonym przykładzie.

Czego reguły nie mogą wiedzieć, tego nie zgadują: przelew do nieznanej firmy to `other`. Pozwól użytkownikom poprawić kategorię i stawiaj ich wybór ponad regułami (Fizen zapamiętuje wybór dla jednej transakcji albo dla kontrahenta w danym kierunku, także na przyszłość).

## Zastrzeżenia

To oprogramowanie open source na [licencji Apache 2.0](../LICENSE), udostępniane **w stanie, w jakim jest, bez żadnej gwarancji**. Nie jest częścią usługi Fizen API i nie obejmują go umowy ani wsparcie Fizen. Kategorie to najlepsze przypuszczenie na podstawie reguł i **mogą być błędne**: nie opieraj na nich samych decyzji podatkowych, księgowych, kredytowych ani prawnych. Za sposób użycia wyników i za każdą zmienioną wersję odpowiadasz Ty. Jedyne oficjalne źródła to to repozytorium i paczka npm [`fizen-categories`](https://www.npmjs.com/package/fizen-categories).

## Współpraca

Brakuje sprzedawcy albo transakcja trafia do złej kategorii? Otwórz zgłoszenie albo pull request z regułą i testem. **Używaj zmyślonych nazw, numerów rachunków i kwot, nigdy prawdziwych danych osób.** Szczegóły w [CONTRIBUTING.md](../CONTRIBUTING.md).

## Zobacz też

- [Fizen API](https://docs.fizen.com): dostęp do informacji o rachunkach (PSD2 AIS) w bankach w Polsce i Europie Środkowej.
- [fizen-mcp](https://github.com/fizen-com/fizen-mcp): serwer MCP dla Fizen API, dla asystentów AI do programowania.

---

FIZEN Sp. z o.o., dostawca usługi dostępu do informacji o rachunku pod nadzorem KNF (AISP13/2022). [fizen.com](https://fizen.com)
