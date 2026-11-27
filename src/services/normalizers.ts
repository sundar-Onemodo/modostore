import {
  GenericRecord,
  NormalizedDetail,
  NormalizedEntity,
  NormalizedLineItem,
  NormalizedListItem,
  NormalizedMetric,
} from '@/types/api';
import { formatCurrency, formatDisplayDate, formatNumber } from '@/utils/date';

function isRecord(value: unknown): value is GenericRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function humanizeKey(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function pickFirst(obj: GenericRecord, keys: string[]): unknown {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') {
      return obj[k];
    }
  }
  return undefined;
}

function pickString(obj: GenericRecord, keys: string[]): string | undefined {
  const val = pickFirst(obj, keys);
  if (val === undefined) return undefined;
  if (isRecord(val)) {
    return pickString(val, ['name', 'title', 'label', 'code', 'email', 'mobile']);
  }
  return String(val);
}

function pickNumber(obj: GenericRecord, keys: string[]): number | undefined {
  const val = pickFirst(obj, keys);
  if (val === undefined) return undefined;
  const num = typeof val === 'number' ? val : Number(String(val).replace(/[^0-9.-]/g, ''));
  return Number.isNaN(num) ? undefined : num;
}

function looksLikeCurrencyKey(key: string): boolean {
  return /amount|total|revenue|sales|value|price|balance|due|outstanding|paid|tax|discount|subtotal|cost|worth/i.test(
    key
  );
}

export function unwrapDataPayload(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  if (raw.data !== undefined && raw.data !== null) {
    if (isRecord(raw.data) && Array.isArray(raw.data.data)) {
      return raw.data.data;
    }
    return raw.data;
  }
  return raw;
}

export function extractArray(raw: unknown, candidateKeys: string[] = []): GenericRecord[] {
  const unwrapped = unwrapDataPayload(raw);
  if (Array.isArray(unwrapped)) {
    return unwrapped.filter(isRecord);
  }
  if (!isRecord(unwrapped)) {
    if (isRecord(raw)) {
      for (const k of candidateKeys) {
        if (Array.isArray(raw[k])) return (raw[k] as unknown[]).filter(isRecord);
      }
    }
    return [];
  }

  const keys = [
    ...candidateKeys,
    'items',
    'rows',
    'list',
    'records',
    'results',
    'orders',
    'products',
    'stock',
    'sales',
    'entities',
    'customers',
    'outstanding',
    'purchase_orders',
    'purchaseOrders',
    'approvals',
    'data',
  ];

  for (const key of keys) {
    const val = unwrapped[key];
    if (Array.isArray(val)) {
      return val.filter(isRecord);
    }
  }

  for (const val of Object.values(unwrapped)) {
    if (Array.isArray(val) && val.some(isRecord)) {
      return val.filter(isRecord);
    }
  }

  return [];
}

export interface DashboardGroup {
  key: string;
  title: string;
  metrics: NormalizedMetric[];
}

export interface DashboardListSection {
  key: string;
  title: string;
  items: NormalizedListItem[];
}

export interface NormalizedDashboard {
  metrics: NormalizedMetric[];
  groups: DashboardGroup[];
  lists: DashboardListSection[];
}

function isIdLikeKey(key: string): boolean {
  return /(^|_)id$/i.test(key) || /Id$/.test(key) || /^uuid$/i.test(key);
}

function formatMetricEntry(
  key: string,
  value: unknown,
  idx: number
): NormalizedMetric | null {
  if (
    value === null ||
    value === undefined ||
    typeof value === 'object' ||
    isIdLikeKey(key) ||
    /^(page|per_page|total_pages|current_page|last_page|from|to|status|message)$/i.test(key)
  ) {
    return null;
  }

  const accents: NormalizedMetric['accent'][] = ['indigo', 'emerald', 'amber', 'sky', 'rose'];
  const num = typeof value === 'number' ? value : Number(String(value).replace(/,/g, ''));
  const isNumeric = !Number.isNaN(num) && String(value).trim() !== '';
  const isCurrency = looksLikeCurrencyKey(key);

  return {
    key,
    label: humanizeKey(key),
    value: isNumeric ? (isCurrency ? formatCurrency(num) : formatNumber(num)) : String(value),
    rawNumber: isNumeric ? num : undefined,
    isCurrency,
    accent: accents[idx % accents.length],
  };
}

