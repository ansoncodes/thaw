# Baseline fixtures

Four hand-written designs, authored as JSON before any UI existed. Each one
exists to exercise a specific path through the partition recursion.

**The expected tree is written down here before `partition.ts` is written.** If
the algorithm disagrees with this file, one of the two is wrong and it is worth
deciding which before editing either — otherwise the expectations quietly become
"whatever the code happened to produce".

Notation: `col[…]` is a vertical stack (children separated by horizontal cuts),
`row[…]` is a horizontal one, `leaf` is a single node.

## simple-stack

Pure vertical recursion. Two text nodes and three full-width bands, every gap
16px or wider.

```
col[ leaf(n1), leaf(n2), leaf(n3), leaf(n4), leaf(n5) ]
```

Exercises: y-projection, gap detection, the base case. Nothing else.

## three-column

A full-width heading forces one horizontal cut, then the row of cards can only
be found on the x-axis.

```
col[ leaf(n1), row[ leaf(n2), leaf(n3), leaf(n4) ] ]
```

Exercises: y-cut followed by x-cut in the same recursion — the first fixture
where cutting the wrong axis first produces a visibly wrong tree.

## nav-hero-footer

The realistic one. Three bands, each with different internal structure.

```
col[
  row[ leaf(n1), row[ leaf(n2), leaf(n3), leaf(n4) ] ],   # nav
  row[ col[ leaf(n5), leaf(n6), leaf(n7) ], leaf(n8) ],   # hero
  row[ leaf(n9), leaf(n10) ],                             # footer
]
```

Exercises: three levels of alternating recursion, and the hero band in
particular — the image spans the full band height, so no horizontal cut crosses
it and the engine is forced to cut x first even though the left column is
obviously vertical.

The nav row is the open question: whether the three links group as a nested row
or flatten into one four-child row depends on whether gap size is allowed to
imply grouping. The gaps here are 760px (logo → links) versus 20px (link → link),
so there is signal to use if the engine chooses to.

## sidebar-content

The x-first case, stripped to its essentials.

```
row[ col[ leaf(n1) … leaf(n5) ], leaf(n6) ]
```

Exercises: an x-cut at the top level. This is the fixture that catches a
y-before-x ordering bug that the other three would let through.

Kept deliberately spare: the content side is a single panel because any second
content element would open a horizontal gap that no sidebar item spans, and the
engine would correctly cut across the whole artboard first. A sidebar that really
does span the full height needs a background rect behind the items — which is
containment, and belongs with `hero-overlay` in the hard cases.

## Invariants

`test/fixtures.test.ts` enforces, for every fixture:

- it round-trips through `JSON.stringify` → `parseDocument` unchanged
- `name` matches the filename
- every node lies inside the artboard
- no text node authors a fixed height (text height follows the type)
