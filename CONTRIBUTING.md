# Contributing

Thanks for helping categorize Polish bank transactions better. Issues and pull requests are welcome, in English or Polish.

## Reporting a wrong category

Open an [issue](https://github.com/fizen-com/fizen-categories/issues) with the counterparty, the title, the direction (in or out), whether it is a company's account, the category you got and the one you expected.

**Never paste a real person's name, account number, address or full transaction.** Rewrite the example with made-up details that still show the problem (keep the merchant's name and the shape of the title).

## Changing a rule

```bash
npm install
npm run typecheck
npm test
```

- Add a test next to the rule's case in `test/`, with made-up names, account numbers and amounts. A test that shows the bank's exact way of writing is the best explanation of a rule.
- For money out, the first rule that matches wins: put a specific rule before a general one ("Uber Eats" before "Uber") and say why in a comment.
- Write a bare word with `\b` (`\bplay\b`), or it will match inside other words.
- Rules read folded text: lower case, no Polish letters (`ł` is `l`). Write them that way.
- No runtime dependencies, no network, no AI: the package must stay small and give the same answer every time.

## License

By contributing you agree that your contribution is licensed under the [Apache License 2.0](LICENSE).
