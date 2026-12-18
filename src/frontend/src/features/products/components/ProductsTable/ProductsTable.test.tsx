import { screen, render } from '@testing-library/react';
import { type Product } from '@/entities/product';
import ProductsTable from './ProductsTable';

describe('when products are empty', () => {
  test('should show empty data message', () => {
    render(
      <ProductsTable
        products={[]}
        checkedIds={[]}
        renderProductActions={() => null}
        onCheckedChange={vi.fn<(products: Product[], checkedIds: number[]) => void>()}
      />,
    );

    expect(screen.getByText(/no products found/i));
  });
});
