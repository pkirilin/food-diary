import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { IconButton, ListItem, ListItemButton, ListItemText } from '@mui/material';
import { type FC } from 'react';
import { foodLogModel } from '@/entities/foodLog';
import { MissingNutritionValuesIndicator, productModel } from '@/entities/product';
import { holdSoftKeyboardForNextField } from '@/shared/lib';
import { useAppDispatch, useAppSelector } from '@/shared/store';

interface Props {
  product: foodLogModel.MealDraftProduct;
  onOpen: (productId: number) => void;
  onFoodLogAdded: () => void;
}

export const FoundProductListItem: FC<Props> = ({ product, onOpen, onFoodLogAdded }) => {
  const dispatch = useAppDispatch();
  const isInMealDraft = useAppSelector(state =>
    foodLogModel.selectors.isInMealDraft(state, product.id),
  );

  const handleToggle = (): void => {
    if (isInMealDraft) {
      dispatch(foodLogModel.actions.foodLogRemoved(product.id));
      return;
    }

    dispatch(foodLogModel.actions.foodLogAdded({ product, quantity: product.defaultQuantity }));
    onFoodLogAdded();
  };

  return (
    <ListItem
      disablePadding
      secondaryAction={
        <IconButton
          edge="end"
          color={isInMealDraft ? 'success' : 'primary'}
          aria-label={`${isInMealDraft ? 'Remove' : 'Add'} ${product.name}`}
          // Keeps focus in the search field, so a phone's keyboard stays open
          onMouseDown={event => {
            event.preventDefault();
          }}
          onClick={handleToggle}
        >
          {isInMealDraft ? <CheckCircleIcon /> : <AddCircleOutlineIcon />}
        </IconButton>
      }
    >
      <ListItemButton
        selected={isInMealDraft}
        sx={{ gap: 1 }}
        onClick={() => {
          holdSoftKeyboardForNextField();
          onOpen(product.id);
        }}
      >
        <ListItemText
          primary={product.name}
          secondary={`${product.defaultQuantity} g · ${foodLogModel.calculateCalories({ product, quantity: product.defaultQuantity })} kcal`}
        />
        {productModel.hasMissingNutritionValues(product) && <MissingNutritionValuesIndicator />}
      </ListItemButton>
    </ListItem>
  );
};
