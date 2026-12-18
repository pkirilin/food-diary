import {
  createHashHistory,
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { act, type RenderResult, render as rtlRender } from '@testing-library/react';
import { type ReactElement } from 'react';
import { RootProvider } from '@/app/RootProvider';
import { createAppRouter } from '@/app/router';
import { type AppStore } from '@/shared/store';
import { usersService } from '../mockApi/user';
import { configureStore } from '../store';
import TestEnvironment from './TestEnvironment';

interface RenderOptions {
  pageSizeOverride?: number;
  store?: AppStore;
}

export const render = async (
  ui: ReactElement,
  { pageSizeOverride, store = configureStore() }: RenderOptions = {},
): Promise<RenderResult> => {
  const rootRoute = createRootRoute({
    staticData: { appBar: null },
    component: () => <TestEnvironment pageSizeOverride={pageSizeOverride}>{ui}</TestEnvironment>,
  });

  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });

  await router.load();

  return rtlRender(
    <RootProvider store={store}>
      <RouterProvider router={router} />
    </RootProvider>,
  );
};

interface RenderAppOptions {
  signedIn?: boolean;
}

export const renderApp = async (
  url: string,
  { signedIn = false }: RenderAppOptions = {},
): Promise<RenderResult> => {
  if (signedIn) {
    usersService.signInById(1);
  }

  // The app's own hash history, because a memory history never runs navigation blockers on back
  window.history.replaceState(null, '', `/#${url}`);
  const history = createHashHistory();
  onTestFinished(() => {
    history.destroy();
  });

  const store = configureStore();
  // The router keeps a shown pending component up for 500ms by default, which would stall every render
  const router = createAppRouter(store, { history, defaultPendingMinMs: 0 });

  const view = rtlRender(
    <RootProvider store={store}>
      <RouterProvider router={router} />
    </RootProvider>,
  );

  await act(() => router.load());

  return view;
};
