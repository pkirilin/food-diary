import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import { ROUTER_DEVTOOLS_ENABLED } from '@/shared/config';
import { type AppStore } from '@/shared/store';
import { ErrorLayout, NotFoundPage } from '../ui';

interface RouterContext {
  store: AppStore;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  staticData: { appBar: null },
  component: RootLayout,
  notFoundComponent: RootNotFound,
});

function RootLayout() {
  return (
    <>
      <Outlet />
      {ROUTER_DEVTOOLS_ENABLED && <TanStackRouterDevtools />}
    </>
  );
}

function RootNotFound() {
  return (
    <ErrorLayout>
      <NotFoundPage />
    </ErrorLayout>
  );
}
