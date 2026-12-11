# Changelog

Versions apply only to @cgcnnunes/commitlint-config.

## Unreleased

## 1.0.0 (2026-12-11)

- **Breaking:** appName must be uppercase (for example READER or MY-APP), and scopes use it as
  written: `feat(READER-00001): add settings`. Lowercase app names and scopes are rejected.
- **Breaking:** the 120-character limit now applies to the description only, not the whole subject.
- Add the dep type for dependency updates, valid only with the reserved ID 00000, such as
  `dep(READER-00000): bump eslint`.
- Allow ID 00000 for every type, for example `feat(READER-00000): add settings`, and branch
  `reader-00000` when `branch` is set. IDs now range from 00000 to 99999.
- Allow descriptions that start with a digit, a symbol or a space, such as `2fa support`. Only an
  uppercase first letter or a blank description is rejected.
- Allow subjects that end with a parenthesis, such as a squash-merge `(#109)` suffix.
- Add an optional `branch` option. When set, a `reader-00042` branch requires scope `READER-00042`,
  a `dependabot/*` branch requires `dep(READER-00000)`, dep is rejected on other branches, and any
  other branch name is rejected. Omit it to check the subject format only.

## 0.1.0 (2026-11-10)

- Require Node >=24.0.0 <25.0.0 (24.x LTS).
- Add a Commitlint factory with configurable app slugs and five-digit commit scopes.
- Validate allowed types, lowercase initial descriptions and the 120-character subject limit.
- Provide an ESM export and TypeScript declaration.
