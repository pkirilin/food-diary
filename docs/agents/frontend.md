# Frontend rules

## Development Standards

### Architecture

#### Imports

`src/frontend/eslint.config.js` enforces import rules through `import-x/no-restricted-paths`. `src/frontend/fsdBoundaries.js` discovers slices and builds the zones.

- Immediate directories under `entities`, `features` and `widgets` are slices. The explicit groups `features/note` and `features/product` instead contain separate child slices. New slices inherit the rules automatically; add a new grouping directory to the grouping set when needed.
- `app` and `shared` have segments, not slices. The current flat `pages/ui` collection stays unchanged. Same-slice relative and alias imports are allowed.
- Colocated tests and fixtures obey the same layer/slice rules. Full-app test providers and initialized store setup are available through `@tests/render` and `@tests/store`, outside the source layers.
- Production source cannot import test-only support. The deliberate `@tests/mockApi` imports remain available for browser MSW and fake auth.
- The rule checks resolved direct imports: static imports, type-only imports, source-bearing re-exports, literal `import()` and literal `require()`. It skips unresolved paths, computed specifiers, TypeScript import-type expressions, import-equals declarations and `require.resolve`. It does not check transitive dependencies or public entry points.

#### Store startup

- `shared/store` owns the root reducer, store factory, `RootState`, `AppStore`, `AppDispatch` and typed hooks. The shared API is statically configured there.
- Each entity/feature extends the root reducer module's `LazyLoadedSlices` interface with `WithSlice<typeof slice>` and registers its slice with `slice.injectInto(rootReducer)`. Keep domain reducers and type augmentation with their owning slices.
- Import the root reducer's defining module for registration. Importing typed hooks or registrations must not construct an application store.
- `app/createAppStore` loads required registrations before calling the shared factory and supplies feature middleware in its existing order. The application instance stays in `app/store`; `@tests/store` uses the same bootstrap for fresh stores. Register required slices before store creation, not through incidental route imports.
- Injected branches are optional in `RootState`. Export selectors from the returned injected slice and use them for both normal and listener current/previous-state reads. They supply initial values when a branch is absent; injection itself does not initialize an existing store's state.
- Fresh stores have independent state, but the root reducer's registration map is shared. Use isolated reducers when testing injection/replacement behavior.

#### Implementation

