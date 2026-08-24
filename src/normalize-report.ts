import type {
  DesignReport,
  DesignTokens,
  LintReport,
  ResolvedDimension,
  ResolvedTypography,
  ResolvedValue,
} from './types.js'

export function toDesignReport (report: LintReport): DesignReport {
  return {
    summary: { ...report.summary },
    findings: report.findings.map(finding => ({ ...finding })),
    sections: [...report.sections],
    documentSections: report.documentSections.map(section => ({ ...section })),
    tokens: tokensFromOfficialModel(report),
    tailwindConfig: report.tailwindConfig.success
      ? cloneJson(report.tailwindConfig.data)
      : null,
  }
}

function tokensFromOfficialModel (report: LintReport): DesignTokens {
  const model = report.designSystem
  return {
    ...(model.name ? { name: model.name } : {}),
    colors: Object.fromEntries(
      [...model.colors].map(([name, color]) => [name, color.hex]),
    ),
    typography: Object.fromEntries(
      [...model.typography].map(([name, token]) => [
        name,
        typographyTokenToStrings(token),
      ]),
    ),
    rounded: Object.fromEntries(
      [...model.rounded].map(([name, token]) => [name, dimensionToString(token)]),
    ),
    spacing: Object.fromEntries(
      [...model.spacing].map(([name, token]) => [name, dimensionToString(token)]),
    ),
    components: Object.fromEntries(
      [...model.components].map(([name, component]) => [
        name,
        Object.fromEntries(
          [...component.properties].map(([property, value]) => [
            property,
            resolvedValueToString(value),
          ]),
        ),
      ]),
    ),
  }
}

function dimensionToString (token: ResolvedDimension): string {
  return `${token.value}${token.unit}`
}

function typographyTokenToStrings (
  token: ResolvedTypography,
): Record<string, string> {
  return {
    ...(token.fontFamily ? { fontFamily: token.fontFamily } : {}),
    ...(token.fontSize ? { fontSize: dimensionToString(token.fontSize) } : {}),
    ...(token.fontWeight !== undefined
      ? { fontWeight: String(token.fontWeight) }
      : {}),
    ...(token.lineHeight
      ? { lineHeight: dimensionToString(token.lineHeight) }
      : {}),
    ...(token.letterSpacing
      ? { letterSpacing: dimensionToString(token.letterSpacing) }
      : {}),
    ...(token.fontFeature ? { fontFeature: token.fontFeature } : {}),
    ...(token.fontVariation ? { fontVariation: token.fontVariation } : {}),
  }
}

function resolvedValueToString (value: ResolvedValue): string {
  if (typeof value === 'string') {
    return value
  }
  if (value.type === 'color') {
    return value.hex
  }
  if (value.type === 'dimension') {
    return dimensionToString(value)
  }
  return JSON.stringify(typographyTokenToStrings(value))
}

function cloneJson<T> (value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}
