import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";

import { modoApi, toApiErrorPayload } from "@/services/apiClient";
import {
  ApiErrorPayload,
  ApproveStatusCode,
  DateRangeParams,
  EntityParam,
  GenericRecord,
  OrderDetailParams,
  PurchaseOrderApprovalParams,
  PurchaseOrderDetailParams,
  SalesDetailParams,
} from "@/types/api";

import { forceLocalLogout, logoutUser } from "./authSlice";

interface ResourceState {
  data: GenericRecord | null;
  loading: boolean;
  error: ApiErrorPayload | null;
  lastUpdated: number | null;
}

function createResourceState(): ResourceState {
  return {
    data: null,
    loading: false,
    error: null,
    lastUpdated: null,
  };
}

export interface OperationsState {
  dashboard: ResourceState;
  products: ResourceState;
  stock: ResourceState;
  orders: ResourceState;
  orderDetail: ResourceState & { activeId: string | null };
  sales: ResourceState;
  salesDetail: ResourceState & { activeId: string | null };
  outstanding: ResourceState;
  purchaseOrders: ResourceState;
  purchaseOrderDetail: ResourceState & { activeId: string | null };
  poApprovals: ResourceState & { approveStatus: ApproveStatusCode };
}

const initialState: OperationsState = {
  dashboard: createResourceState(),
  products: createResourceState(),
  stock: createResourceState(),
  orders: createResourceState(),
  orderDetail: { ...createResourceState(), activeId: null },
  sales: createResourceState(),
  salesDetail: { ...createResourceState(), activeId: null },
  outstanding: createResourceState(),
  purchaseOrders: createResourceState(),
  purchaseOrderDetail: { ...createResourceState(), activeId: null },
  poApprovals: { ...createResourceState(), approveStatus: 0 },
};

export const fetchDashboard = createAsyncThunk<
  GenericRecord,
  DateRangeParams,
  { rejectValue: ApiErrorPayload }
