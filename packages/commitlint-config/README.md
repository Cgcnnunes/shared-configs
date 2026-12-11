# @cgcnnunes/commitlint-config

A Commitlint 21 configuration factory. Requires Node >=24.0.0 <25.0.0 (24.x LTS). ESM only.

```js
// commitlint.config.mjs in each consuming application
import { createCommitlintConfig } from '@cgcnnunes/commitlint-config';

export default createCommitlintConfig({ appName: 'READER' });
```

For another app, change only appName:

```js
export default createCommitlintConfig({ appName: 'MY-APP' });
```

Accepted subjects:

```text
feat(READER-00001): add settings
fix(MY-APP-00042): handle an expired session (#109)
dep(READER-00000): bump eslint from 9 to 10
```

Rules:

- Types: feat, chore, refactor, fix, doc, with an ID from 00001 to 99999.
- Dependency updates use type dep with the reserved ID 00000, for example as a Dependabot
  `commit-message.prefix`. ID 00000 is valid only for dep, and dep accepts no other ID.
- Required scope: the configured app name plus a hyphen and exactly five digits.
- App names contain uppercase ASCII letters/digits and single internal hyphens; start with a letter.
- Description starts with an ASCII lowercase letter and has at most 120 characters. The type and
  scope do not count towards this limit.
- Subjects may end with a parenthesis, such as a squash-merge `(#109)` suffix.
- Bodies and footers are allowed. Merge/revert/fixup subjects and breaking-change `!` syntax are not
  exempt; use a valid subject and a BREAKING CHANGE footer.

This validates the format, not Git history. It does not allocate numbers, require an increasing
sequence, name branches, restrict dep to dependency branches, enforce documentation changes or
install hooks. Keep history- and branch-dependent rules in each app. Merge local inline rules into
the returned plugin's rules object and merge their rule configuration; do not append a second inline
plugin, because Commitlint replaces inline entries. See the repository README for the tested
composition example. Commitlint skips completely empty messages before custom rules run; Git
normally rejects them.

See the repository README for installation and enforcement examples.

License: UNLICENSED; all rights reserved. Public availability is not an open-source permission
grant.
