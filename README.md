# Thaw

**Converting absolute positions into semantic, responsive layout.**

A freeform design canvas that turns absolutely-positioned elements into nested
flexbox and grid — and verifies its own output by pixel-diffing a headless render
against the original design.

The algorithm is the deliverable. The editor is a harness that makes it
demonstrable.

## Status

Week 1 of 6 complete: the document format and the editor shell. The engine
currently defines and validates the format; it does not infer layout yet —
`normalize.ts` and `partition.ts` land in week 2.

## Running it

```sh
pnpm install
pnpm dev          # editor on http://localhost:5173
pnpm test         # engine + editor unit tests
pnpm typecheck
```

## Layout

```
packages/engine/     @thaw/engine — zero runtime dependencies
  src/types.ts       the document contract
  src/validate.ts    hand-written parser for untrusted JSON
  src/factory.ts     node constructors and defaults
  fixtures/          hand-written designs + their expected trees (see its README)
apps/editor/         @thaw/editor — React, consumes the engine as TS source
  src/canvas/        artboard, node views, pointer arithmetic
  src/panels/        toolbar and style panel
  src/store/         normalized document + command-stack undo
```

## The document format

A design is **flat**: a bag of absolutely-positioned rectangles plus a z-order.
No groups, no frames, no parent/child links.

That is the premise of the project. Hierarchy is not authored — it is inferred.
A format that carried nesting would have the interesting problem already solved
inside its input.

## Editor shortcuts

| Key | Action |
|---|---|
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Shift + Z` | Redo |
| `Delete` / `Backspace` | Delete selection |
| Arrows | Nudge 1px (`Shift` for 10px) |
| `[` / `]` | Send backward / bring forward |
| `Esc` | Deselect |

Multi-select and snap-to-alignment guides are deferred to week 5 — see
`PROJECT_PLAN.md §5`.
