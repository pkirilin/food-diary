# 01: Enforce FSD import boundaries with ESLint

**Blocked by:** None (can start immediately)

**Category:** enhancement

**Status:** resolved

**What to build:** FSD import rules exist only as prose. Nothing checks them, so every implementer and reviewer verifies imports by hand. Turn them into `import-x/no-restricted-paths` zones in `src/frontend/eslint.config.js` (`eslint-plugin-import-x` is already configured), so `yarn lint`, and the CI job that runs it, fails on a violation.

Rules to encode, with their sources:

- Between layers, imports go only downward: `app` → `pages` → `widgets` → `features` → `entities` → `shared`. Source: [AGENTS.md](../../../AGENTS.md), "Respect FSD import direction".
- A slice doesn't import another slice of the same layer (`features/a` ↛ `features/b`, `widgets/a` ↛ `widgets/b`). Source: FSD.
- `entities/foodLog` imports no other entity. Source: [ADR-0007](../../../docs/adr/0007-food-log-entity-imports-no-other-entity.md).
- `features/manageNote` imports nothing from `entities/foodLog` or `features/logFood`. The former is otherwise a legal downward import; the latter also follows from cross-slice isolation. Source: [multi-item food logging ticket 01](../../multi-item-food-logging/issues/01-settings-switch-opens-new-flow.md).

## Verified inventory

As of 2026-12-17, a TypeScript AST/resolver scan found **55 violating import statements across 47 files**: 34 production statements across 33 files and 21 test/support statements across 14 files. The scan included relative paths, aliases, type imports, re-exports and dynamic imports. Re-inventory before implementation.

| Import | Production files | Test/support files |
|---|---:|---:|
| `@/app/store` | 30: 2 in `entities`, 27 in `features`, 1 in `widgets` | 14 |
| `@/app/RootProvider` | 0 | 6 |
| `@/app/theme` | 0 | 1 |
| `@/features/product/addEdit` | 2: `ProductsTableToolbar`, `ProductsTableRow` | 0 |
| `@/entities/product` from `entities/note` | 2: `model/note.ts`, `lib/recognition.ts` | 0 |

Rows overlap by file. All current candidates are static alias imports; resolving relative paths found no additional violations. The `foodLog` and `manageNote` prohibitions are currently respected.

A slice importing itself through its `@/` alias (`widgets/NutritionSummaryWidget` does today) is not a violation. Internal imports between segments of `app` or `shared` are also allowed.

## Decisions approved during triage

1. **Shared store with slice injection; no store exception.** Move the root reducer, store factory, `RootState`, `AppStore`, `AppDispatch`, `useAppSelector` and `useAppDispatch` into `shared/store`. Use `combineSlices(api).withLazyLoadedSlices<LazyLoadedSlices>()`. Each entity/feature registers its own slice with `slice.injectInto(rootReducer)` and extends `LazyLoadedSlices` beside that slice. Shared imports no entity, feature or app module. App startup registers required slices, supplies feature middleware and calls the shared factory. Only the creation call and application store instance remain in `app`.
2. **No test boundary exemptions.** Apply the same layer and slice rules to `*.test.ts`, `*.test.tsx`, `*.steps.tsx` and `*.fixture.tsx`. Keep colocated tests. Shared store types/hooks are available directly; central test APIs under the frontend's `tests/` own full-app rendering and initialized test-store setup.
3. **Nested slices remain distinct.** `features/note/delete`, `features/note/selectDate` and `features/product/addEdit` are slices; their `note` and `product` parents are grouping directories. Other existing feature, entity and widget slice identities remain unchanged. Keep `pages/ui` as its current flat page collection; do not reorganize it. `app` and `shared` have segments, not slices.
4. **Fix all existing cross-slice dependencies.** Remove both `products` → `product/addEdit` imports and both `note` → `product` imports. No grandfathered dependencies or boundary-rule suppressions. Do not relocate Product or Food Log business concepts into `shared` merely to satisfy lint.
5. **Test infrastructure is not a production escape hatch.** Production code cannot import rendering/store-test helpers. Preserve the deliberate browser MSW and fake-auth imports from `@tests/mockApi`; do not ban `@tests/*` wholesale.
6. **Use existing-plugin coverage.** Check resolved normal/side-effect imports, type-only imports, source-bearing re-exports, literal dynamic imports and literal `require`, through aliases and relative paths. Document that the rule skips unresolved paths, computed specifiers, TypeScript import-type expressions, import-equals declarations and `require.resolve`. These are tool limits, not approved dependency exceptions. Do not add blanket syntax bans, custom rules or dependencies.
7. **Preserve behavior.** Keep store state shape, middleware, selectors, authentication, thunk results, cancellation, UI flows and timing-sensitive test assertions unchanged. The agent brief below is the implementation contract.

