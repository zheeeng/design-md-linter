export type Severity = 'error' | 'warning' | 'info'

export type Finding = {
  severity: Severity
  path?: string
  message: string
}

export type ResolvedColor = {
  type: 'color'
  hex: string
  r: number
  g: number
  b: number
  a?: number
  luminance: number
}

export type ResolvedDimension = {
  type: 'dimension'
  value: number
  unit: string
}

export type ResolvedTypography = {
  type: 'typography'
  fontFamily?: string
  fontSize?: ResolvedDimension
  fontWeight?: number
  lineHeight?: ResolvedDimension
  letterSpacing?: ResolvedDimension
  fontFeature?: string
  fontVariation?: string
}

export type ResolvedValue =
  | ResolvedColor
  | ResolvedDimension
  | ResolvedTypography
  | string

export type ComponentDefinition = {
  properties: Map<string, ResolvedValue>
  unresolvedRefs: string[]
}

export type DesignSystemState = {
  name?: string
  description?: string
  colors: Map<string, ResolvedColor>
  typography: Map<string, ResolvedTypography>
  rounded: Map<string, ResolvedDimension>
  spacing: Map<string, ResolvedDimension>
  components: Map<string, ComponentDefinition>
  symbolTable: Map<string, ResolvedValue>
  sections?: string[]
}

export type TailwindThemeExtend = {
  colors?: Record<string, string>
  fontFamily?: Record<string, string[]>
  fontSize?: Record<string, [string, Record<string, string>]>
  borderRadius?: Record<string, string>
  spacing?: Record<string, string>
}

export type TailwindConfig = {
  theme: {
    extend: TailwindThemeExtend
  }
}

export type TailwindEmitterResult =
  | { success: true; data: TailwindConfig }
  | { success: false; error: { code: string; message: string } }

export type DocumentSection = {
  heading: string
  content: string
}

export type LintReport = {
  designSystem: DesignSystemState
  findings: Finding[]
  summary: {
    errors: number
    warnings: number
    infos: number
  }
  tailwindConfig: TailwindEmitterResult
  sections: string[]
  documentSections: DocumentSection[]
}

export type LintRule = (state: DesignSystemState) => Finding[]

export type LintOptions = {
  rules?: LintRule[]
}

export type DesignTokens = {
  name?: string
  colors: Record<string, string>
  typography: Record<string, Record<string, string>>
  rounded: Record<string, string>
  spacing: Record<string, string>
  components: Record<string, Record<string, string>>
}

export type DesignReport = {
  summary: LintReport['summary']
  findings: Finding[]
  sections: string[]
  documentSections: DocumentSection[]
  tokens: DesignTokens
  tailwindConfig: TailwindConfig | null
}
