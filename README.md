# Shared configs

Versioned tooling packages for applications owned by Cgcnnunes. Each application installs a
published version and keeps its runtime, deployment and Git-history policies local. This repository
does not change consumer repositories automatically.

New to this repository? Start with the [step-by-step guides](#step-by-step-guides) to release a new
version, add a dependency or publish a new package.

| Package                      | Purpose                                                   |
| ---------------------------- | --------------------------------------------------------- |
| @cgcnnunes/eslint-config     | JavaScript and strict, type-aware TypeScript flat configs |
| @cgcnnunes/prettier-config   | Shared Prettier formatting                                |
| @cgcnnunes/commitlint-config | App-specific five-digit commit scope factory              |

## Status and compatibility

Each package has an independent version and its own [changelog](CHANGELOG.md). Initial versions are
all 0.1.0, but future versions do not need to match. Current versions: eslint-config 0.1.0,
prettier-config 1.0.0 and commitlint-config 1.0.0. Owning the GitHub username does not establish npm
scope ownership. Confirm access to the cgcnnunes npm account before publishing.

Requires Node 24.x LTS (`>=24.0.0 <25.0.0`), npm 10+, and ESM configuration files. Tested tool
majors: ESLint 10, Prettier 3 and Commitlint 21. TypeScript must be >=4.8.4 and <6.1.0;
development/tests use 6.0.x because the current parser does not support TypeScript 7. Peer ranges
declare supported versions; upgrade them with compatibility tests.

These are JavaScript configuration modules with TypeScript declarations, not an application
requiring a compile step. React-specific rules, Cloudflare globals, tsconfig presets and reusable
consumer workflows are not provided. This repository includes a manual per-package release workflow.

## Use in an app

After publication:

```sh
npm install --save-dev --save-exact @cgcnnunes/eslint-config@0.1.0 @cgcnnunes/prettier-config@1.0.0 @cgcnnunes/commitlint-config@1.0.0
npm install --save-dev eslint@10 prettier@3 @commitlint/cli@21 globals@17 typescript@~6.0.3
```

For the current dependency tree, add this override to the consuming application's root package.json,
then run npm install:

```json
{
  "overrides": {
    "minimatch": "^11.0.1"
  }
}
```

This avoids the glob amplification advisory GHSA-g3hv-75wg-m249 in transitive lint tooling. npm
overrides in this repository do not propagate through published packages. The isolated consumer test
uses the same override and exercises lint compatibility. Keep it until all upstream ranges resolve
to patched versions; merge with existing root overrides rather than replacing them.

Omit TypeScript and the TypeScript preset in JavaScript-only apps. Omit unused config packages and
their tools. Commit the lockfile and use npm ci in CI.

Create eslint.config.mjs:

```js
import { createJavaScriptConfig } from '@cgcnnunes/eslint-config';
import { createTypeScriptConfig } from '@cgcnnunes/eslint-config/typescript';
import globals from 'globals';

export default [
  { ignores: ['coverage/**', 'dist/**'] },
  ...createJavaScriptConfig({ globals: globals.node }),
  ...createTypeScriptConfig({
    globals: globals.browser,
    tsconfigRootDir: import.meta.dirname,
  }),
];
```

Choose runtime globals per file group. For example, split browser and server TypeScript into
separate factory calls with different files patterns. Include linted TypeScript files in the app's
tsconfig; projectService resolves their projects. Keep app-specific ignores and rule overrides
local.

Add `"prettier": "@cgcnnunes/prettier-config"` to the application's package.json. Remove a
conflicting old Prettier config when adopting the package, or explicitly import and extend it in
prettier.config.mjs.

Create commitlint.config.mjs:

```js
import { createCommitlintConfig } from '@cgcnnunes/commitlint-config';

export default createCommitlintConfig({ appName: 'READER' });
```

Change appName for each app, in uppercase, for example MY-APP. This accepts
`feat(READER-00001): add settings` or, for MY-APP, `fix(MY-APP-00042): handle an expired session`.
Allowed types are feat, chore, refactor, fix and doc with exactly five digits (00000-99999), plus
dep for dependency updates with the reserved ID 00000, such as `dep(READER-00000): bump eslint`. The
description must not be blank or start with an uppercase letter (`2fa support` is fine) and has at
most 120 characters; the type and scope do not count towards the limit. Subjects may end with a
parenthesis, such as a squash-merge `(#109)` suffix. Pass the optional `branch` (for example from
`COMMIT_BRANCH` in CI or `git symbolic-ref` in a hook) to also require the scope to match a
`reader-00042` branch and `dep(READER-00000)` on `dependabot/*` branches; see the package README. It
never checks increasing numbers.

To retain an app's local history rule, compose both plugins and rules:

```js
const shared = createCommitlintConfig({ appName: 'READER' });

export default {
  ...shared,
  plugins: [{ rules: { ...shared.plugins[0].rules, ...localHistoryPlugin.rules } }],
  rules: { ...shared.rules, 'local-sequence': [2, 'always'] },
};
```

Here localHistoryPlugin is the app's existing rule implementation. Merge inline rules into one
plugin: Commitlint replaces separate inline plugin entries rather than combining them. Commitlint
skips completely empty messages before custom rules run; Git normally rejects empty messages itself.
Importing a package does not install hooks or make CI enforce rules. Configure commit-msg to run
`npx --no-install commitlint --edit "$1"` in your chosen hook manager and validate the actual commit
range or squash PR title in CI. For a manual check:

```sh
echo "feat(READER-00001): add settings" | npx --no-install commitlint
```

## Develop and validate

Use Node 24.x locally; [.nvmrc](.nvmrc) selects that major. Install and activate Node 24 in your
version manager before running npm commands. Both validation and release workflows read this file
and select the latest available 24.x patch, without a multi-version matrix. The packages declare
compatibility with the full 24.x range, but CI does not separately test its minimum version.
[.npmrc](.npmrc) enables engine-strict so npm installs reject unsupported Node versions.

Each published package declares `engines.node: ">=24.0.0 <25.0.0"`: the minimum is inclusive and the
maximum exclusive. npm reads this metadata when consumers install the package, warning about
unsupported runtimes by default. To reject incompatible installs, consuming repositories should also
commit a root `.npmrc` containing `engine-strict=true`. This repository's .npmrc is not inherited by
consumers. Version files select Node; package engine metadata declares compatibility.

```sh
npm ci
npm run lint:fix
npm run format
npm run verify
```

Verify checks formatting, lint, behavioral tests and an isolated packaging test. The latter packs
all three workspaces, installs their tarballs and peer tools in a temporary consumer outside this
repository, then tests real ESLint, Prettier, Commitlint and declaration imports. It needs npm
registry access and Git, and removes its own temporary directories afterward. A separate isolated
workspace check verifies that a Commitlint-only version bump preserves the other package versions
and their lockfile records. No consumer app is modified.

Both workflows cache npm downloads through setup-node, keyed by runner OS/architecture and the root
lockfile. Clean npm ci installs still run every time. Installs prefer cached downloads and fetch
missing packages from the registry; the isolated consumer test uses the same npm cache. Neither
node_modules nor verification results are cached, and cache hits never bypass release safeguards.
GitHub cache branch scoping applies: PR caches do not become trusted main-branch release caches. The
--prefer-offline flag skips freshness checks for cached downloads; it does not disable network
access. npm ci still honors exact lockfile versions and verifies downloaded package integrity.

Tests cover configurable app scopes, malformed subjects and exact length limits, formatting, sorting
and semantic lint rules, explicit runtime globals, typed linting and tsconfig paths, local overrides
and published exports/declarations. Release tests cover version/changelog checks, publication
ordering, conflicts, artifact integrity and partial-release recovery without contacting npm or
GitHub. Workflow policy tests parse YAML structurally rather than depending on its formatting.

### Unit-test naming conventions

Prefix every test double with `mock` followed by the mocked subject in PascalCase, such as
`mockRequest`, `mockRun`, `mockPause` or `mockPublished`. This applies to replacement functions,
stubbed values, simulated state, mock options, dependency bundles and mock factories. Prefix spies
and recorded observations with `spy`, such as `spyRequest` or `spyCalls`. When a replacement both
simulates behavior and records calls, use `mock` for the replacement and `spy` for its call history.
Preserve production interface keys through explicit mappings, for example
`{ request: mockRequest }`. Ordinary test inputs, real filesystem fixtures, assertions and helpers
that invoke real implementations do not need either prefix. Follow this convention for all new and
modified unit tests.

## Step-by-step guides

Follow these guides in order, without skipping steps. Each links to the detailed rules further down
if you want to know why a step exists. The examples change `@cgcnnunes/prettier-config` on branch
`config-00042`; replace the package name, branch ID and versions with your own.

### Before you start (once per computer)

1. Install [fnm](https://github.com/Schniz/fnm) and Node 24, which also gives you npm 11:

   ```powershell
   fnm install 24
   fnm env --shell powershell | Out-String | Invoke-Expression
   fnm use 24
   node --version   # v24.x
   npm --version    # 11.x; older npm versions do not have the npm trust command
   ```

   Run `fnm use 24` again in every new terminal before using npm in this repository.

2. Install the [GitHub CLI](https://cli.github.com/) and sign in with `gh auth login`.
3. Clone the repository and install its dependencies with `npm ci`.

Only the npm account owner (cgcnnunes) can publish packages and approve releases. If that is not
you, do every step up to merging the pull request, then ask the owner to do the publishing steps.

### Guide 1: change a package and release a new version

1. **Start from the latest main.**

   ```sh
   git switch main
   git pull --ff-only
   npm ci
   ```

2. **Pick the next branch ID.** List the IDs already used and take the next unused number:

   ```sh
   git fetch --all
   git branch -a
   git log --all --format=%s | grep -oiE 'config-[0-9]{5}' | sort -u | tail -1
   ```

   If the highest ID is `00041`, create branch `config-00042`:

   ```sh
   git switch -c config-00042
   ```

3. **Make your change** in `packages/<package>/`, and add or update tests in `tests/`.
4. **Describe the change** in the package's `CHANGELOG.md`, under `## Unreleased`. Write it for the
   people who use the package: what changes for them, and what they must do.
5. **Decide the version type.** Ask: "could an app that passes today fail after upgrading?"

   | Version | When                                                                          | Example         |
   | ------- | ----------------------------------------------------------------------------- | --------------- |
   | Major   | Yes: a new rule on by default, a changed default, a dropped Node/tool version | `1.4.2 → 2.0.0` |
   | Minor   | No, and something new is added that apps can choose to use                    | `1.4.2 → 1.5.0` |
   | Patch   | No, it only fixes something                                                   | `1.4.2 → 1.4.3` |

   Even while a package is below 1.0.0, breaking changes are Major. If you are unsure, choose Major.
   If you only change this repository (tests, docs, workflows) and not what a package ships, there
   is no new version: skip steps 6 and 7 and select **No release** in step 10.

6. **Bump the version** of that one package only (here a minor bump):

   ```sh
   npm version minor --workspace @cgcnnunes/prettier-config --no-git-tag-version
   ```

   This updates the package's `package.json` and the root `package-lock.json`. Never edit other
   packages' versions.

7. **Date the changelog.** Rename the notes you wrote under `## Unreleased` into a heading with the
   new version and today's date, and keep an empty `## Unreleased` above it:

   ```md
   ## Unreleased

   ## 0.2.0 (2026-12-11)

   - Add the new option.
   ```

8. **Check everything locally.** All three commands must succeed:

   ```sh
   npm run lint:fix
   npm run format
   npm run verify
   ```

9. **Commit and push.** The scope is the branch name in uppercase, the type is one of feat, chore,
   refactor, fix or doc, and the description must not start with an uppercase letter:

   ```sh
   git add -A
   git commit -m "feat(CONFIG-00042): add the new option"
   git push -u origin config-00042
   ```

10. **Open a pull request** with the same kind of title, for example with
    `gh pr create --title "feat(CONFIG-00042): add the new option"`. In the PR description, tick
    exactly one box per package: your version type for the package you changed, and **No release**
    for every other package.
11. **Wait for the PR validation check to pass**, get the PR reviewed, then merge it. Fix anything
    PR validation reports by pushing more commits to the same branch, with the same `CONFIG-00042`
    scope.
12. **Wait for PR validation to pass on main** after the merge (GitHub → Actions → PR validation).

The remaining steps are done by the npm account owner.

13. **First automated release of this package only:** connect the package to the release workflow.
    Run this once per package, at most 2 days before step 14, because npm expires the connection if
    it is not used within 2 days. Later releases skip this step.

    ```sh
    npm trust github @cgcnnunes/prettier-config --file release.yml --repo Cgcnnunes/shared-configs --env npm --allow-publish
    ```

    npm asks you to confirm with two-factor authentication in your browser. Check the result with
    `npm trust list @cgcnnunes/prettier-config`.

14. **Publish.** On GitHub, open Actions → **Release package** → **Run workflow**. Choose branch
    `main`, choose the package, leave **recover** unchecked, and start it. Approve the `npm`
    environment deployment when GitHub asks. Or, from a terminal:

    ```sh
    gh workflow run release.yml --ref main -f package=prettier-config -f recover=false
    ```

15. **Check the release.** The run must succeed, and all of these must show the new version:

    ```sh
    npm view @cgcnnunes/prettier-config version
    git fetch --tags && git tag --list "prettier-config-v*"
    gh release list
    ```

    If the run failed after publishing, do not publish again: follow
    [Recover a partial release](#recover-a-partial-release).

16. **Use the new version in an app** through a normal pull request in that app:

    ```sh
    npm install --save-dev --save-exact @cgcnnunes/prettier-config@0.2.0
    ```

### Guide 2: add or upgrade a dependency

Find out which kind of dependency you need before installing anything:

| Kind                       | What it is                                                      | Example              | New version? |
| -------------------------- | --------------------------------------------------------------- | -------------------- | ------------ |
| Package `dependencies`     | Code a package imports; installed automatically for apps        | an ESLint plugin     | Yes          |
| Package `peerDependencies` | A tool the app installs itself, in a range the package supports | `eslint`, `prettier` | Yes          |
| Root `devDependencies`     | Tools only this repository uses, for tests and checks           | `js-yaml`            | No           |

1. Follow Guide 1, steps 1 and 2, to update main and create a branch.
2. Install or upgrade it.
   - A package dependency:

     ```sh
     npm install eslint-plugin-example@^1.2.0 --workspace @cgcnnunes/eslint-config
     ```

   - A peer dependency: edit the `peerDependencies` range in the package's `package.json` by hand,
     then run `npm install`. Apps must install the tool themselves, so add it to the install command
     in [Use in an app](#use-in-an-app).
   - A tool for this repository only, from the repository root:

     ```sh
     npm install --save-dev js-yaml@^4.3.2
     ```

   To see what can be upgraded, run `npm outdated`. Upgrade one dependency at a time.

3. Run `npm run verify`. Read the dependency's changelog for breaking changes.
4. Choose the version type with Guide 1, step 5. A new or upgraded package dependency that changes
   lint or format results is Major; one that changes nothing for apps is a Patch. Narrowing or
   dropping a peer range (for example no longer supporting ESLint 9) is Major; widening it (also
   supporting a new major) is Minor. A root devDependency is always **No release**.
5. Continue with Guide 1 from step 4 (or from step 8 for No release). Commit the changed
   `package.json` files together with `package-lock.json`.

### Guide 3: add a new package and publish it for the first time

1. **Check that the name is free** on npm. This must print a 404 error:

   ```sh
   npm view @cgcnnunes/example-config
   ```

2. Follow Guide 1, steps 1 and 2, to update main and create a branch.
3. **Create the package folder** `packages/example-config/` by copying `packages/prettier-config/`.
   Then edit each file:
   - `package.json`: change `name`, `description`, `repository.directory`, `exports`, `files` and
     the dependencies. Keep `"version": "0.1.0"`, `"license": "UNLICENSED"`, `"type": "module"`,
     `engines` and `publishConfig`.
   - `index.mjs` and `index.d.ts`: the configuration and its TypeScript types.
   - `README.md`: how an app installs and uses it.
   - `CHANGELOG.md`: a dated first entry, with an empty Unreleased section above it:

     ```md
     # Changelog

     Versions apply only to @cgcnnunes/example-config.

     ## Unreleased

     ## 0.1.0 (2026-12-11)

     - Add the example configuration.
     ```

   - `LICENSE`: keep it unchanged.

4. **Register the package name** in every list that names the packages:
   - `scripts/release.mjs` and `scripts/validate-pr.mjs`: the package lists at the top of each file.
   - `.github/workflows/release.yml`: the `package` input's options.
   - `.github/pull_request_template.md`: a new block of five release-type checkboxes.
   - `tests/runtime.test.mjs`, `tests/packaging.mjs` and `tests/pr-policy.test.mjs`: the package
     lists, plus a test that installs and uses the new package.
   - This README: the package table at the top and [Use in an app](#use-in-an-app).

5. Run `npm install` to add the package to `package-lock.json`, then `npm run verify`.
6. Commit, push and open a PR as in Guide 1, steps 9 to 12. Select **Initial release** for the new
   package and **No release** for the others. Merge it once PR validation passes.
7. **Publish it by hand the first time** (npm account owner only). The release workflow cannot
   publish a package that does not exist on npm yet. From the merged main:

   ```powershell
   git switch main
   git pull --ff-only
   npm ci
   npm run verify
   npm login --registry=https://registry.npmjs.org/ --auth-type=web
   npm whoami --registry=https://registry.npmjs.org/
   npm publish --workspace @cgcnnunes/example-config --access public
   ```

   npm can take a few minutes before the new package shows up in `npm view`.

8. **Create its tag and GitHub release** without publishing again: run **Release package** for the
   new package with **recover** checked, and approve it.

   ```sh
   gh workflow run release.yml --ref main -f package=example-config -f recover=true
   ```

9. From its next version on, release it with Guide 1. Step 13 (`npm trust`) applies to its first
   automated release.

## Releases and account setup

Use branches named `config-xxxxx`, with exactly five digits from 00001 to 99999 and no prefix or
slash. Allocate one unused ID per branch/PR by checking local/remote branches and existing commit
subjects; use the next unused number. Keep that ID, in uppercase, for every commit on the branch and
the PR title: for branch `config-00008`, use `feat(CONFIG-00008): add a preset` or
`fix(CONFIG-00008): correct a preset`. Do not increment the ID for subsequent commits in the same
PR. Allowed types are feat, chore, refactor, fix and doc; descriptions must not start with an
uppercase letter and must be at most 120 characters.

Only this repository uses appName CONFIG. Consumer apps keep their own appName and local Git
policies; the published Commitlint factory checks branches only when given one and never allocates
IDs. Repository PR validation checks branch names, PR titles and every non-merge commit introduced
by the PR. Git-generated merge commits are excluded. Existing merged history is not rewritten or
retroactively checked. There are no installed Git hooks. CI runs npm run verify on PRs and main
pushes; configure branch protection to require PR validation separately. Squash merges should retain
the validated PR title.

### One-time account and workflow setup

1. Sign in to the cgcnnunes npm account in your own terminal and configure npm two-factor
   authentication. Do not put tokens, recovery codes or credentials in this repository or chat.
2. Verify account ownership with npm whoami. Confirm all three scoped names are available and that
   public distribution under UNLICENSED is intended.
3. Create a GitHub environment named `npm`, restrict deployments to `main`, and optionally require
   approval. Ensure repository rules allow the release workflow's GITHUB_TOKEN to create package
   tags. Protect `main` with PR review and required validation checks.
4. Bootstrap each package with a first manual publication: npm trusted publisher settings are
   configured on existing packages. First prepare a dated 0.1.0 changelog entry as described below,
   merge the reviewed PR, then check out that exact main commit in a clean worktree. Run npm ci, npm
   run verify and npm pack --workspaces --dry-run before publishing:

   ```sh
   npm publish --workspace @cgcnnunes/eslint-config --access public
   npm publish --workspace @cgcnnunes/prettier-config --access public
   npm publish --workspace @cgcnnunes/commitlint-config --access public
   ```

   The private workspace root is not published. Publishing is not atomic; verify each
   package/version before retrying a partial failure. Use the recovery procedure below to create the
   initial tags and GitHub releases from the same commit.

5. In **each package's npm settings**, add a GitHub Actions trusted publisher:
   - Organization or user: `Cgcnnunes`
   - Repository: `shared-configs`
   - Workflow filename: `release.yml`
   - Environment: `npm`
   - Allow direct publishing with `npm publish`.

   Trusted publishing uses GitHub OIDC; no NPM_TOKEN or NODE_AUTH_TOKEN secret is required.
   Configure each publisher shortly before its first automated publication: npm currently requires
   validation by a successful publish within two days of configuration. Recovery does not publish
   and therefore does not validate this configuration. Recreate an expired publisher if needed. The
   workflow uses a GitHub-hosted runner, Node 24 and npm 11 (OIDC requires npm >=11.5.1). Keep the
   source repository public for provenance. Review the
   [npm trusted publishing requirements](https://docs.npmjs.com/trusted-publishers/) and
   [provenance transparency notice](https://docs.npmjs.com/generating-provenance-statements/) before
   enabling publication.

### Bootstrap a new package with staged publishing

Use this alternative to the first direct publication above when you want to review and approve the
initial npm artifact separately. Subsequent automated releases still use direct OIDC publishing.
Staged publishing requires npm >=11.15.0, Node 24.x for this repository, package publish access, and
an npm account with verified email and 2FA enabled for authorization and publishing.

1. Prepare and merge the new package through a reviewed PR. Include its manifest, exports,
   declarations, README, LICENSE, dated changelog and tests; update the root lockfile. Update
   package allowlists, PR-template selections and release-workflow choices to include the new
   package. The current Initial release selection supports the unpublished initial 0.1.0.
2. Create the GitHub `npm` environment restricted to main if it does not exist. Update local main
   with `git switch main` and `git pull --ff-only`. Activate Node 24 in your version manager. For
   PowerShell with fnm:

   ```powershell
   fnm env --shell powershell | Out-String | Invoke-Expression
   fnm use 24
   node --version
   npm --version
   ```

3. Run `npm ci`, `npm run verify` and `npm pack --workspaces --dry-run`. Confirm
   `git status --short` is empty, record `git rev-parse HEAD`, and wait for that commit's main-push
   validation to pass. Keep main at this commit until initial publication and recovery complete.
4. Authenticate locally:

   ```powershell
   npm login --registry=https://registry.npmjs.org/ --auth-type=web
   npm whoami --registry=https://registry.npmjs.org/
   ```

   Confirm the account owns the personal scope or has organization publish access. Complete
   authentication yourself; never copy credentials, verification codes or authentication links into
   Git, PR bodies or documentation.

5. Stage **one package at a time** from its directory. For example, from the repository root:

   ```powershell
   Push-Location packages\eslint-config
   npm stage publish . --access public --tag latest --registry=https://registry.npmjs.org/
   Pop-Location
   npm stage list @cgcnnunes/eslint-config
   ```

   Replace the package directory/name when adding another package. Record the stage ID returned by
   npm. A new package gets a public `0.0.0-stage` placeholder; the staged 0.1.0 artifact is not live
   until approved. A staged version reserves that version, so do not simultaneously retry direct
   publishing or stage the same version again.

6. Review with `npm stage view <stage-id>` or the npm website's **Staged Packages** tab. Confirm the
   package, version, public access, latest dist-tag and artifact checksum. Wait for automated
   validation to finish. Approve on the website, or run `npm stage approve <stage-id>` and complete
   its 2FA prompt yourself. The optional temporary challenge bypass is not needed.
7. Verify the approved version, substituting the actual package/version:

   ```powershell
   npm view @cgcnnunes/eslint-config@0.1.0 version dist.integrity --registry=https://registry.npmjs.org/
   ```

   Confirm 0.1.0 is live, not just the placeholder. Do not bump or reuse a version to troubleshoot
   an uncertain publication; inspect registry and stage state first.

8. Run **Release package** from main at the recorded commit, select that package and check
   **recover**. It compares the published tarball integrity against a fresh pack before creating the
   package tag and GitHub release. Repeat staging, review, approval and recovery for each package
   individually.
9. Configure the package's npm trusted publisher using the account/workflow/environment values above
   shortly before its first automated release. Allow direct `npm publish` for the existing release
   workflow. Staging and manual recovery do not validate the workflow's OIDC publisher.

If npm rejects a request, stop and inspect the explicit error. A publishing 404 alone does not
identify the cause: check the registry, account identity, scope permissions, email verification, 2FA
and package/stage state. For account restrictions or a temporary publishing hold, follow npm's
account notices and contact [npm support](https://www.npmjs.com/support) if necessary. Do not
disable 2FA, rotate through new package names, repeatedly retry, or assume a suspension duration.
Resolve the restriction before resuming; staged publishing does not bypass account restrictions.

### Prepare an independent release

Only bump and publish packages whose shipped content or compatibility changed. The private root
version is not a release train. For a compatible Commitlint-only fix, run from the repository root:

```sh
npm version patch --workspace @cgcnnunes/commitlint-config --no-git-tag-version
```

This updates that package's manifest and the root lockfile, leaving ESLint and Prettier versions
unchanged. For the first release, keep the prepared 0.1.0 version rather than bumping it.

Record changes under Unreleased in the affected package's CHANGELOG.md. When preparing publication,
move them into the selected version heading with its release date (YYYY-MM-DD); replace the initial
unreleased heading for a first publication. Keep the Unreleased section for future changes. Update
that package's README when adoption or behavior changes. Do not add entries or bump versions for
unaffected packages.

Run npm run lint:fix, npm run format and npm run verify, then commit the affected manifest,
changelog, documentation, tests, implementation and root lockfile together through a reviewed PR.

In the PR template, select exactly one release type for **each** package:

| Selection       | Required version change                                |
| --------------- | ------------------------------------------------------ |
| Major           | `1.2.3` → `2.0.0` (reset minor and patch)              |
| Minor           | `1.2.3` → `1.3.0` (reset patch)                        |
| Patch           | `1.2.3` → `1.2.4`                                      |
| Initial release | Keep unprepared initial `0.1.0`; prepare dated notes   |
| No release      | Keep version unchanged (including repository-only PRs) |

PR validation compares base/head manifests and the head lockfile against these selections and
requires dated, nonempty changelog notes for every release selection. Initial release is allowed
only while the base changelog still marks 0.1.0 as an unreleased initial version, or for a package
that does not exist on the base branch yet; a new package must be added at 0.1.0 with dated notes.
Select No release for unaffected packages. Changes may accumulate under Unreleased without
publishing. Checkboxes neither edit files nor trigger publication: prepare the bumps yourself using
`npm version major|minor|patch --workspace <package> --no-git-tag-version`.

The committed version determines both npm's version and the package-specific Git tag:
`@cgcnnunes/eslint-config@1.2.3` corresponds to `eslint-config-v1.2.3`. The components are
major.minor.patch, without zero-padding; a generic repository-wide `v1.2.3` tag is not used. The
release workflow never reads PR checkboxes or invents a second version.

### Publish the merged version

In GitHub Actions, open [Release package](.github/workflows/release.yml), select **Run workflow**,
choose branch `main` and the affected package, and leave **recover** unchecked. Approve the `npm`
environment deployment if configured. Repeat separately for any other changed packages.

The workflow checks out the immutable commit selected at dispatch, installs dependencies and runs
npm run verify. It rejects non-main runs, dirty worktrees, inconsistent manifest/lockfile versions,
unprepared changelogs, and existing npm versions, tags or GitHub releases. Only stable x.y.z
versions are supported; prereleases are intentionally not handled.

The separate PR validation workflow also runs on PRs and pushes to main. Release does not wait for
or inspect that workflow's result: its own full verification is the publication gate. Wait for the
main-push validation to succeed before dispatching a release. Both use the same Node major and
verification command, but the latest patch may change between runs.

It packs only the selected package, publishes that exact tarball publicly to npm with provenance
(generated automatically by trusted publishing), and verifies the registry's version and SHA-512
integrity against the local artifact. Only then does it push a package tag and create a GitHub
release with that package's changelog entry:

| npm package                  | Example version | GitHub tag               |
| ---------------------------- | --------------- | ------------------------ |
| @cgcnnunes/eslint-config     | 0.2.0           | eslint-config-v0.2.0     |
| @cgcnnunes/prettier-config   | 0.1.1           | prettier-config-v0.1.1   |
| @cgcnnunes/commitlint-config | 0.1.1           | commitlint-config-v0.1.1 |

Multiple tags can point to the same commit. Because packages have independent versions, the workflow
creates GitHub releases with `--latest=false` so no release claims to be the repository-wide latest.
GitHub still labels one release **Latest** when none is marked explicitly, so ignore that label: use
each package's tags or npm to find its newest version. npm receives the package version, not the Git
tag; stable publications use npm's `latest` dist-tag. Release runs are serialized per package;
active runs are not cancelled by later dispatches. The concurrency queue retains up to 100 pending
runs per package; additional runs are cancelled when that queue is full. Different packages can
release in parallel. Duplicate normal dispatches fail the existing-version checks rather than
republishing.

Consumers can update just the released package:

```sh
npm install --save-dev --save-exact @cgcnnunes/commitlint-config@0.1.1
```

Do not republish a version or move a published tag. Use a major version for breaking defaults, newly
failing rules or dropped compatibility (even during this initial 0.x series), a minor version for
additive opt-in functionality, and a patch for compatible fixes. Consumers adopt exact version
updates through reviewed PRs; never import a moving Git branch as a shared configuration.

### Recover a partial release

npm publication and GitHub metadata creation cannot be atomic. If publication succeeds but registry
verification, tag push or GitHub release creation fails, inspect the failure before retrying. After
a successful publish, registry verification makes up to 40 attempts, waiting 15 seconds between
attempts (about 10 minutes in total, because npm can take several minutes to show a new version)
when a version is not yet visible or a transient network/timeout, HTTP 408/429 or server error
occurs. Each request has a 30-second timeout. Authentication errors, malformed responses, and
version/integrity mismatches fail immediately. Exhausted retries fail without creating a tag.
Publication itself is never automatically retried within a job.

To recover, **re-run the original workflow run's failed jobs**, retaining its original commit and
inputs. Normal-mode re-runs check npm first: if the version exists, they verify its integrity and
recover missing metadata without republishing; if it is absent, they attempt normal publication.
Registry lookup errors stop the job rather than being treated as an absent version. Explicit
recovery remains recovery-only on every attempt and fails if npm has no version. Alternatively,
dispatch with **recover** checked only if `main` still points to the exact original release commit
(also use this for first-publication bootstrap). Do not dispatch from a newer main commit to repair
an older release.

Recovery never publishes to npm. It requires the npm version to exist and its tarball integrity to
match a fresh pack of the selected commit. Existing remote tags must point to that same commit;
inconsistent or draft GitHub releases are rejected. Only missing tags and GitHub releases are
created, and repeating a completed recovery is safe. If the artifact differs, stop and investigate;
do not overwrite tags, unpublish or attempt to reuse a version.

## License

UNLICENSED: all rights reserved, as selected by the repository owner. Public GitHub/npm visibility
does not grant an open-source license. See LICENSE.