## Approved store design

| Layer | Slice / segment | Change |
|---|---|---|
| `shared` | New `store` segment | Root reducer, store factory, central types and typed hooks. The existing shared API reducer and middleware remain statically configured here. |
| `entities` | Existing `product/model`, `foodLog/model` | Register each slice and extend the shared type interface locally. Expose injected selectors where state can be absent. |
| `features` | Existing `manageNote/model`, `logFood/model` | Register the existing slices locally. Keep feature listeners here and adapt their state reads/types to injected slices. |
| `app` | Existing `store` module | Load required registrations, supply feature listeners and call the shared factory. Keep the application store instance here. |
| Outside source layers | Frontend `tests/render` support | Use the same registration-before-creation contract for fresh test stores and full-app rendering. |

No new Redux state is introduced. Preserve the existing keys: `products`, `foodLog`, `recognitionPhotos`, `manageNote` and the shared API's reducer path.

### Registration and initialization

- Shared defines an augmentable `LazyLoadedSlices` interface. Each owning slice module extends that exact interface with `WithSlice<typeof slice>` and calls `slice.injectInto(rootReducer)`.
- Keep the reducer definition, factory and typed hooks separate enough that importing a registration or hook does not construct the application store.
- Register every currently required slice before each application/test store is created. Store creation then initializes those branches through Redux's initialization action.
- This uses injection to preserve import direction, not to add a lazy-loading feature. Do not rely on route import timing or another test to register required slices.
- Keep feature middleware selection in app/test startup. The shared factory preserves the current order: manageNote listener → recognition-photo listener → default middleware → shared API middleware. No dynamic middleware registry is needed.

### Types and selectors

- Keep central `RootState` and typed hooks. Declare injected state through module augmentation rather than upward type imports from shared.
- `withLazyLoadedSlices` makes injected branches optional in the central state type. Eager runtime registration does not change that type.
- Export and use the injected slice returned by `injectInto`, not the original slice's selectors. Injected `selectSlice`/selectors provide initial values for missing branches.
- Update direct state reads and listener current/previous-state reads accordingly. Do not conceal optional branches with unsafe assertions.
- Preserve thunk dispatch typing and return values. Feature middleware types must work with the shared state contract.
- The declaration-merging interface may need a narrowly scoped `@typescript-eslint/no-empty-object-type` allowance for the exact name `LazyLoadedSlices`. Do not disable the rule broadly or weaken import rules.

### Test isolation

Fresh factory calls must produce independent store state and the expected initial branches. A shared injected reducer retains its registration map across stores; tests of injection/replacement must use isolated reducer instances rather than alter the application's registry.

