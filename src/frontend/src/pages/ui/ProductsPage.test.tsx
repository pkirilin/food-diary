import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '@tests/render';
import { ProductsPage } from './ProductsPage';

test('opens the Product creation dialog from the supplied toolbar action', async () => {
  const user = userEvent.setup();
  await render(<ProductsPage />);

  const createAction = await screen.findByLabelText('Add new product');
  const createButton = within(createAction).getByRole('button');
  await waitFor(() => expect(createButton).toBeEnabled());
  await user.click(createButton);

  expect(await screen.findByRole('dialog', { name: 'New product' })).toBeVisible();
});

test('opens the Product editing dialog for the selected row', async () => {
  const user = userEvent.setup();
  await render(<ProductsPage />);

  await user.click(
    await screen.findByRole('button', { name: 'Open edit product dialog for Bread' }),
  );

  expect(await screen.findByRole('dialog', { name: 'Edit product' })).toBeVisible();
  expect(screen.getByRole('textbox', { name: /name/i })).toHaveValue('Bread');
});