export function extractDashboardData(raw: unknown): NormalizedDashboard {
  const unwrapped = unwrapDataPayload(raw);
  if (!isRecord(unwrapped)) {
    return { metrics: [], groups: [], lists: [] };
  }

  const metrics: NormalizedMetric[] = [];
  const groups: DashboardGroup[] = [];
  const lists: DashboardListSection[] = [];
  let idx = 0;

  for (const [key, value] of Object.entries(unwrapped)) {
    if (value === null || value === undefined) continue;

    if (Array.isArray(value)) {
      const records = value.filter(isRecord);
      if (records.length > 0) {
        const inferredKind = /product/i.test(key)
          ? 'products'
          : /stock/i.test(key)
            ? 'stock'
            : /sale/i.test(key)
              ? 'sales'
              : /outstanding|customer/i.test(key)
                ? 'outstanding'
                : /approval/i.test(key)
                  ? 'approvals'
                  : /purchase|po/i.test(key)
                    ? 'purchaseOrders'
                    : 'orders';
        lists.push({
          key,
          title: humanizeKey(key),
          items: normalizeListItems({ data: records }, inferredKind),
        });
      }
      continue;
    }

    if (isRecord(value)) {
      const groupMetrics: NormalizedMetric[] = [];
      let gIdx = 0;
      for (const [subKey, subVal] of Object.entries(value)) {
        const m = formatMetricEntry(subKey, subVal, gIdx);
        if (m) {
          groupMetrics.push(m);
          gIdx += 1;
        }
      }
      if (groupMetrics.length > 0) {
        groups.push({
          key,
          title: humanizeKey(key),
          metrics: groupMetrics,
        });
      }
      continue;
    }

    const scalarMetric = formatMetricEntry(key, value, idx);
    if (scalarMetric) {
      metrics.push(scalarMetric);
      idx += 1;
    }
  }

  return { metrics, groups, lists };
}

export function extractSummaryMetrics(raw: unknown): NormalizedMetric[] {
  const unwrapped = unwrapDataPayload(raw);
  const source: GenericRecord = isRecord(unwrapped)
    ? isRecord(unwrapped.summary)
      ? (unwrapped.summary as GenericRecord)
      : isRecord(unwrapped.totals)
        ? (unwrapped.totals as GenericRecord)
        : isRecord(unwrapped.metrics)
          ? (unwrapped.metrics as GenericRecord)
          : isRecord(unwrapped.kpis)
            ? (unwrapped.kpis as GenericRecord)
            : unwrapped
    : {};

  const accents: NormalizedMetric['accent'][] = ['indigo', 'emerald', 'amber', 'sky', 'rose'];
  const metrics: NormalizedMetric[] = [];
  let idx = 0;

  for (const [key, value] of Object.entries(source)) {
    if (
      value === null ||
      value === undefined ||
      typeof value === 'object' ||
      /^(id|entity_id|page|per_page|total_pages|current_page|last_page|from|to|status|message)$/i.test(
        key
      )
    ) {
      continue;
    }

    const num = typeof value === 'number' ? value : Number(String(value).replace(/,/g, ''));
    const isNumeric = !Number.isNaN(num) && String(value).trim() !== '';
    const isCurrency = looksLikeCurrencyKey(key);

    metrics.push({
      key,
      label: humanizeKey(key),
      value: isNumeric ? (isCurrency ? formatCurrency(num) : formatNumber(num)) : String(value),
      rawNumber: isNumeric ? num : undefined,
      isCurrency,
      accent: accents[idx % accents.length],
    });
    idx += 1;
  }

  return metrics;
}

export function normalizeEntities(raw: unknown): NormalizedEntity[] {
  const list = extractArray(raw, ['entities', 'assigned_entities', 'stores', 'branches']);
  if (list.length === 0) {
    const unwrapped = unwrapDataPayload(raw);
    if (isRecord(unwrapped) && (unwrapped.id !== undefined || unwrapped.entity_id !== undefined)) {
      list.push(unwrapped);
    }
  }

  return list.map((item, idx) => {
    const id = pickFirst(item, ['entity_id', 'id', 'store_id', 'code']) ?? idx + 1;
    const name =
      pickString(item, ['entity_name', 'name', 'store_name', 'branch_name', 'title', 'company_name']) ??
      'Assigned Store';
    const code = pickString(item, ['entity_code', 'code', 'short_code', 'gstin']);
    const address = pickString(item, ['address', 'location', 'street', 'full_address']);
    const city = pickString(item, ['city', 'state', 'region']);
    const phone = pickString(item, ['phone', 'mobile', 'contact_number']);
    const status = pickString(item, ['status', 'is_active', 'state']);

    return {
      id: typeof id === 'number' || typeof id === 'string' ? id : String(id),
      name,
      code,
      address,
      city,
      phone,
      status,
      raw: item,
    };
  });
}