Reference: [Redux Toolkit `combineSlices`](https://redux-toolkit.js.org/api/combineSlices).

## Acceptance criteria

- [x] `yarn lint` rejects upward imports, sibling-slice imports including nested siblings, imports of other entities from `foodLog`, and imports of `foodLog` or `logFood` from `manageNote`
- [x] A slice importing itself through its `@/` alias stays allowed
- [x] Every existing violation is fixed, including test/support imports; no store, test or legacy boundary exceptions remain
- [x] Shared owns the root reducer, factory, central types and typed hooks; entities/features register their own slices without upward imports from shared
- [x] App/test startup registers required slices before store creation and supplies feature middleware in the existing order
- [x] Injected selectors handle optional state safely; fresh stores have the expected initial branches and independent state
- [x] Central test-support APIs remain usable by colocated tests but not by production code; browser MSW/fake-auth support still works
- [x] Automated regression tests cover forbidden and allowed edges, the supported import forms, and newly added slices
- [x] `yarn lint`, `yarn build` and `yarn test --run --reporter=verbose` pass without new warnings or changed user-visible behavior
- [x] `AGENTS.md` points to the enforced policy, frontend guidance states slice/group conventions and tool limits, and ADR-0007's legacy Note-dependency note reflects its removal without erasing the original decision

## Comments

> *This was generated by AI during triage.*

## Agent Brief

**Date:** 2026-12-17
**Revision:** Approved shared-factory and slice-injection design replaces the earlier app-owned factory/local state-contract design.
**Category:** enhancement
**Summary:** Enforce frontend FSD direct-import boundaries with the existing ESLint plugin and repair all current violations without architectural exceptions.

**Current behavior and verification:**

FSD dependency rules are prose-only. The effective ESLint configuration enables neither `import-x/no-restricted-paths` nor `no-restricted-imports`. Using that configuration, linting the Product selector hook `useCheckedProductIds`, `ProductsTableToolbar`, and the legacy Note recognition mapping returned zero errors and warnings despite their upward or cross-slice dependencies. CI already invokes `yarn lint`.

The triage snapshot found 55 violating statements across 47 files. Production upward imports need only Redux hooks/types, not the application store singleton or factory. Central test infrastructure already composes app providers and store setup. No prior rejection was found, and the explicit `foodLog` and `manageNote` restrictions are currently respected. Refresh the inventory rather than treating the snapshot as an exhaustive future file list.

Inspection of installed Redux Toolkit 2.12.0 confirmed the requested injection interfaces. Type augmentation makes injected branches optional; injection changes the reducer registry without dispatching or initializing an existing store's state. The returned injected slice provides selectors that supply initial values for missing branches. Required registrations must precede store creation to retain current startup behavior.

**Desired behavior:**

- Across layers, dependencies go downward through `app` → `pages` → `widgets` → `features` → `entities` → `shared`.
- Separate slices of the same layer cannot import each other; internal same-slice imports remain legal, including self-alias imports. App/shared segment imports remain legal.
- The note features `delete` and `selectDate`, and the product feature `addEdit`, are separate nested slices, not single slices named after their grouping parents. Preserve existing slice identities and the flat page collection.
- `foodLog` imports no other entity. The `manageNote` feature imports neither the `foodLog` entity nor the `logFood` feature.
- Shared owns the store factory, root reducer, central state/store/dispatch types and typed hooks. Each entity/feature registers its own slice and contributes its state type without shared importing higher layers.
- App startup loads required registrations, supplies feature middleware and creates the application store through the shared factory. Only this creation call and the resulting instance remain in app. Test startup follows the same contract.
- Production, tests and fixtures obey the same source-layer boundaries. Remove all current violations without store exceptions, test exemptions, legacy allowlists or boundary suppressions.
- Colocated tests use central test-support interfaces for app composition. Production cannot import rendering/store-test helpers; intentional runtime browser-mock and fake-auth APIs remain available.
- Enforce resolved direct dependencies in the syntax supported by the installed rule. Document unsupported forms and unresolved-path behavior without claiming transitive or universal TypeScript dependency enforcement.

**Key interfaces and constraints:**

- ESLint flat config and `import-x/no-restricted-paths`: reuse the installed plugin and TypeScript resolver. Anchor resolution and zone paths to the config rather than the invocation directory. The policy covers new slices, including children of the established grouping directories, rather than protecting only today's slice roster.
- `combineSlices(api).withLazyLoadedSlices<LazyLoadedSlices>()`: shared defines the root reducer and extension interface. Each slice augments the declaring module with `WithSlice<typeof slice>` and registers itself with `slice.injectInto(rootReducer)`. No shared import of entity/feature reducers, listeners or types is allowed.
- `configureStore`, `RootState`, `AppStore`, `AppDispatch`, `useAppSelector` and `useAppDispatch` are shared interfaces. Keep the reducer definition, factory and hooks separate to avoid constructing the application store during registration/hook imports. Do not replace central typed hooks with mandatory per-slice hook contracts.
- The shared factory accepts feature middleware from app/test startup. Preserve manageNote listener → recognition-photo listener → default middleware → shared API middleware. Keep default thunk dispatch and useful return types: `getRunningQueryThunk` results remain awaitable with their error information, auth's `upsertQueryData` remains dispatchable, and recognition cancellation still works. Do not introduce a dynamic middleware registry.
- `RootState` includes optional injected branches. Use the returned injected slice's `selectSlice`/selectors, or suitable injected-reducer selectors, for direct reads and listener current/previous-state reads. Original slice selectors do not gain injected behavior automatically. Do not use assertions to claim that optional branches are required.
- Register all currently required slices before creating each application/test store, then start routing/rendering. Do not rely on code-split route imports or previous tests for registration. Preserve state keys and initial values, including the no-Meal-Draft redirect.
- Central test rendering/store APIs provide initialized factories, types or provider adapters as needed. Shared types/hooks remain usable directly. Preserve synchronous initial/loading-state assertions rather than silently changing render timing; fresh stores have independent state. Isolate injection/replacement tests from the application reducer registry.
- Permit the declaration-merging name `LazyLoadedSlices` narrowly if the existing empty-object-type lint rule requires it. This is not an architectural exception; do not broaden empty-interface allowances or relax import rules.
- Keep Product and Food Log knowledge in domain-bearing layers. Resolve sibling-feature composition at an allowed boundary without changing what the UI does.

**Acceptance criteria:**

- [x] Regression cases assert the boundary rule's own diagnostics for upward dependencies, sibling slices and nested siblings, other-entity imports from `foodLog`, and `foodLog`/`logFood` imports from `manageNote`.
- [x] Allowed-case tests verify downward dependencies, same-slice relative and alias imports, app/shared segment imports, central test-support use by colocated tests, and existing browser-mock integration.
- [x] Coverage includes resolved aliases and relative specifiers, normal and side-effect imports, type-only imports, source-bearing re-exports, literal dynamic imports and literal `require`.
- [x] Adding a new slice inherits the policy without adding it to a manually enumerated slice-zone roster; established grouping directories retain their separate child-slice boundaries.
- [x] Colocated tests/fixtures are checked normally. Production imports of rendering/store-test APIs are rejected, without a blanket ban on runtime mock APIs.
- [x] The current violation inventory is empty after dependency repairs. There are no architectural exceptions or boundary-rule suppressions.
- [x] Shared exports the factory, root reducer, central types and typed hooks without upward imports. Each existing domain slice supplies its own registration and type augmentation.
- [x] Application/test startup registers all required slices before store creation; initial state retains its existing keys and defaults, independent of route import timing or test order.
- [x] Injected selectors read absent branches safely, and current/previous-state listeners preserve cleanup behavior. Central typed hooks and thunk result/error/cancellation typing remain usable without unsafe assertions.
- [x] Fresh stores have independent state. Injection-specific tests use isolated reducer registries rather than polluting subsequent application tests.
- [x] Feature middleware comes from app/test startup and retains its existing order before defaults/API middleware. No shared application singleton is constructed during registration and no dynamic middleware registry is introduced.
- [x] Store composition/state, selectors, thunk return/error handling, fake-auth updates, cancellation, product editing/logging flows and timing-sensitive test assertions retain their behavior and type safety.
- [x] Frontend lint, build and the verbose non-watch test suite pass; new React warnings or other unexpected stderr are fixed.
- [x] Agent guidance points to the lint-enforced policy; frontend guidance explains slice/group conventions, store registration/startup and rule limits. The legacy Note-dependency note in ADR-0007 is updated to reflect its removal while preserving the original decision's history.

**Out of scope:**

- New ESLint plugins/dependencies, custom boundary rules, blanket bans on unsupported import syntax, transitive dependency analysis, or public-entry-point enforcement.
- Feature expansion, changed user-visible behavior, backend/API changes, store-state redesign, router coupling, or reorganizing/flattening the existing slice and page layout.
- Moving entity/feature reducer implementations or Product/Food Log business rules into shared. Only generic store infrastructure and its augmentable state interface move there.
- New route-level lazy loading, dynamic middleware registration, reducer unloading, or custom hot-replacement infrastructure.
- Blanket removal or prohibition of runtime browser MSW/fake-auth support.

> *This was generated by AI during triage.*

### Store design revision — 2026-12-17

The maintainer replaced decision #1 with the shared store factory and slice-injection design after reviewing its sketch. Central `RootState`, `useAppSelector` and `useAppDispatch` are retained. The app creates the store instance after registration and supplies feature middleware. Shared imports no higher layer, so no store-composition exception is required.

This supersedes the earlier requirement to keep the factory/types in app and use local state contracts instead of central typed hooks. The decisions and agent brief above now reflect the approved design. Other triage decisions remain unchanged; the ticket stays `ready-for-agent`. No application code was changed during this revision.

> *This was generated by AI during implementation.*

### Implementation — 2026-12-17

- Shared store infrastructure uses `combineSlices` and slice-owned `injectInto` registration. App/test startup supplies feature middleware and creates initialized stores. Central state types and typed hooks are retained.
- Colocated test providers and initialized store setup are exposed through central test support. Sibling Product features are composed by the page through render slots. Note no longer imports the Product entity.
- ESLint discovers current and new slices and checks the approved direct-import rules without architectural exceptions. Its diagnostic suite covers 41 cases, including supported syntax, nested slices, test files and runtime mock support.
- The existing Products loading, selection, deletion, filtering and pagination tests remain in place alongside the new action-slot and page-dialog tests.
- Validation passed: `yarn typecheck`, `yarn lint`, `yarn build`, and `yarn test --run --reporter=verbose` (381 tests in 50 files, no unexpected test stderr).
- Lint retains 10 pre-existing React warnings. Build retains the existing large-chunk and PWA `inlineDynamicImports` warnings; this change adds no warning suppressions.
- Browser verification is exempt: this is a behavior-neutral dependency refactor. The existing Product action JSX is rendered through page-supplied slots without changing controls or interaction behavior; focused and full-suite regressions pass.

> *This was generated by AI during implementation.*

### Recognition mapping follow-up — 2026-12-18

The maintainer requested explicit return types rather than inferred form values.
`manageNote` and `logFood` now each own `toRecognizedProductFormValues`, returning
`productModel.ProductFormValues`. The duplication is intentional. The Note entity
retains request FormData construction but no longer exports the Product form mapper.

This is a behavior-neutral move: the field mapping and both call sites retain their
existing behavior. Validation passed: typechecking, lint (the same 10 pre-existing
warnings), production build, and the complete verbose frontend suite (381 tests in
50 files, no unexpected test stderr). Browser verification is exempt.
