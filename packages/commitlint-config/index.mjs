const MAXIMUM_DESCRIPTION_LENGTH = 120;

export function createCommitlintConfig({ appName } = {}) {
  if (typeof appName !== 'string' || !/^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*$/u.test(appName)) {
    throw new TypeError('appName must be an uppercase app slug, such as READER or MY-APP.');
  }

  const pattern = new RegExp(
    `^(?:(?:feat|chore|refactor|fix|doc)\\(${appName}-(?!00000)[0-9]{5}\\)|dep\\(${appName}-00000\\)): ([a-z][^\\r\\n]*)$`,
    'u',
  );

  return {
    defaultIgnores: false,
    plugins: [
      {
        rules: {
          'app-subject': ({ header }) => {
            const description = typeof header === 'string' ? pattern.exec(header)?.[1] : undefined;

            return [
              description !== undefined && [...description].length <= MAXIMUM_DESCRIPTION_LENGTH,
              `Use feat|chore|refactor|fix|doc(${appName}-00001): lowercase description, or ` +
                `dep(${appName}-00000) for dependency updates; ID 00001-99999, maximum ` +
                `${MAXIMUM_DESCRIPTION_LENGTH} description characters.`,
            ];
          },
        },
      },
    ],
    rules: { 'app-subject': [2, 'always'] },
  };
}