- Always prioritize arrow function expressions (`const fn = () => {}`) over function definitions (`function fn() {}`). Exception: route components in `src/app/routes/` are function declarations placed below the route definition (`export const Route = createFileRoute(...)({ component: HistoryRoute })`, then `function HistoryRoute() {}`), following TanStack Router's idiom. No lint rule enforces component style since `eslint-plugin-react` was dropped, so follow it by convention.
- Redux holds validated values only. Input being typed, or input that failed validation, stays in its react-hook-form form; dispatch once the form validates.
- Custom hooks must not own UI-presentation concerns (alerts, snackbars, toasts, dialogs). Keep that state in the component and let the hook report outcomes through callbacks (e.g. `onError(message)`, `onInfo(message)`) that the component wires to its UI.
- Custom hooks must not depend on form library types or instances (e.g. react-hook-form's `UseFormGetValues`/`UseFormSetValue`, `control`). Pass narrow callbacks instead (e.g. `getName`, `getFieldValue`, `setFieldValue`) so the hook stays decoupled from the form layer.
- Every search-param change is a navigation: it re-runs `beforeLoad` for all matched routes. When state writes to the URL per keystroke, confirm the matched `beforeLoad`s send no requests on that navigation.
- A route's `onLeave` runs before its screen unmounts, so state it clears is still read by that screen.

### TypeScript Integration

- Use TypeScript interfaces for props, state, hooks, utils, and component definitions
- **Never use `any`. If type is unknown, use `unknown` with type guards instead**
- Do not use `React.<SomeType>`, always import `<SomeType>` from `react`

### React Component Definition Example

Use `FC<Props>` when the component accepts props, and bare `FC` when it does not.

```tsx
import { FC } from 'react';

interface Props {
  foo: string;
  bar: number;
}

export const SampleComponent: FC<Props> = ({ foo, bar }) => {
  return <div>SampleComponent</div>;
};

export const NoPropsComponent: FC = () => {
  return <div>NoPropsComponent</div>;
};
```

Props definition example:

```ts
interface Props {
  // properties go first
  foo: string;
  bar: number;
  // functions / callbacks go after properties
  onFooAction: () => void;
  onBarAction: () => void;
  // ❗ All props are required by default. Only make prop optional if it is not used by any existing component
  onBazAction?: () => void;
}
```

### Browser verification

Mandatory for any change that affects rendered UI or behavior (components, pages, hooks, routing, styles, MSW handlers): follow the steps in `docs/agents/browser-verification.md` before finishing. Behavior-neutral refactors, type-only changes, tests, config and docs are exempt; for an exempt refactor, state in the final report why it is behavior-neutral.

### Testing

- Test a component's own rule in a colocated `<Component>.test.tsx` that renders it with `render` from `@tests/render`. Use `tests/*.test.tsx` with `renderApp` only for a flow that crosses routes. A flow suite keeps one test per happy path; an edge case goes to its component's colocated test unless only the router can reproduce it. Both run against the mock API in `tests/mockApi/`, which the browser's MSW mode also uses; seed data is in `<entity>/<entity>.data.json`.
- Debug a failing test with `make test-frontend-quiet FILE=tests/app.test.tsx NAME='test name'` from the repo root (both variables are optional): it leaves the DOM dump out of the failure output. Confirm the failure message matches the symptom before repeating the run.
- **A green suite is not a clean suite.** Vitest's default reporter prints a test's `console.*` output and React warnings **only when that test fails** — a passing test's warnings are invisible, in both watch and `--run` mode. So warnings visible while a test is red silently vanish the moment it goes green, even though the defect causing them is still there. Verify with `yarn test --run --reporter=verbose` and treat any `stderr |` block as a defect to fix before finishing.
- Always give vitest mocks and assertion matchers explicit type arguments, so that a typo in a property name fails the build instead of silently failing at runtime
- Mocks: `vi.fn<SomeCallbackFn>()`, and helpers returning them typed as `Mock<SomeCallbackFn>` — never bare `vi.fn()` / `Mock`
- Matchers: `expect.objectContaining<Partial<T>>({ ... })`, `toStrictEqual<T>({ ... })`, including nested matchers

```ts
// BAD - the `defaultQuantitiy` typo compiles fine, the test just fails
const onSubmitProduct = vi.fn();

expect(onSubmitProduct).toHaveBeenCalledWith(
  expect.objectContaining({
    defaultQuantitiy: 100,
    category: expect.objectContaining({ name: 'Bakery' }),
  }),
);

// GOOD - the typo is a compile error
const onSubmitProduct = vi.fn<OnSubmitProductFn>();

expect(onSubmitProduct).toHaveBeenCalledWith(
  expect.objectContaining<Partial<ProductFormValues>>({
    defaultQuantity: 100,
    category: expect.objectContaining<Partial<SelectOption>>({ name: 'Bakery' }),
  }),
);
```

#### Never leave an async state update unflushed

When a component starts async work in an effect (`decode()`, a fetch, a timer), **every** test that renders it must await the settled state — including tests that assert on the pre-settle frame, and tests about something else entirely. A synchronous test body returns before the promise resolves, so the `setState` lands outside `act()` and React warns.

Awaiting the settled state is the fix, not `act(() => {})` padding. Where several tests need the same wait, extract one named helper so the intent survives.

```tsx
// BAD - asserts the first frame, then returns while decode() is still pending
test('should show the resized copy as soon as it is opened', () => {
  render(<ImageViewer opened src={ORIGINAL_SRC} fallbackSrc={FALLBACK_SRC} {...rest} />);
  expect(screen.getByAltText('Photo')).toHaveAttribute('src', FALLBACK_SRC);
});

// GOOD - the first frame is still the assertion, but the pending update is flushed in act()
test('should show the resized copy as soon as it is opened', async () => {
  render(<ImageViewer opened src={ORIGINAL_SRC} fallbackSrc={FALLBACK_SRC} {...rest} />);
  expect(screen.getByAltText('Photo')).toHaveAttribute('src', FALLBACK_SRC);
  await waitForOriginalToDecode();
});
```

#### Assert the logs on error-path tests

A test that deliberately drives a component into its `catch` branch makes that component's real `console.error` run, polluting the output and letting genuine warnings hide in the noise. Spy on it and assert the message — that silences the log and pins the behavior in one step.

```ts
const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
// ...
expect(consoleError).toHaveBeenCalledWith('Failed to upload images: ', expect.any(Error));
```
