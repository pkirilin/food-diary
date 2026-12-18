import { type PayloadAction, createSlice, isAnyOf, type WithSlice } from '@reduxjs/toolkit';
import { foodLogModel } from '@/entities/foodLog';
import { type imageLib } from '@/shared/lib';
import { rootReducer } from '@/shared/store/rootReducer';

const initialState: imageLib.Image[] = [];

const slice = createSlice({
  name: 'recognitionPhotos',
  initialState,
  selectors: {
    recognitionPhotos: state => state,
  },
  reducers: {
    recognitionPhotosPicked: (_state, { payload }: PayloadAction<imageLib.Image[]>) => payload,
    recognitionEnded: () => initialState,
  },
  extraReducers: builder => {
    builder.addMatcher(
      isAnyOf(foodLogModel.actions.mealDraftDiscarded, foodLogModel.actions.mealDraftLogged),
      () => initialState,
    );
  },
});

declare module '@/shared/store/rootReducer' {
  interface LazyLoadedSlices extends WithSlice<typeof slice> {}
}

export const recognitionPhotosSlice = slice.injectInto(rootReducer);
