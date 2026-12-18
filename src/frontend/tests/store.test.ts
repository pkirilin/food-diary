import { type Middleware } from '@reduxjs/toolkit';
import { createAppStore } from '@/app/createAppStore';
import { foodLogModel } from '@/entities/foodLog';
import { productModel } from '@/entities/product';
import { configureStore, type RootState } from '@/shared/store';

test('initializes a registered Food Log slice before the first application action', () => {
  const store = configureStore();

  expect(store.getState().foodLog?.mealDraft).toBeNull();
});

test('creates the complete application state before route or component startup', () => {
  const store = createAppStore();

  expect(Object.keys(store.getState()).sort()).toStrictEqual<string[]>([
    'api',
    'foodLog',
    'manageNote',
    'products',
    'recognitionPhotos',
  ]);
});

test('reads initial values through injected selectors when their state branches are absent', () => {
  expect(foodLogModel.selectors.mealDraft({})).toBeNull();
  expect(productModel.selectProducts({}).checkedProductIds).toStrictEqual<number[]>([]);
});

test('keeps Meal Draft state independent between fresh application stores', () => {
  const first = createAppStore();
  const second = createAppStore();

  first.dispatch(
    foodLogModel.actions.mealDraftStarted({
      date: '2026-12-17',
      mealType: foodLogModel.MealType.Breakfast,
    }),
  );

  expect(foodLogModel.selectors.mealDraft(first.getState())?.date).toBe('2026-12-17');
  expect(foodLogModel.selectors.mealDraft(second.getState())).toBeNull();
});

test('runs supplied middleware in order before thunks and retains the thunk result', () => {
  const observed: string[] = [];
  const first: Middleware<unknown, RootState> = () => next => action => {
    observed.push('first');
    return next(action);
  };
  const second: Middleware<unknown, RootState> = () => next => action => {
    observed.push('second');
    return next(action);
  };
  const store = configureStore(first, second);

  const result = store.dispatch(() => {
    observed.push('thunk');
    return 42;
  });

  expect(observed).toStrictEqual<string[]>(['first', 'second', 'thunk']);
  expect(result).toBe(42);
});
