import { describe, expect, it } from 'vitest'

import { createDesignReport, lint, toDesignReport } from '../src/index.js'
import { INVALID_DESIGN_MD, VALID_DESIGN_MD } from './fixtures.js'

describe('design-md-linter public API', () => {
  it('preserves the official report and emits serializable tokens', () => {
    const official = lint(VALID_DESIGN_MD)
    const report = createDesignReport(VALID_DESIGN_MD)

    expect(report).toEqual(toDesignReport(official))
    expect(report.tokens.name).toBe('Universal Demo')
    expect(report.tokens.colors.primary).toBe('#1457ff')
    expect(report.tokens.components['button-primary']).toMatchObject({
      backgroundColor: '#1457ff',
      rounded: '12px',
    })
    expect(report.tailwindConfig?.theme.extend.colors?.primary).toBe('#1457ff')
    expect(JSON.parse(JSON.stringify(report))).toEqual(report)
  })

  it('preserves official diagnostics for invalid source', () => {
    const report = createDesignReport(INVALID_DESIGN_MD)

    expect(report.summary.errors + report.summary.warnings).toBeGreaterThan(0)
    expect(report.findings.some(finding => finding.path?.includes('colors.primary')))
      .toBe(true)
  })
})
