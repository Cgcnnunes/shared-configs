import { createCommitlintConfig } from '@cgcnnunes/commitlint-config';

export function createRepositoryConfig(branch) {
  return createCommitlintConfig({ appName: 'CONFIG', branch });
}

export default createRepositoryConfig(process.env.COMMIT_BRANCH);
