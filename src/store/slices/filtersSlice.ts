import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';

import { modoApi, toApiErrorPayload } from '@/services/apiClient';
import { normalizeEntities } from '@/services/normalizers';
import {
  ApiErrorPayload,
  AuthEntityItem,
  GenericRecord,
  NormalizedEntity,
} from '@/types/api';
import { getPresetDateRange } from '@/utils/date';
import { loadSelectedEntityId, saveSelectedEntityId } from '@/utils/storage';

import { forceLocalLogout, hydrateAuth, logoutUser, verifyLoginOtp } from './authSlice';

const defaultRange = getPresetDateRange('30d');

function mapAuthEntities(list?: AuthEntityItem[]): NormalizedEntity[] {
  if (!Array.isArray(list)) return [];
  return list.map((item) => ({
    id: item.entity_id,
    name: item.entity_name,
    code: item.gst ? `GST: ${item.gst}` : undefined,
    raw: { ...item },
  }));
}

export interface FiltersState {
  entityId: string | number | null;
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
  entities: NormalizedEntity[];
  rawEntities: GenericRecord | null;
  entitiesLoading: boolean;
  entitiesError: ApiErrorPayload | null;
}

const initialState: FiltersState = {
  entityId: null,
  fromDate: defaultRange.fromDate,
  toDate: defaultRange.toDate,
  entities: [],
  rawEntities: null,
  entitiesLoading: false,
  entitiesError: null,
};

export const hydrateEntityFilter = createAsyncThunk(
  'filters/hydrateEntityFilter',
  async (fallbackEntityId: number | string | undefined) => {
    const saved = await loadSelectedEntityId();
    return saved ?? (fallbackEntityId !== undefined ? String(fallbackEntityId) : null);
  }
);

export const fetchEntities = createAsyncThunk<
  { entities: NormalizedEntity[]; raw: GenericRecord },
  { entity_id: number | string },
  { rejectValue: ApiErrorPayload }
>('filters/fetchEntities', async ({ entity_id }, { rejectWithValue }) => {
  try {
    const raw = await modoApi.getEntities({ entity_id });
    return { entities: normalizeEntities(raw), raw };
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const selectEntity = createAsyncThunk<string | number, string | number>(
  'filters/selectEntity',
  async (entityId) => {
    await saveSelectedEntityId(entityId);
    return entityId;
  }
);

const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    setDateRange: (state, action: PayloadAction<{ fromDate: string; toDate: string }>) => {
      state.fromDate = action.payload.fromDate;
      state.toDate = action.payload.toDate;
    },
    setEntityIdLocal: (state, action: PayloadAction<string | number>) => {
      state.entityId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrateAuth.fulfilled, (state, action) => {
        if (action.payload?.entity_id && state.entityId === null) {
          state.entityId = action.payload.entity_id;
        }
        if (action.payload?.entity_ids?.length && state.entities.length === 0) {
          state.entities = mapAuthEntities(action.payload.entity_ids);
        }
      })
      .addCase(hydrateEntityFilter.fulfilled, (state, action) => {
        if (action.payload !== null) {
          state.entityId = action.payload;
        }
      })
      .addCase(verifyLoginOtp.fulfilled, (state, action) => {
        state.entityId = action.payload.entity_id;
        if (action.payload.entity_ids?.length) {
          state.entities = mapAuthEntities(action.payload.entity_ids);
        }
      })
      .addCase(selectEntity.fulfilled, (state, action) => {
        state.entityId = action.payload;
      })
      .addCase(fetchEntities.pending, (state) => {
        state.entitiesLoading = true;
        state.entitiesError = null;
      })
      .addCase(fetchEntities.fulfilled, (state, action) => {
        state.entitiesLoading = false;
        if (action.payload.entities.length > 0) {
          state.entities = action.payload.entities;
        }
        state.rawEntities = action.payload.raw;
        if (state.entityId === null && state.entities.length > 0) {
          state.entityId = state.entities[0].id;
        }
      })
      .addCase(fetchEntities.rejected, (state, action) => {
        state.entitiesLoading = false;
        state.entitiesError = action.payload ?? { status: 0, message: 'Failed to load entities.' };
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.entityId = null;
        state.entities = [];
        state.rawEntities = null;
        state.entitiesError = null;
      })
      .addCase(forceLocalLogout, (state) => {
        state.entityId = null;
        state.entities = [];
        state.rawEntities = null;
        state.entitiesError = null;
      });
  },
});

export const { setDateRange, setEntityIdLocal } = filtersSlice.actions;
export default filtersSlice.reducer;
