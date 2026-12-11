/// <reference types="node" />

import type { UserConfig } from '@commitlint/types';

export interface CommitlintConfigOptions {
  /** Uppercase app slug used in scopes, such as READER or MY-APP. */
  appName: string;
  /**
   * Optional branch to check commits against. When set, a `reader-00042` branch requires scope
   * `READER-00042`, and a `dependabot/*` branch requires `dep(READER-00000)`. Omit it to check the
   * subject format only.
   */
  branch?: string;
}

export declare function createCommitlintConfig(options: CommitlintConfigOptions): UserConfig;
