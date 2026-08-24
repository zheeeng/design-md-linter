export const VALID_DESIGN_MD = `---
name: Universal Demo
colors:
  primary: "#1457FF"
  on-primary: "#FFFFFF"
  surface: "#FFFFFF"
  on-surface: "#171717"
typography:
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
rounded:
  md: 12px
spacing:
  md: 16px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
---

# Universal Demo

## Overview

A cross-runtime DESIGN.md fixture.

## Colors

Primary and surface roles.

## Typography

Inter body typography.

## Components

Primary button component.
`

export const INVALID_DESIGN_MD = `---
name: Invalid Demo
colors:
  primary: not-a-color
components:
  button:
    backgroundColor: "{colors.missing}"
---

## Overview

Invalid references should be reported.
`
