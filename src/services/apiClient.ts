import {
  ApiErrorPayload,
  DateRangeParams,
  EntityParam,
  GenericRecord,
  LoginRequest,
  LoginResponse,
  OrderDetailParams,
  PurchaseOrderApprovalParams,
  PurchaseOrderDetailParams,
  SalesDetailParams,
  VerifyOtpRequest,
  VerifyOtpResponse,
} from '@/types/api';

export const API_BASE_URL = 'https://modostores.com/api/v1/admin';

const REQUEST_TIMEOUT_MS = 20000;

export class ApiClientError extends Error {
  status: number;
  errors?: Record<string, string[]>;
  isUnauthorized: boolean;
  isRateLimited: boolean;
  isNetworkError: boolean;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiClientError';
    this.status = payload.status;
    this.errors = payload.errors;
    this.isUnauthorized = Boolean(payload.isUnauthorized);
    this.isRateLimited = Boolean(payload.isRateLimited);
    this.isNetworkError = Boolean(payload.isNetworkError);
  }

  toPayload(): ApiErrorPayload {
    return {
      status: this.status,
      message: this.message,
      errors: this.errors,
      isUnauthorized: this.isUnauthorized,
      isRateLimited: this.isRateLimited,
      isNetworkError: this.isNetworkError,
    };
  }
}

let tokenGetter: () => string | null = () => null;
let unauthorizedHandler: (() => void) | null = null;

export function bindApiAuth(
  getToken: () => string | null,
  onUnauthorized?: () => void
): void {
  tokenGetter = getToken;
  unauthorizedHandler = onUnauthorized ?? null;
}

