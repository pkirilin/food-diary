import { Divider, MenuItem, TextField, Typography } from '@mui/material';
import { type FC, type ChangeEventHandler } from 'react';
import { categoryLib } from '@/entities/category';
import { productModel } from '@/entities/product';
import { useAppDispatch, useAppSelector } from '@/shared/store';
import { type SelectOption } from '@/shared/types';
import * as styles from '../styles';

const ANY_CATEGORY_VALUE = ' ';

export const SearchByCategory: FC = () => {
  const category = useAppSelector(state => productModel.selectProducts(state).filter.category);
  const { categories } = categoryLib.useCategoriesForSelect();
  const dispatch = useAppDispatch();

  const findSelectedCategory = (selectedValue: string): SelectOption | null => {
    if (selectedValue === ANY_CATEGORY_VALUE) {
      return null;
    }
    return categories.find(c => c.id === Number(selectedValue)) ?? null;
  };

  const handleChange: ChangeEventHandler<HTMLInputElement> = event => {
    const selectedCategory = findSelectedCategory(event.target.value);
    dispatch(productModel.actions.filterByCategoryChanged(selectedCategory));
  };

  return (
    <TextField
      select
      size="small"
      label="Category"
      sx={styles.searchField}
      value={category?.id ?? ANY_CATEGORY_VALUE}
      onChange={handleChange}
    >
      <MenuItem value={ANY_CATEGORY_VALUE}>Any</MenuItem>
      {categories.length > 0 && <Divider />}
      {categories.map(({ id, name }) => (
        <MenuItem key={id} value={id}>
          <Typography noWrap>{name}</Typography>
        </MenuItem>
      ))}
    </TextField>
  );
};