>("operations/fetchDashboard", async (params, { rejectWithValue }) => {
  try {
    return await modoApi.getDashboard(params);
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const fetchProducts = createAsyncThunk<
  GenericRecord,
  DateRangeParams,
  { rejectValue: ApiErrorPayload }
>("operations/fetchProducts", async (params, { rejectWithValue }) => {
  try {
    return await modoApi.getProducts(params);
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const fetchStock = createAsyncThunk<
  GenericRecord,
  EntityParam,
  { rejectValue: ApiErrorPayload }
>("operations/fetchStock", async (params, { rejectWithValue }) => {
  try {
    return await modoApi.getStock(params);
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const fetchOrders = createAsyncThunk<
  GenericRecord,
  DateRangeParams,
  { rejectValue: ApiErrorPayload }
>("operations/fetchOrders", async (params, { rejectWithValue }) => {
  try {
    return await modoApi.getOrders(params);
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const fetchOrderDetail = createAsyncThunk<
  { data: GenericRecord; id: string },
  OrderDetailParams,
  { rejectValue: ApiErrorPayload }
>("operations/fetchOrderDetail", async (params, { rejectWithValue }) => {
  try {
    const data = await modoApi.getOrderDetails(params);
    return { data, id: String(params.orderId) };
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const fetchSales = createAsyncThunk<
  GenericRecord,
  DateRangeParams,
  { rejectValue: ApiErrorPayload }
>("operations/fetchSales", async (params, { rejectWithValue }) => {
  try {
    return await modoApi.getSales(params);
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const fetchSalesDetail = createAsyncThunk<
  { data: GenericRecord; id: string },
  SalesDetailParams,
  { rejectValue: ApiErrorPayload }
>("operations/fetchSalesDetail", async (params, { rejectWithValue }) => {
  try {
    const data = await modoApi.getSalesDetails(params);
    return { data, id: String(params.salesId) };
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const fetchOutstanding = createAsyncThunk<
  GenericRecord,
  DateRangeParams,
  { rejectValue: ApiErrorPayload }
>("operations/fetchOutstanding", async (params, { rejectWithValue }) => {
  try {
    return await modoApi.getOutstanding(params);
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const fetchPurchaseOrders = createAsyncThunk<
  GenericRecord,
  DateRangeParams,
  { rejectValue: ApiErrorPayload }
>("operations/fetchPurchaseOrders", async (params, { rejectWithValue }) => {
  try {
    return await modoApi.getPurchaseOrders(params);
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const fetchPurchaseOrderDetail = createAsyncThunk<
  { data: GenericRecord; id: string },
  PurchaseOrderDetailParams,
  { rejectValue: ApiErrorPayload }
>(
  "operations/fetchPurchaseOrderDetail",
  async (params, { rejectWithValue }) => {
    try {
      const data = await modoApi.getPurchaseOrderDetails(params);
      return { data, id: String(params.purchaseOrderId) };
    } catch (err) {
      return rejectWithValue(toApiErrorPayload(err));
    }
  },
);

export const fetchPoApprovals = createAsyncThunk<
  { data: GenericRecord; approve_status: ApproveStatusCode },
  PurchaseOrderApprovalParams,
  { rejectValue: ApiErrorPayload }
>("operations/fetchPoApprovals", async (params, { rejectWithValue }) => {
  try {
    const data = await modoApi.getPurchaseOrderApprovals(params);
    return { data, approve_status: params.approve_status };
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

const operationsSlice = createSlice({
  name: "operations",
  initialState,
  reducers: {
    setApprovalStatus: (state, action: PayloadAction<ApproveStatusCode>) => {
      state.poApprovals.approveStatus = action.payload;
    },
    clearOperationsState: () => initialState,
  },
  extraReducers: (builder) => {
    const bindSimple = (
      thunk:
        | typeof fetchDashboard
        | typeof fetchProducts
        | typeof fetchStock
        | typeof fetchOrders
        | typeof fetchSales
        | typeof fetchOutstanding
        | typeof fetchPurchaseOrders,
      key:
        | "dashboard"
        | "products"
        | "stock"
        | "orders"
        | "sales"
        | "outstanding"
        | "purchaseOrders",
    ) => {
      builder
        .addCase(thunk.pending, (state) => {
          state[key].loading = true;
          state[key].error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state[key].loading = false;
          state[key].data = action.payload;
          state[key].error = null;
          state[key].lastUpdated = Date.now();
        })
        .addCase(thunk.rejected, (state, action) => {
          state[key].loading = false;
          state[key].error = action.payload ?? {
            status: 0,
            message: "Unable to load data.",
          };
        });
    };

    bindSimple(fetchDashboard, "dashboard");
    bindSimple(fetchProducts, "products");
    bindSimple(fetchStock, "stock");
    bindSimple(fetchOrders, "orders");
    bindSimple(fetchSales, "sales");
    bindSimple(fetchOutstanding, "outstanding");
    bindSimple(fetchPurchaseOrders, "purchaseOrders");

    // Order detail
    builder
      .addCase(fetchOrderDetail.pending, (state, action) => {
        state.orderDetail.loading = true;
        state.orderDetail.error = null;
        state.orderDetail.activeId = String(action.meta.arg.orderId);
      })
      .addCase(fetchOrderDetail.fulfilled, (state, action) => {
        state.orderDetail.loading = false;
        state.orderDetail.data = action.payload.data;
        state.orderDetail.activeId = action.payload.id;
        state.orderDetail.lastUpdated = Date.now();
      })
      .addCase(fetchOrderDetail.rejected, (state, action) => {
        state.orderDetail.loading = false;
        state.orderDetail.error = action.payload ?? {
          status: 0,
          message: "Failed to load order.",
        };
      });

    // Sales detail
    builder
      .addCase(fetchSalesDetail.pending, (state, action) => {
        state.salesDetail.loading = true;
        state.salesDetail.error = null;
        state.salesDetail.activeId = String(action.meta.arg.salesId);
      })
      .addCase(fetchSalesDetail.fulfilled, (state, action) => {
        state.salesDetail.loading = false;
        state.salesDetail.data = action.payload.data;
        state.salesDetail.activeId = action.payload.id;
        state.salesDetail.lastUpdated = Date.now();
      })
      .addCase(fetchSalesDetail.rejected, (state, action) => {
        state.salesDetail.loading = false;
        state.salesDetail.error = action.payload ?? {
          status: 0,
          message: "Failed to load sale.",
        };
      });

    // Purchase order detail
    builder
      .addCase(fetchPurchaseOrderDetail.pending, (state, action) => {
        state.purchaseOrderDetail.loading = true;
        state.purchaseOrderDetail.error = null;
        state.purchaseOrderDetail.activeId = String(
          action.meta.arg.purchaseOrderId,
        );
      })
      .addCase(fetchPurchaseOrderDetail.fulfilled, (state, action) => {
        state.purchaseOrderDetail.loading = false;
        state.purchaseOrderDetail.data = action.payload.data;
        state.purchaseOrderDetail.activeId = action.payload.id;
        state.purchaseOrderDetail.lastUpdated = Date.now();
      })
      .addCase(fetchPurchaseOrderDetail.rejected, (state, action) => {
        state.purchaseOrderDetail.loading = false;
        state.purchaseOrderDetail.error = action.payload ?? {
          status: 0,
          message: "Failed to load purchase order.",
        };
      });

    // PO Approvals
    builder
      .addCase(fetchPoApprovals.pending, (state) => {
        state.poApprovals.loading = true;
        state.poApprovals.error = null;
      })
      .addCase(fetchPoApprovals.fulfilled, (state, action) => {
        state.poApprovals.loading = false;
        state.poApprovals.data = action.payload.data;
        state.poApprovals.approveStatus = action.payload.approve_status;
        state.poApprovals.lastUpdated = Date.now();
      })
      .addCase(fetchPoApprovals.rejected, (state, action) => {
        state.poApprovals.loading = false;
        state.poApprovals.error = action.payload ?? {
          status: 0,
          message: "Failed to load PO approvals.",
        };
      })
      .addCase(logoutUser.fulfilled, () => initialState)
      .addCase(forceLocalLogout, () => initialState);
  },
});

export const { setApprovalStatus, clearOperationsState } =
  operationsSlice.actions;
export default operationsSlice.reducer;
