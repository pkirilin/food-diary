import { configureStore as configureStoreRtk, type Middleware } from '@reduxjs/toolkit';
import { api } from '../api';
import { rootReducer, type RootState } from './rootReducer';

export const configureStore = <M extends Middleware<unknown, RootState>[]>(
  ...featureMiddleware: M
) =>
  configureStoreRtk({
    reducer: rootReducer,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware()
        .prepend(...featureMiddleware)
        .concat(api.middleware),
  });

export type AppStore = ReturnType<typeof configureStore<[]>>;
export type AppDispatch = AppStore['dispatch'];
