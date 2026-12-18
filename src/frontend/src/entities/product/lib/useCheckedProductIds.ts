import { createSelector } from '@reduxjs/toolkit';
import { useAppSelector } from '@/shared/store';
import { selectProducts } from '../model';

const selectCheckedProductIds = createSelector(selectProducts, state => state.checkedProductIds);

export const useCheckedProductIds = (): number[] => useAppSelector(selectCheckedProductIds);
