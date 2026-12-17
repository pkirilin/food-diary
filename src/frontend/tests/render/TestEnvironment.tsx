import { type PropsWithChildren, type FC, useEffect } from 'react';
import { productModel } from '@/entities/product';
import { useAppDispatch } from '@/shared/store';

interface TestEnvironmentProps {
  pageSizeOverride?: number;
}

const TestEnvironment: FC<PropsWithChildren<TestEnvironmentProps>> = ({
  children,
  pageSizeOverride,
}) => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (pageSizeOverride != null) {
      dispatch(productModel.actions.pageSizeChanged(pageSizeOverride));
    }
  }, [dispatch, pageSizeOverride]);

  return children;
};

export default TestEnvironment;
