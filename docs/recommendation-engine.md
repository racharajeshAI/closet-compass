# Recommendation engine

Deterministic, testable, offline. Lives in `src/features/recommendations/`.
`rules/weatherRules.ts` holds the weather logic; `rules/engine.ts` does selection.

## Weather rules
Decisions key off **feels-like** temperature, not raw temp.

| Bucket | Feels-like (°F) | Suitable garment warmth |
|---|---|---|
| freezing | < 32 | cold, cool |
| cold | 32–45 | cold, cool, mild |
| cool | 46–59 | cool, cold, mild |
| mild | 60–71 | mild, cool, warm |
| warm | 72–81 | warm, mild, hot |
| hot | ≥ 82 | hot, warm |

`factorsFor(snapshot)` surfaces conditions as chips: rain (by WMO code or ≥50% precip
probability), snow, breezy/strong wind, high humidity when warm, high/very-high UV, and a
notable feels-like gap. `wantsOuter(snapshot)` gates the outer layer: true when feels-like
< 62, **or** it's raining/≥50% precip, **or** wind ≥ 18 mph and feels-like < 72. A jacket
is therefore **never forced in hot, clear weather** (the original bug).

## Wardrobe scoring / selection
`effCat(garment)` infers the real slot from the garment **type**, so a jacket mis-tagged
as a "top" still lands in outerwear. Pools are built per slot (tops+dresses, bottoms,
outerwear, footwear), then filtered to the bucket's suitable warmths (`suitable()` relaxes
to the full pool if nothing matches — except outerwear, which is never relaxed so we don't
force an unsuitable coat).

## Layering & session variation
A `Rotator` per slot picks the least-used item first, so Morning / Afternoon / Evening and
successive days vary instead of repeating one look. Outerwear is added only when
`wantsOuter` is true and a suitable layer exists. Dresses suppress the bottom slot.

## Trip planning & reuse
`planTrip` runs `recommendSession` for every session across all days, sharing the rotators
so garments are reused sensibly across the trip rather than duplicated. It produces an
`overview` (temp range + rain/snow/swing guidance) and a deduped `packingList` of the
items actually used, plus universal staples (footwear, packable rain shell).

## Missing-item suggestions
Every session returns a `suggestion`. Priority: no footwear → suggest adding a pair; cool/
wet but no suitable jacket → suggest packing one; snow but no boots; rain but no
water-resistant outer; high UV → cap + sunglasses; strong wind → fitted windbreaker; very
hot → lightest/palest fabrics; otherwise a gentle nudge to widen the rotation. The
suggestion is always present so the user is never left with a dead end.

## Tested behaviour
See `engine.test.ts` and `weatherRules.test.ts`: feels-like bucket boundaries, jacket
gating (added cold / absent hot), session variety, footwear suggestion, overview content,
factor detection, and the outer-layer gate.
