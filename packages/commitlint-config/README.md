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

- Types: feat, chore, refactor, fix, doc, with an ID from 00000 to 99999.
- Dependency updates use type dep with the reserved ID 00000, for example as a Dependabot
  `commit-message.prefix`. dep accepts no other ID.
- Required scope: the configured app name plus a hyphen and exactly five digits.
- App names contain uppercase ASCII letters/digits and single internal hyphens; start with a letter.
- Description must not be blank or start with an uppercase letter; it may start with a lowercase
  letter, a digit, a symbol or a space (`add settings`, `2fa support`). It has at most 120
  characters; the type and scope do not count towards this limit.
- Subjects may end with a parenthesis, such as a squash-merge `(#109)` suffix.
- Bodies and footers are allowed. Merge/revert/fixup subjects and breaking-change `!` syntax are not
  exempt; use a valid subject and a BREAKING CHANGE footer.

To also check commits against the branch they belong to, pass `branch`. The app decides where the
branch comes from, because a hook, a rebase and a CI pull request run see it differently:

```js
import { execFileSync } from 'node:child_process';
import { createCommitlintConfig } from '@cgcnnunes/commitlint-config';

const branch =
  process.env.COMMIT_BRANCH ??
  execFileSync('git', ['symbolic-ref', '--quiet', '--short', 'HEAD'], { encoding: 'utf8' }).trim();

export default createCommitlintConfig({ appName: 'READER', branch });
```

With `branch` set:

- Branch `reader-00042` (lowercase app name, ID 00000-99999) requires scope `READER-00042`; dep is
  rejected.
- Branches starting with `dependabot/` require `dep(READER-00000)`.
- Any other branch, including `main`, is rejected. Do not pass `branch` when linting commits that
  are already on main.

This validates the format and, optionally, the branch, not Git history. It does not allocate
numbers, require an increasing sequence, read the branch itself, enforce documentation changes or
install hooks. Keep history-dependent rules in each app. Merge local inline rules into the returned
plugin's rules object and merge their rule configuration; do not append a second inline plugin,
because Commitlint replaces inline entries. See the repository README for the tested composition
example. Commitlint skips completely empty messages before custom rules run; Git normally rejects
them.

See the repository README for installation and enforcement examples.

License: UNLICENSED; all rights reserved. Public availability is not an open-source permission
grant.
