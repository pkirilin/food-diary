# The foodLog entity imports no other entity

Status: accepted (2026-11-01), amended (2026-12-17, 2026-12-18)

`entities/foodLog` is the frontend's home for Food Log concepts, starting with the Meal
Draft. It imports nothing from another entity slice: not `entities/note`, not
`entities/product`. There are two reasons. `foodLog` is meant to replace the legacy
`entities/note` later, and it can't do that while depending on it. And entities that import
each other can't change independently, because a change in one ripples into the other.
At the time, the existing `entities/note` → `entities/product` import was older than
this decision and was not affected by it.

Amendment (2026-12-17): lint-enforced FSD isolation also removes that legacy dependency.
Note owns its nutrition-values type. The original `foodLog` decision is unchanged.

Follow-up (2026-12-18): `manageNote` and `logFood` each own a recognition-to-Product-form
mapping with an explicit `ProductFormValues` return type. This duplication is intentional:
each consuming feature can depend on both entities without coupling the entities or
the features to each other.

## Consequences

`foodLog` has its own `MealType`, and features map it to and from `noteModel.MealType`. It
keeps its own copy of the calorie and nutrition rules, which are also in `entities/note`.
Both copies are pinned by unit tests, so drift between them fails a test. Product data
enters the Meal Draft as a `MealDraftProduct` snapshot that features map from whatever
Product type they hold.

## Considered options

**Import `MealType` and the calculation helpers from `entities/note` as named
exceptions.** This is less code, but every exception is a dependency on the slice that
`foodLog` is meant to replace.

**Move `MealType` and the calculation helpers to `shared`.** This avoids duplication, but
it puts business concepts into the layer that FSD keeps free of them, and the helpers
would drag the Product type down with them.
