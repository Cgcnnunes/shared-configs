import { createCommitlintConfig } from '@cgcnnunes/commitlint-config';
import lint from '@commitlint/lint';
import load from '@commitlint/load';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import repositoryConfig from '../commitlint.config.mjs';

async function check(message, appName = 'READER') {
  const config = await load(createCommitlintConfig({ appName }));

  return lint(message, config.rules, {
    defaultIgnores: config.defaultIgnores,
    plugins: config.plugins,
  });
}

test('repository config requires config scopes without changing consumer prefixes', async () => {
  const config = await load(repositoryConfig);
  const options = { defaultIgnores: config.defaultIgnores, plugins: config.plugins };

  assert.equal((await lint('fix(CONFIG-00003): update scopes', config.rules, options)).valid, true);

  for (const scope of [
    'SHARED-CONFIGS-00003',
    'READER-00003',
    'config-00003',
    'CONFIG-0003',
    'CONFIG-00000',
  ]) {
    assert.equal(
      (await lint(`fix(${scope}): update scopes`, config.rules, options)).valid,
      false,
      scope,
    );
  }

  assert.equal((await check('fix(READER-00003): update scopes')).valid, true);

  assert.equal((await check('fix(MY-APP-00003): update scopes', 'MY-APP')).valid, true);
});

test('allows every supported type, bodies, footers and both ID boundaries', async () => {
  for (const type of ['feat', 'chore', 'refactor', 'fix', 'doc']) {
    assert.equal((await check(`${type}(READER-00001): add settings`)).valid, true);
  }

  assert.equal((await check('fix(READER-99999): handle failure')).valid, true);

  assert.equal(
    (await check('feat(READER-00002): add settings\n\nDetails.\n\nBREAKING CHANGE: new settings'))
      .valid,
    true,
  );
});

test('dependency updates use dep with the reserved 00000 ID only', async () => {
  assert.equal(
    (await check('dep(READER-00000): bump eslint from 9 to 10 in the npm group (#74)')).valid,
    true,
  );

  for (const message of [
    'dep(READER-00001): bump eslint',
    'dep(READER-99999): bump eslint',
    'dep(OTHER-00000): bump eslint',
    'dep(reader-00000): bump eslint',
    'dep(READER-00000): Bump eslint',
  ]) {
    assert.equal((await check(message)).valid, false, message);
  }
});

test('uses the consuming uppercase app name, including a hyphenated slug', async () => {
  assert.equal((await check('feat(MY-APP-00042): add settings', 'MY-APP')).valid, true);

  assert.equal((await check('feat(READER-00042): add settings', 'MY-APP')).valid, false);

  assert.equal((await check('fix(SHOP2-00001): add settings', 'SHOP2')).valid, true);
});

test('rejects invalid app names instead of creating permissive rules', () => {
  for (const appName of [
    '',
    'reader',
    'Reader',
    'MY_APP',
    'READER.*',
    'A--B',
    '-APP',
    'APP-',
    '2APP',
  ]) {
    assert.throws(() => createCommitlintConfig({ appName }), TypeError, appName);
  }

  assert.throws(() => createCommitlintConfig(), TypeError);
});

test('rejects malformed or exempt-looking subjects', async () => {
  for (const message of [
    'docs(READER-00001): add settings',
    'test(READER-00001): add settings',
    'feat(OTHER-00001): add settings',
    'feat(reader-00001): add settings',
    'feat(Reader-00001): add settings',
    'feat(READER-00000): add settings',
    'feat(READER-0001): add settings',
    'feat(READER-000001): add settings',
    'feat(READER-abcde): add settings',
    'feat: add settings',
    'feat(READER-00001)!: add settings',
    'feat(READER-00001): Add settings',
    'feat(READER-00001):  add settings',
    'feat(READER-00001): ',
    'Merge branch main',
    'Revert "feat(READER-00001): add settings"',
    'fixup! feat(READER-00001): add settings',
  ]) {
    assert.equal((await check(message)).valid, false, JSON.stringify(message));
  }
});

test('allows a trailing parenthesis such as a squash-merge PR number', async () => {
  assert.equal((await check('feat(READER-00001): add settings (#109)')).valid, true);

  assert.equal((await check('fix(READER-00001): handle the edge case)')).valid, true);
});

test('only the description needs a lowercase initial letter', async () => {
  assert.equal((await check('feat(READER-00001): add API settings')).valid, true);
});

test('documents Commitlint skipping an empty message before custom rules run', async () => {
  assert.equal((await check('')).valid, true);
});

test('enforces the exact 120-character description boundary, not the header or body', async () => {
  const prefix = 'feat(READER-00001): ';

  const description = 'a'.repeat(120);

  assert.equal((await check(prefix + description)).valid, true);

  assert.equal((await check(`${prefix}${description}\n\n${'body '.repeat(100)}`)).valid, true);

  assert.equal((await check(`${prefix}${description}a`)).valid, false);

  assert.equal((await check(`${prefix}a${'é'.repeat(119)}`)).valid, true);
});

test('allows composing app-local history rules without losing shared validation', async () => {
  const shared = createCommitlintConfig({ appName: 'READER' });
  const mockLocalSequence = () => [false, 'Expected the next local number.'];

  const config = await load({
    ...shared,
    plugins: [
      {
        rules: {
          ...shared.plugins[0].rules,
          'local-sequence': mockLocalSequence,
        },
      },
    ],
    rules: { ...shared.rules, 'local-sequence': [2, 'always'] },
  });

  const result = await lint('feat(READER-00001): add settings', config.rules, {
    defaultIgnores: config.defaultIgnores,
    plugins: config.plugins,
  });

  assert.equal(result.valid, false);

  assert.deepEqual(
    result.errors.map((error) => error.name),
    ['local-sequence'],
  );

  const invalid = await lint('feat(OTHER-00001): add settings', config.rules, {
    defaultIgnores: config.defaultIgnores,
    plugins: config.plugins,
  });

  assert.deepEqual(
    invalid.errors.map((error) => error.name),
    ['app-subject', 'local-sequence'],
  );
});
