import EditIcon from '@mui/icons-material/Edit';
import { IconButton, Tooltip } from '@mui/material';
import { type FC, type ReactElement } from 'react';
import { type Product } from '@/entities/product';
import { AddProduct, EditProduct } from '@/features/product/addEdit';
import { Products } from '@/features/products';
import { PageContainer } from '@/shared/ui';

const renderProductActions = (product: Product): ReactElement => (
  <EditProduct
    product={product}
    renderTrigger={openEditDialog => (
      <Tooltip title="Edit product">
        <span>
          <IconButton
            onClick={openEditDialog}
            size="large"
            aria-label={`Open edit product dialog for ${product.name}`}
          >
            <EditIcon />
          </IconButton>
        </span>
      </Tooltip>
    )}
  />
);

export const ProductsPage: FC = () => (
  <PageContainer>
    <Products createProduct={<AddProduct />} renderProductActions={renderProductActions} />
  </PageContainer>
);
