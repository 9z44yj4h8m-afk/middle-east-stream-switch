# البث الاساسي — Guidelines

## Components

The design system exports these components — import them from `@ws-42f6e80247d6c51ba85a/f9f1e58e-c3ae-4d95-b441-1670e006b072` and compose them before building anything from scratch:

`CodeStudio`, `DesignStudio`, `PaintBoard`, `SiteBuilderPanel`, `SiteBuilderPublish`, `SiteBuilder`

Per-component details (import stanzas, props, variants, examples) live in `.lovable/rules/libraries/{slug}/components.md` — on disk, not auto-loaded. Read that file or the component source when the name alone isn't enough.

## Theme Files

The design system's theme is delivered through the following files. The author's original source files carry the full wiring the design system needs — variable declarations, framework-specific directives, provider objects, etc. — and are the canonical import target.

- `@ws-42f6e80247d6c51ba85a/f9f1e58e-c3ae-4d95-b441-1670e006b072/styles.css` (source — preferred import)
- `@ws-42f6e80247d6c51ba85a/f9f1e58e-c3ae-4d95-b441-1670e006b072/dist/tokens.css` (auto-generated flat list of CSS custom properties — a raw-values fallback only; does NOT carry framework-specific wiring that the source files above provide)

