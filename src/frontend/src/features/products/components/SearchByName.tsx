import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';
import { TextField, InputAdornment, IconButton } from '@mui/material';
import {
  useState,
  type FC,
  type ChangeEventHandler,
  useEffect,
  type MouseEventHandler,
} from 'react';
import { useDebounce } from 'use-debounce';
import { productModel } from '@/entities/product';
import { useAppDispatch, useAppSelector } from '@/shared/store';
import * as styles from '../styles';

const DEBOUNCE_QUERY_DELAY = 500;
const DEBOUNCE_QUERY_LENGTH_THRESHOLD = 3;

export const SearchByName: FC = () => {
  const filterQuery = useAppSelector(
    state => productModel.selectProducts(state).filter.productSearchName ?? '',
  );
  const filterChanged = useAppSelector(state => productModel.selectProducts(state).filter.changed);
  const [query, setQuery] = useState(filterQuery);
  const [queryTouched, setQueryTouched] = useState(false);
  const [debouncedQuery] = useDebounce(query, DEBOUNCE_QUERY_DELAY);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!queryTouched) {
      return;
    }

    if (query === '') {
      dispatch(productModel.actions.productSearchNameChanged(query));
      return;
    }

    if (debouncedQuery.length >= DEBOUNCE_QUERY_LENGTH_THRESHOLD) {
      dispatch(productModel.actions.productSearchNameChanged(debouncedQuery));
    }
  }, [queryTouched, query, debouncedQuery, dispatch]);

  useEffect(() => {
    if (!filterChanged) {
      setQuery('');
      setQueryTouched(false);
    }
  }, [filterChanged]);

  const handleQueryChange: ChangeEventHandler<HTMLInputElement> = event => {
    setQuery(event.target.value);
    setQueryTouched(true);
  };

  const handleQueryClear: MouseEventHandler<HTMLButtonElement> = () => {
    setQuery('');
  };

  return (
    <TextField
      size="small"
      placeholder="Search by name"
      value={query}
      onChange={handleQueryChange}
      sx={styles.searchField}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: query ? (
            <InputAdornment position="end">
              <IconButton size="small" onClick={handleQueryClear}>
                <ClearIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ) : null,
        },
      }}
    />
  );
};
