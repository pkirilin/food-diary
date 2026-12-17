import { createFileRoute } from '@tanstack/react-router';
import { productApi, productLib, productModel } from '@/entities/product';
import { ProductsPage } from '@/pages/ui/ProductsPage';

export const Route = createFileRoute('/_app/products')({
  staticData: {
    appBar: { variant: 'menu', title: 'Products' },
  },
  loader: async ({ context }) => {
    const request = productLib.mapToGetProductsRequest(
      productModel.selectProducts(context.store.getState()).filter,
    );
    const productsQueryPromise = context.store.dispatch(
      productApi.endpoints.getProducts.initiate(request),
    );

    try {
      await productsQueryPromise;
    } finally {
      productsQueryPromise.unsubscribe();
    }
  },
  component: ProductsPage,
});
