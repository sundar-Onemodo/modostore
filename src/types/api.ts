export type ApproveStatusCode = 0 | 1 | -1;

export const APPROVE_STATUS_LABELS: Record<ApproveStatusCode, string> = {
  0: 'Pending',
  1: 'Approved',
  '-1': 'Rejected',
};

export interface LoginRequest {
  mobile: string;
}

export interface LoginResponse {
  requires_otp: boolean;
  challenge: string;
  message?: string;
}

export interface VerifyOtpRequest {
  challenge: string;
  otp: number;
}

export interface AuthEntityItem {
  entity_id: number;
  entity_name: string;
  gst?: string | null;
}

export interface AuthUserData {
  token: string;
  expires_in: number;
  entity_id: number;
  entity_ids?: AuthEntityItem[];
  email_address: string;
  user_name: string;
  mobile?: string;
  role?: string;
}

export interface VerifyOtpResponse {
  data: AuthUserData;
  message?: string;
}

export interface DateRangeParams {
  entity_id: number | string;
  from_date: string; // YYYY-MM-DD
  to_date: string; // YYYY-MM-DD
}

export interface EntityParam {
  entity_id: number | string;
}

export interface OrderDetailParams extends DateRangeParams {
  orderId: number | string;
}

export interface SalesDetailParams extends DateRangeParams {
  salesId: number | string;
}

export interface PurchaseOrderDetailParams {
  purchaseOrderId: number | string;
}

export interface PurchaseOrderApprovalParams extends DateRangeParams {
  approve_status: ApproveStatusCode;
}

export type GenericRecord = Record<string, unknown>;

export interface ApiErrorPayload {
  status: number;
  message: string;
  errors?: Record<string, string[]>;
  isUnauthorized?: boolean;
  isRateLimited?: boolean;
  isNetworkError?: boolean;
}

export interface NormalizedEntity {
  id: number | string;
  name: string;
  code?: string;
  address?: string;
  city?: string;
  phone?: string;
  status?: string;
  raw: GenericRecord;
}

export interface NormalizedMetric {
  key: string;
  label: string;
  value: string;
  rawNumber?: number;
  isCurrency?: boolean;
  accent?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';
}

export interface NormalizedListItem {
  id: string;
  title: string;
  subtitle?: string;
  date?: string;
  status?: string;
  amount?: string;
  rawAmount?: number;
  quantity?: string;
  badgeText?: string;
  meta: { label: string; value: string }[];
  raw: GenericRecord;
}

export interface NormalizedLineItem {
  id: string;
  name: string;
  sku?: string;
  quantity: string;
  unitPrice?: string;
  tax?: string;
  total: string;
  raw: GenericRecord;
}

export interface NormalizedDetail {
  id: string;
  title: string;
  subtitle?: string;
  status?: string;
  date?: string;
  totalAmount?: string;
  fields: { label: string; value: string }[];
  lineItems: NormalizedLineItem[];
  raw: GenericRecord;
}
