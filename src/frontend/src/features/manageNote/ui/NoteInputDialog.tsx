import { type FC, type ReactElement } from 'react';
import { categoryLib } from '@/entities/category';
import { type noteModel, type NoteItem } from '@/entities/note';
import { ProductForm } from '@/entities/product';
import { useAppDispatch, useAppSelector } from '@/shared/store';
import { Button, Dialog } from '@/shared/ui';
import { useLoadProductForEdit } from '../lib/useLoadProductForEdit';
import { useSubmitNote } from '../lib/useSubmitNote';
import { useSubmitProduct } from '../lib/useSubmitProduct';
import { actions, selectors, selectManageNote } from '../model';
import { ImageUploadStep } from './ImageUploadStep';
import { NoteForm } from './NoteForm';
import { ProductSearch } from './ProductSearch';

interface Props {
  date: string;
  mealType: noteModel.MealType;
  note?: NoteItem;
}

export const NoteInputDialog: FC<Props> = ({ date, mealType, note }) => {
  const dialogVisible = useAppSelector(state =>
    note ? selectors.editDialogVisible(state, note) : selectors.addDialogVisible(state, mealType),
  );

  const activeScreen = useAppSelector(selectors.activeScreen);
  const dialogTitle = useAppSelector(selectors.dialogTitle);
  const submitText = useAppSelector(selectors.submitText);
  const submitDisabled = useAppSelector(state => selectManageNote(state).submitDisabled);
  const isSubmitting = useAppSelector(state => selectManageNote(state).isSubmitting);
  const isLoading = useAppSelector(state => selectManageNote(state).isLoading);
  const dispatch = useAppDispatch();

  const handleSubmitNote = useSubmitNote(date);
  const handleSubmitProduct = useSubmitProduct(date);
  const [handleLoadProductForEdit, productForEditLoading] = useLoadProductForEdit();

  const getActiveFormId = (): string | null => {
    const activeScreenType = activeScreen.type;

    switch (activeScreenType) {
      case 'note-input':
        return activeScreen.formId;
      case 'product-input':
        return activeScreen.formId;
      case 'image-upload':
        return activeScreen.formId;
      case 'product-search':
        return null;
      default: {
        activeScreenType satisfies never;
        return null;
      }
    }
  };

  const handleDialogClose = (): void => {
    if (isLoading) {
      return;
    }

    dispatch(actions.noteDraftDiscarded());
  };

  const handleDiscardProduct = (): void => {
    dispatch(actions.productDraftDiscarded());
  };

  const { categories, categoriesLoading } = categoryLib.useCategoriesForSelect();

  const activeFormId = getActiveFormId();

  const renderContent = (): ReactElement => {
    switch (activeScreen.type) {
      case 'product-search':
        return <ProductSearch />;
      case 'note-input':
        return (
          <NoteForm
            formId={activeScreen.formId}
            defaultValues={activeScreen.note}
            productForEditLoading={productForEditLoading}
            isSubmitting={isSubmitting}
            submitDisabled={submitDisabled}
            onSubmit={handleSubmitNote}
            onLoadProductForEdit={handleLoadProductForEdit}
            onDiscardProduct={handleDiscardProduct}
          />
        );
      case 'product-input':
        return (
          <ProductForm
            formId={activeScreen.formId}
            autoFocus
            defaultValues={activeScreen.product}
            categories={categories}
            categoriesLoading={categoriesLoading}
            onSubmit={handleSubmitProduct}
          />
        );
      case 'image-upload':
        return (
          <ImageUploadStep images={activeScreen.images} onSubmitProduct={handleSubmitProduct} />
        );
      default:
        throw new Error(`Unexpected screen: ${JSON.stringify(activeScreen)}`);
    }
  };

  return (
    <Dialog
      pinToTop
      renderMode="fullScreenOnMobile"
      title={dialogTitle}
      opened={dialogVisible}
      onClose={handleDialogClose}
      content={renderContent()}
      renderCancel={props => (
        <Button {...props} type="button" disabled={isLoading} onClick={handleDialogClose}>
          Cancel
        </Button>
      )}
      renderSubmit={props => (
        <Button
          {...props}
          type="submit"
          form={activeFormId ?? undefined}
          disabled={activeFormId === null || submitDisabled}
          loading={isSubmitting}
        >
          {submitText}
        </Button>
      )}
    />
  );
};