function buildMeta(item: GenericRecord, skipKeys: Set<string>, limit = 4): { label: string; value: string }[] {
  const meta: { label: string; value: string }[] = [];
  for (const [key, val] of Object.entries(item)) {
    if (meta.length >= limit) break;
    if (
      skipKeys.has(key) ||
      isIdLikeKey(key) ||
      val === null ||
      val === undefined ||
      val === '' ||
      typeof val === 'object'
    ) {
      continue;
    }
    const str = looksLikeCurrencyKey(key)
      ? formatCurrency(val)
      : /date|_at$/i.test(key)
        ? formatDisplayDate(String(val))
        : String(val);
    meta.push({ label: humanizeKey(key), value: str });
  }
  return meta;
}

export function normalizeListItems(
  raw: unknown,
  kind: 'orders' | 'products' | 'stock' | 'sales' | 'outstanding' | 'purchaseOrders' | 'approvals'
): NormalizedListItem[] {
  const list = extractArray(raw, [kind]);

  return list.map((item, index) => {
    const rawId = pickFirst(item, [
      'id',
      'order_id',
      'orderId',
      'sales_id',
      'salesId',
      'sale_id',
      'purchase_order_id',
      'purchaseOrderId',
      'po_id',
      'product_id',
      'customer_id',
      'approval_id',
    ]);
    const id = rawId !== undefined ? String(rawId) : String(index + 1);

    let title = '';
    let subtitle: string | undefined;
    let date: string | undefined;
    let status: string | undefined;
    let rawAmount: number | undefined;
    let amount: string | undefined;
    let quantity: string | undefined;
    let badgeText: string | undefined;

    if (kind === 'orders') {
      title =
        pickString(item, ['order_number', 'order_no', 'invoice_no', 'code', 'reference_no', 'customer_name']) ??
        'Customer Order';
      subtitle = pickString(item, [
        'customer_name',
        'customer',
        'party_name',
        'client_name',
        'mobile',
        'phone',
      ]);
      date = pickString(item, ['order_date', 'date', 'created_at', 'updated_at']);
      status = pickString(item, ['status', 'order_status', 'payment_status']);
      rawAmount = pickNumber(item, ['total_amount', 'grand_total', 'net_amount', 'amount', 'total']);
      const itemsCount = pickNumber(item, ['items_count', 'total_items', 'qty', 'quantity']);
      if (itemsCount !== undefined) quantity = `${formatNumber(itemsCount)} items`;
    } else if (kind === 'products') {
      title = pickString(item, ['product_name', 'name', 'title', 'item_name']) ?? 'Product Item';
      subtitle = pickString(item, ['sku', 'product_code', 'barcode', 'category', 'brand']);
      date = pickString(item, ['date', 'updated_at', 'created_at']);
      status = pickString(item, ['status', 'stock_status']);
      rawAmount = pickNumber(item, ['selling_price', 'price', 'mrp', 'total_sales', 'revenue', 'rate']);
      const qty = pickNumber(item, ['sold_qty', 'quantity_sold', 'qty', 'stock', 'current_stock']);
      if (qty !== undefined) quantity = `Qty: ${formatNumber(qty)}`;
    } else if (kind === 'stock') {
      title = pickString(item, ['product_name', 'name', 'item_name', 'title']) ?? 'Stock Item';
      subtitle = pickString(item, ['sku', 'item_code', 'barcode', 'category', 'warehouse', 'unit']);
      status = pickString(item, ['status', 'stock_status']);
      const qty = pickNumber(item, [
        'current_stock',
        'stock',
        'available_qty',
        'available_stock',
        'qty',
        'quantity',
        'closing_stock',
      ]);
      if (qty !== undefined) {
        quantity = `${formatNumber(qty)} in stock`;
        if (!status) {
          status = qty <= 0 ? 'Out of Stock' : qty <= 10 ? 'Low Stock' : 'In Stock';
        }
      }
      rawAmount = pickNumber(item, ['stock_value', 'value', 'total_value', 'unit_price', 'price']);
    } else if (kind === 'sales') {
      title =
        pickString(item, ['invoice_no', 'bill_no', 'sales_no', 'voucher_no', 'reference_no', 'customer_name']) ??
        'Sales Invoice';
      subtitle = pickString(item, ['customer_name', 'customer', 'party_name', 'payment_mode', 'cashier']);
      date = pickString(item, ['sales_date', 'sale_date', 'invoice_date', 'date', 'created_at']);
      status = pickString(item, ['status', 'payment_status', 'payment_mode']);
      rawAmount = pickNumber(item, ['total_amount', 'net_amount', 'grand_total', 'amount', 'total']);
      const itemsCount = pickNumber(item, ['items_count', 'line_items_count', 'total_qty', 'qty']);
      if (itemsCount !== undefined) quantity = `${formatNumber(itemsCount)} items`;
    } else if (kind === 'outstanding') {
      title =
        pickString(item, ['customer_name', 'party_name', 'name', 'client_name', 'company_name']) ??
        'Customer Account';
      subtitle = pickString(item, ['mobile', 'phone', 'email', 'customer_code', 'city']);
      date = pickString(item, ['due_date', 'last_invoice_date', 'last_payment_date', 'date']);
      status = pickString(item, ['status', 'aging_status', 'overdue_status']) ?? 'Outstanding';
      rawAmount = pickNumber(item, [
        'outstanding_amount',
        'balance_due',
        'due_amount',
        'pending_amount',
        'balance',
        'total_due',
        'amount',
      ]);
      const days = pickNumber(item, ['overdue_days', 'aging_days', 'days_overdue']);
      if (days !== undefined) badgeText = `${days}d overdue`;
    } else if (kind === 'purchaseOrders') {
      title =
        pickString(item, ['po_number', 'purchase_order_no', 'order_no', 'code', 'reference_no', 'supplier_name']) ??
        'Purchase Order';
      subtitle = pickString(item, ['supplier_name', 'vendor_name', 'supplier', 'vendor', 'party_name']);
      date = pickString(item, ['po_date', 'order_date', 'expected_date', 'date', 'created_at']);
      status = pickString(item, ['status', 'po_status', 'approval_status']);
      rawAmount = pickNumber(item, ['total_amount', 'grand_total', 'net_amount', 'amount', 'total']);
      const itemsCount = pickNumber(item, ['items_count', 'total_items', 'qty']);
      if (itemsCount !== undefined) quantity = `${formatNumber(itemsCount)} items`;
    } else {
      title =
        pickString(item, ['po_number', 'purchase_order_no', 'reference_no', 'code', 'supplier_name']) ??
        'PO Approval';
      subtitle = pickString(item, [
        'supplier_name',
        'vendor_name',
        'requested_by',
        'approved_by',
        'supplier',
      ]);
      date = pickString(item, ['po_date', 'requested_date', 'approved_at', 'date', 'created_at']);
      status = pickString(item, ['status', 'approval_status']);
      rawAmount = pickNumber(item, ['total_amount', 'grand_total', 'amount', 'total']);
      badgeText = pickString(item, ['priority', 'remarks']);
    }

    if (rawAmount !== undefined) {
      amount = formatCurrency(rawAmount);
    }

    const skipKeys = new Set([
      'id',
      'order_id',
      'sales_id',
      'purchase_order_id',
      'entity_id',
      'items',
      'line_items',
      'order_items',
    ]);

    return {
      id,
      title,
      subtitle,
      date: date ? formatDisplayDate(date) : undefined,
      status,
      amount,
      rawAmount,
      quantity,
      badgeText,
      meta: buildMeta(item, skipKeys, 3),
      raw: item,
    };
  });
}

