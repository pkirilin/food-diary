import { type RecognizeNoteItem } from '@/entities/note';
import { type productModel } from '@/entities/product';
import { type SelectOption } from '@/shared/types';

export const toRecognizedProductFormValues = (
  { product, quantity }: RecognizeNoteItem,
  category: SelectOption | null,
): productModel.ProductFormValues => ({
  name: product.name.trim(),
  defaultQuantity: quantity,
  category,
  calories: product.caloriesCost,
  protein: product.protein,
  fats: product.fats,
  carbs: product.carbs,
  sugar: product.sugar,
  salt: product.salt,
});
