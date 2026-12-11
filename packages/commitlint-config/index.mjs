const MAXIMUM_DESCRIPTION_LENGTH = 120;

const DEPENDENCY_BRANCH = /^dependabot\//u;

const HEADER_PARTS = /^([a-z]+)\(([^)\r\n]*)\):/u;

function branchRule(appName, branch) {
  const featureBranch = new RegExp(`^${appName.toLowerCase()}-[0-9]{5}$`, 'u');
  const dependencyScope = `${appName}-00000`;

  return ({ header }) => {
    const parts = typeof header === 'string' ? HEADER_PARTS.exec(header) : null;

    // Malformed headers are reported by app-subject alone.
    if (parts === null) {
      return [true];
    }

    const [, type, scope] = parts;

    if (DEPENDENCY_BRANCH.test(branch)) {
      return [
        type === 'dep' && scope === dependencyScope,
        `Dependabot branches must use dep(${dependencyScope}).`,
      ];
    }

    if (!featureBranch.test(branch)) {
      return [
        false,
        `Branch "${branch}" must be named ${appName.toLowerCase()}-xxxxx (00000-99999) or dependabot/*.`,
      ];
    }

    if (type === 'dep') {
      return [false, 'Type dep is reserved for Dependabot branches.'];
    }

    const expectedScope = branch.toUpperCase();

    return [scope === expectedScope, `Scope must match the branch: ${expectedScope}.`];
  };
}

export function createCommitlintConfig({ appName, branch } = {}) {
  if (typeof appName !== 'string' || !/^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*$/u.test(appName)) {
    throw new TypeError('appName must be an uppercase app slug, such as READER or MY-APP.');
  }

  if (branch !== undefined && typeof branch !== 'string') {
    throw new TypeError('branch must be a string when provided.');
  }

  const pattern = new RegExp(
    `^(?:(?:feat|chore|refactor|fix|doc)\\(${appName}-[0-9]{5}\\)|dep\\(${appName}-00000\\)): ([^\\r\\n]*)$`,
    'u',
  );

  const rules = {
    'app-subject': ({ header }) => {
      const description = typeof header === 'string' ? pattern.exec(header)?.[1] : undefined;
      // The description may start with a digit, symbol or space, but not an uppercase letter.
      const first = description?.trimStart()[0];

      return [
        first !== undefined &&
          first === first.toLowerCase() &&
          [...description].length <= MAXIMUM_DESCRIPTION_LENGTH,
        `Use feat|chore|refactor|fix|doc(${appName}-00001): description not starting with an ` +
          'uppercase letter, or ' +
          `dep(${appName}-00000) for dependency updates; ID 00000-99999, maximum ` +
          `${MAXIMUM_DESCRIPTION_LENGTH} description characters.`,
      ];
    },
  };

  const ruleConfig = { 'app-subject': [2, 'always'] };

  if (branch !== undefined) {
    rules['app-branch'] = branchRule(appName, branch);

    ruleConfig['app-branch'] = [2, 'always'];
  }

  return {
    defaultIgnores: false,
    plugins: [{ rules }],
    rules: ruleConfig,
  };
}
