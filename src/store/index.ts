import { configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';

import { bindApiAuth } from '@/services/apiClient';
import { clearAuthSession } from '@/utils/storage';

import authReducer, { forceLocalLogout } from './slices/authSlice';
import filtersReducer from './slices/filtersSlice';
import modalReducer, { showModal } from './slices/modalSlice';
import operationsReducer from './slices/operationsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    filters: filtersReducer,
    operations: operationsReducer,
    modal: modalReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

let handlingUnauthorized = false;

bindApiAuth(
  () => store.getState().auth.token,
  () => {
    if (handlingUnauthorized) return;
    handlingUnauthorized = true;
    clearAuthSession().finally(() => {
      store.dispatch(forceLocalLogout());
      store.dispatch(
        showModal({
          variant: 'warning',
          title: 'Session Expired',
          message: 'Your authorization token expired or is invalid. Please sign in again.',
          confirmLabel: 'OK',
        })
      );
      setTimeout(() => {
        handlingUnauthorized = false;
      }, 1500);
    });
  }
);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
