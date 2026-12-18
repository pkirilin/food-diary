import '@/entities/foodLog/model';
import '@/entities/product/model';
import { logFoodModel } from '@/features/logFood';
import { manageNoteModel } from '@/features/manageNote';
import { configureStore } from '@/shared/store';

export const createAppStore = () =>
  configureStore(
    manageNoteModel.imageUrlsListener.middleware,
    logFoodModel.recognitionPhotoUrlsListener.middleware,
  );