function buildQueryString(params?: Record<string, string | number | undefined | null>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      search.append(key, String(value));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

function extractErrorMessage(body: unknown, status: number): {
  message: string;
  errors?: Record<string, string[]>;
} {
  if (body && typeof body === 'object') {
    const obj = body as Record<string, unknown>;
    const errors =
      obj.errors && typeof obj.errors === 'object'
        ? (obj.errors as Record<string, string[]>)
        : undefined;

    if (errors) {
      const firstKey = Object.keys(errors)[0];
      const firstList = firstKey ? errors[firstKey] : undefined;
      if (Array.isArray(firstList) && firstList.length > 0 && typeof firstList[0] === 'string') {
        return { message: firstList[0], errors };
      }
    }

    if (typeof obj.message === 'string' && obj.message.trim().length > 0) {
      return { message: obj.message, errors };
    }
    if (typeof obj.error === 'string' && obj.error.trim().length > 0) {
      return { message: obj.error, errors };
    }
  }

  if (status === 401) return { message: 'Your session has expired. Please sign in again.' };
  if (status === 403) return { message: 'You do not have permission to access this resource.' };
  if (status === 404) return { message: 'The requested endpoint or record was not found.' };
  if (status === 422) return { message: 'Please check the submitted fields and try again.' };
  if (status === 429) return { message: 'Too many requests. Please wait a moment and try again.' };
  if (status >= 500) return { message: 'Server error occurred. Please try again shortly.' };

  return { message: `Request failed with status ${status}.` };
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST';
    params?: Record<string, string | number | undefined | null>;
    body?: unknown;
    requiresAuth?: boolean;
  } = {}
): Promise<T> {
  const { method = 'GET', params, body, requiresAuth = true } = options;
  const url = `${API_BASE_URL}${path}${buildQueryString(params)}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (requiresAuth) {
    const token = tokenGetter();
    if (!token) {
      unauthorizedHandler?.();
      throw new ApiClientError({
        status: 401,
        message: 'Authentication token is missing. Please sign in again.',
        isUnauthorized: true,
      });
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const rawText = await response.text();
    let parsed: unknown = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { message: rawText };
      }
    }

    if (!response.ok) {
      const { message, errors } = extractErrorMessage(parsed, response.status);
      const isUnauthorized = response.status === 401;
      if (isUnauthorized && requiresAuth && path !== '/logout') {
        unauthorizedHandler?.();
      }
      throw new ApiClientError({
        status: response.status,
        message,
        errors,
        isUnauthorized,
        isRateLimited: response.status === 429,
      });
    }

    return (parsed ?? {}) as T;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    const isAbort = err instanceof Error && err.name === 'AbortError';
    throw new ApiClientError({
      status: 0,
      message: isAbort
        ? 'Request timed out. Please check your internet connection and retry.'
        : 'Network error. Please verify your internet connection and try again.',
      isNetworkError: true,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

export const modoApi = {
  // 1. Login - POST /login
  login: (payload: LoginRequest) =>
    request<LoginResponse>('/login', {
      method: 'POST',
      body: payload,
      requiresAuth: false,
    }),

  // 2. Verify OTP - POST /verify-otp
  verifyOtp: (payload: VerifyOtpRequest) =>
    request<VerifyOtpResponse>('/verify-otp', {
      method: 'POST',
      body: payload,
      requiresAuth: false,
    }),

  // 3. Profile - GET /profile
  getProfile: () =>
    request<GenericRecord>('/profile', {
      method: 'GET',
      requiresAuth: true,
    }),

  // 4. Order Dashboard - GET /dashboard
  getDashboard: (params: DateRangeParams) =>
    request<GenericRecord>('/dashboard', {
      method: 'GET',
      params: { ...params },
      requiresAuth: true,
    }),

  // 5. Products - GET /products
  getProducts: (params: DateRangeParams) =>
    request<GenericRecord>('/products', {
      method: 'GET',
      params: { ...params },
      requiresAuth: true,
    }),

  // 6. Current Stock - GET /stock
  getStock: (params: EntityParam) =>
    request<GenericRecord>('/stock', {
      method: 'GET',
      params: { ...params },
      requiresAuth: true,
    }),

  // 7. View Orders - GET /orders
  getOrders: (params: DateRangeParams) =>
    request<GenericRecord>('/orders', {
      method: 'GET',
      params: { ...params },
      requiresAuth: true,
    }),

  // 8. View Order Details - GET /orders?orderId=...
  getOrderDetails: (params: OrderDetailParams) =>
    request<GenericRecord>('/orders', {
      method: 'GET',
      params: { ...params },
      requiresAuth: true,
    }),

  // 9. Assigned Entities - GET /entities
  getEntities: (params: EntityParam) =>
    request<GenericRecord>('/entities', {
      method: 'GET',
      params: { ...params },
      requiresAuth: true,
    }),

  // 10. Sales Report - GET /sales
  getSales: (params: DateRangeParams) =>
    request<GenericRecord>('/sales', {
      method: 'GET',
      params: { ...params },
      requiresAuth: true,
    }),

  // 11. Outstanding Customer - GET /outstanding
  getOutstanding: (params: DateRangeParams) =>
    request<GenericRecord>('/outstanding', {
      method: 'GET',
      params: { ...params },
      requiresAuth: true,
    }),

  // 12. Sales with Line Item - GET /sales/{{saleId}}/items
  getSalesDetails: ({ salesId, entity_id, from_date, to_date }: SalesDetailParams) =>
    request<GenericRecord>(`/sales/${encodeURIComponent(String(salesId))}/items`, {
      method: 'GET',
      params: { entity_id, from_date, to_date },
      requiresAuth: true,
    }),

  // 13. Purchase Orders - GET /purchase-orders
  getPurchaseOrders: (params: DateRangeParams) =>
    request<GenericRecord>('/purchase-orders', {
      method: 'GET',
      params: { ...params },
      requiresAuth: true,
    }),

  // 14. Purchase Order Details - GET /purchase-orders/{{purchaseOrderId}}
  getPurchaseOrderDetails: ({ purchaseOrderId }: PurchaseOrderDetailParams) =>
    request<GenericRecord>(`/purchase-orders/${encodeURIComponent(String(purchaseOrderId))}`, {
      method: 'GET',
      requiresAuth: true,
    }),

  // 15. Purchase Order Approvals - GET /purchase-orders/approvals
  getPurchaseOrderApprovals: (params: PurchaseOrderApprovalParams) =>
    request<GenericRecord>('/purchase-orders/approvals', {
      method: 'GET',
      params: { ...params },
      requiresAuth: true,
    }),

  // 16. Logout - POST /logout
  logout: () =>
    request<GenericRecord>('/logout', {
      method: 'POST',
      requiresAuth: true,
    }),
};

export function toApiErrorPayload(err: unknown): ApiErrorPayload {
  if (err instanceof ApiClientError) {
    return err.toPayload();
  }
  if (err instanceof Error) {
    return { status: 0, message: err.message };
  }
  return { status: 0, message: 'An unexpected error occurred.' };
}