export function normalizeDetail(
  raw: unknown,
  kind: 'order' | 'sale' | 'purchaseOrder',
  fallbackId: string
): NormalizedDetail {
  const unwrapped = unwrapDataPayload(raw);
  let record: GenericRecord = {};

  if (Array.isArray(unwrapped)) {
    const first = unwrapped.find(isRecord);
    if (first) record = first;
  } else if (isRecord(unwrapped)) {
    const nestedKey =
      kind === 'order' ? 'order' : kind === 'sale' ? 'sale' : 'purchase_order';
    if (isRecord(unwrapped[nestedKey])) {
      record = unwrapped[nestedKey] as GenericRecord;
    } else if (Array.isArray(unwrapped.orders) && isRecord(unwrapped.orders[0])) {
      record = unwrapped.orders[0] as GenericRecord;
    } else if (Array.isArray(unwrapped.sales) && isRecord(unwrapped.sales[0])) {
      record = unwrapped.sales[0] as GenericRecord;
    } else if (
      Array.isArray(unwrapped.purchase_orders) &&
      isRecord(unwrapped.purchase_orders[0])
    ) {
      record = unwrapped.purchase_orders[0] as GenericRecord;
    } else {
      record = unwrapped;
    }
  }

  const lineItemsSource = extractArray(record, [
    'line_items',
    'order_items',
    'sale_items',
    'sales_items',
    'po_items',
    'purchase_order_items',
    'items',
    'products',
    'details',
  ]);

  const rootItemsSource =
    lineItemsSource.length === 0 && isRecord(unwrapped)
      ? extractArray(unwrapped, ['line_items', 'items', 'order_items', 'po_items', 'details'])
      : lineItemsSource;

  const lineItems: NormalizedLineItem[] = rootItemsSource.map((line, index) => {
    const lineId = String(pickFirst(line, ['id', 'item_id', 'product_id', 'line_id']) ?? index + 1);
    const name =
      pickString(line, ['product_name', 'item_name', 'name', 'title', 'description']) ??
      'Line Item';
    const sku = pickString(line, ['sku', 'product_code', 'barcode', 'hsn_code']);
    const qtyVal = pickNumber(line, ['quantity', 'qty', 'ordered_qty', 'received_qty']) ?? 1;
    const unitVal = pickNumber(line, ['unit_price', 'price', 'rate', 'selling_price', 'cost_price']);
    const taxVal = pickNumber(line, ['tax_amount', 'tax', 'gst_amount']);
    const totalVal =
      pickNumber(line, ['line_total', 'total_amount', 'total', 'amount', 'net_amount']) ??
      (unitVal !== undefined ? unitVal * qtyVal : 0);

    return {
      id: lineId,
      name,
      sku,
      quantity: formatNumber(qtyVal),
      unitPrice: unitVal !== undefined ? formatCurrency(unitVal) : undefined,
      tax: taxVal !== undefined ? formatCurrency(taxVal) : undefined,
      total: formatCurrency(totalVal),
      raw: line,
    };
  });

  const id = String(
    pickFirst(record, ['id', 'order_id', 'sales_id', 'purchase_order_id']) ?? fallbackId
  );
  const title =
    pickString(record, [
      'order_number',
      'invoice_no',
      'po_number',
      'bill_no',
      'reference_no',
      'code',
    ]) ?? (kind === 'order' ? 'Order Details' : kind === 'sale' ? 'Sales Invoice' : 'Purchase Order');
  const subtitle = pickString(record, [
    'customer_name',
    'supplier_name',
    'vendor_name',
    'party_name',
    'customer',
    'supplier',
  ]);
  const status = pickString(record, ['status', 'order_status', 'payment_status', 'po_status']);
  const dateStr = pickString(record, [
    'order_date',
    'sales_date',
    'po_date',
    'invoice_date',
    'date',
    'created_at',
  ]);
  const totalNum = pickNumber(record, [
    'grand_total',
    'total_amount',
    'net_amount',
    'amount',
    'total',
  ]);

  const fields: { label: string; value: string }[] = [];
  for (const [key, val] of Object.entries(record)) {
    if (
      val === null ||
      val === undefined ||
      val === '' ||
      isIdLikeKey(key) ||
      Array.isArray(val) ||
      typeof val === 'object'
    ) {
      continue;
    }
    fields.push({
      label: humanizeKey(key),
      value: looksLikeCurrencyKey(key)
        ? formatCurrency(val)
        : /date|_at$/i.test(key)
          ? formatDisplayDate(String(val))
          : String(val),
    });
  }

  return {
    id,
    title,
    subtitle,
    status,
    date: dateStr ? formatDisplayDate(dateStr) : undefined,
    totalAmount: totalNum !== undefined ? formatCurrency(totalNum) : undefined,
    fields,
    lineItems,
    raw: record,
  };
}
