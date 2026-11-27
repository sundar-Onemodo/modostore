import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type ModalVariant = 'info' | 'success' | 'warning' | 'error' | 'confirm';

export interface ModalAction {
  label: string;
  variant?: 'primary' | 'secondary' | 'danger';
  actionId?: string;
}

export interface ModalState {
  visible: boolean;
  variant: ModalVariant;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  actionId?: string;
}

const initialState: ModalState = {
  visible: false,
  variant: 'info',
  title: '',
  message: '',
};

const modalSlice = createSlice({
  name: 'modal',
  initialState,
  reducers: {
    showModal: (
      state,
      action: PayloadAction<{
        variant?: ModalVariant;
        title: string;
        message: string;
        confirmLabel?: string;
        cancelLabel?: string;
        actionId?: string;
      }>
    ) => {
      state.visible = true;
      state.variant = action.payload.variant ?? 'info';
      state.title = action.payload.title;
      state.message = action.payload.message;
      state.confirmLabel = action.payload.confirmLabel;
      state.cancelLabel = action.payload.cancelLabel;
      state.actionId = action.payload.actionId;
    },
    hideModal: (state) => {
      state.visible = false;
      state.actionId = undefined;
    },
  },
});

export const { showModal, hideModal } = modalSlice.actions;
export default modalSlice.reducer;
