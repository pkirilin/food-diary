import { zodResolver } from '@hookform/resolvers/zod';
import EditIcon from '@mui/icons-material/Edit';
import {
  Box,
  Button,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { type FC } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { foodLogModel } from '@/entities/foodLog';
import { MissingNutritionValuesAlert, productModel } from '@/entities/product';
import { holdSoftKeyboardForNextField, quantitySchema } from '@/shared/lib';
import { useAppDispatch } from '@/shared/store';

const quantityFormSchema = z.object({ quantity: quantitySchema });

interface Props {
  product: foodLogModel.MealDraftProduct;
  foodLog: foodLogModel.MealDraftFoodLog | null;
  onDone: () => void;
  onEditProduct: () => void;
}

export const FoodLogQuantityForm: FC<Props> = ({ product, foodLog, onDone, onEditProduct }) => {
  const dispatch = useAppDispatch();

  const { control, handleSubmit, formState } = useForm({
    mode: 'onChange',
    resolver: zodResolver(quantityFormSchema),
    defaultValues: { quantity: foodLog?.quantity ?? product.defaultQuantity },
  });

  const typedQuantity = quantitySchema.safeParse(useWatch({ control, name: 'quantity' }));
  const quantityInvalid = formState.errors.quantity !== undefined;

  return (
    <Stack
      component="form"
      spacing={2}
      onSubmit={event => {
        if (!quantityInvalid) {
          holdSoftKeyboardForNextField();
        }

        void handleSubmit(({ quantity }) => {
          if (foodLog === null) {
            dispatch(foodLogModel.actions.foodLogAdded({ product, quantity }));
          } else {
            dispatch(
              foodLogModel.actions.foodLogQuantityChanged({ productId: product.id, quantity }),
            );
          }

          onDone();
        })(event);
      }}
    >
      {productModel.hasMissingNutritionValues(product) && (
        <MissingNutritionValuesAlert scope="product" />
      )}
      <Stack direction="row" spacing={2}>
        <Box sx={{ width: '100%' }}>
          <Typography variant="h6" component="h2">
            {product.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {`${product.calories} kcal per 100 g`}
          </Typography>
        </Box>
        <IconButton
          aria-label="edit product"
          onClick={() => {
            holdSoftKeyboardForNextField();
            onEditProduct();
          }}
        >
          <EditIcon />
        </IconButton>
      </Stack>
      <Controller
        name="quantity"
        control={control}
        render={({ field }) => (
          <TextField
            {...field}
            autoFocus
            fullWidth
            label="Quantity"
            error={quantityInvalid}
            helperText={
              typedQuantity.success && !quantityInvalid
                ? `${foodLogModel.calculateCalories({ product, quantity: typedQuantity.data })} kcal`
                : 'Enter a whole number from 10 to 1000'
            }
            onFocus={event => {
              event.target.select();
            }}
            slotProps={{
              input: {
                endAdornment: <InputAdornment position="end">g</InputAdornment>,
              },
              htmlInput: {
                type: 'text',
                inputMode: 'numeric',
              },
            }}
          />
        )}
      />
      <Stack
        direction="row"
        sx={{
          position: 'sticky',
          bottom: 0,
          py: 2,
          justifyContent: 'flex-end',
          zIndex: theme => theme.zIndex.fab,
          bgcolor: 'background.default',
        }}
      >
        <Button
          sx={{ width: { xs: '100%', md: 'auto' } }}
          type="submit"
          variant="contained"
          size="large"
          disabled={quantityInvalid}
        >
          {foodLog === null ? 'Add' : 'Save'}
        </Button>
      </Stack>
    </Stack>
  );
};
