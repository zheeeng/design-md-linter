import { lint as officialLint } from '@google/design.md/linter'

import { toDesignReport } from './normalize-report.js'
import type { DesignReport, LintOptions, LintReport } from './types.js'

export * from './types.js'
export { toDesignReport } from './normalize-report.js'

export function lint (source: string, options?: LintOptions): LintReport {
  return officialLint(source, options as never) as unknown as LintReport
}

export function createDesignReport (
  source: string,
  options?: LintOptions,
): DesignReport {
  return toDesignReport(lint(source, options))
}
