import { Paper } from '@mui/material';
import { useEffect, type FC } from 'react';
import { type Product, productLib, productModel } from '@/entities/product';
import { useAppDispatch, useAppSelector } from '@/shared/store';
import { LoadingContainer } from '@/shared/ui';
import ProductsTable from '../components/ProductsTable';
import ProductsTablePagination from '../components/ProductsTablePagination';
import ProductsTableToolbar from '../components/ProductsTableToolbar';

const Products: FC = () => {
  const products = productLib.useProducts();
  const checkedProductIds = productLib.useCheckedProductIds();
  const filterChanged = useAppSelector(state => productModel.selectProducts(state).filter.changed);
  const dispatch = useAppDispatch();

  useEffect(() => {
    return () => {
      if (filterChanged) {
        dispatch(productModel.actions.filterReset());
      }
    };
  }, [dispatch, filterChanged]);

  const handleCheckedProductsChange = (products: Product[], newCheckedIds: number[]): void => {
    if (newCheckedIds.length > 0) {
      dispatch(productModel.actions.productsUnchecked(products.map(p => p.id)));
    } else {
      dispatch(productModel.actions.productsChecked(products.map(p => p.id)));
    }
  };

  return (
    <Paper>
      <ProductsTableToolbar />
      <LoadingContainer loading={products.isFetching}>
        <ProductsTable
          products={products.data}
          checkedIds={checkedProductIds}
          onCheckedChange={handleCheckedProductsChange}
        />
      </LoadingContainer>
      <ProductsTablePagination />
    </Paper>
  );
};

export default Products;
