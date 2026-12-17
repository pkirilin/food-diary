import { screen } from '@testing-library/react';
import { render } from '@tests/render';
import Products from './Products';

test('renders supplied Product actions in the toolbar and each loaded row', async () => {
  await render(
    <Products
      createProduct={<button type="button">Create Product</button>}
      renderProductActions={product => <button type="button">Inspect {product.name}</button>}
    />,
  );

  expect(screen.getByRole('button', { name: 'Create Product' })).toBeVisible();
  expect(await screen.findByRole('button', { name: 'Inspect Bread' })).toBeVisible();
});
