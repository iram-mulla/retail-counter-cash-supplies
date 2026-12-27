export type QueryParamResult<T> = { ok: true; value: T } | { ok: false; message: string };

const bad = (message: string): QueryParamResult<never> => ({ ok: false, message });

/**
 * Express's extended query parser turns `?param[$ne]=null` into an object and
 * `?param=a&param=b` into an array. Neither may ever reach a MongoDB filter.
 */
export function getScalarQueryParam(
  value: unknown,
  name: string,
  maxLength = 100
): QueryParamResult<string | undefined> {
  if (value === undefined) return { ok: true, value: undefined };
  if (typeof value !== 'string') {
    return bad(`${name} must be a single string value.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    return bad(`${name} must be at most ${maxLength} characters.`);
  }
  return { ok: true, value: trimmed };
}

export function getEnumQueryParam<T extends string>(
  value: unknown,
  name: string,
  allowed: readonly T[],
  fallback?: T
): QueryParamResult<T | undefined> {
  const scalar = getScalarQueryParam(value, name, 60);
  if (!scalar.ok) return scalar;
  if (!scalar.value) return { ok: true, value: fallback };
  if (!(allowed as readonly string[]).includes(scalar.value)) {
    return bad(`${name} must be one of: ${allowed.join(', ')}.`);
  }
  return { ok: true, value: scalar.value as T };
}

export function getCsvQueryParam<T extends string>(
  value: unknown,
  name: string,
  allowed: readonly T[],
  maxItems = 10
): QueryParamResult<T[] | undefined> {
  const scalar = getScalarQueryParam(value, name, 500);
  if (!scalar.ok) return scalar;
  if (!scalar.value) return { ok: true, value: undefined };
  const items = scalar.value.split(',').map((item) => item.trim()).filter(Boolean);
  if (items.length === 0 || items.length > maxItems) {
    return bad(`${name} must contain between 1 and ${maxItems} values.`);
  }
  for (const item of items) {
    if (!(allowed as readonly string[]).includes(item)) {
      return bad(`${name} contains an unsupported value.`);
    }
  }
  return { ok: true, value: items as T[] };
}

export function getCsvStringsQueryParam(
  value: unknown,
  name: string,
  maxItems = 10,
  maxItemLength = 60
): QueryParamResult<string[] | undefined> {
  const scalar = getScalarQueryParam(value, name, maxItems * (maxItemLength + 1));
  if (!scalar.ok) return scalar;
  if (!scalar.value) return { ok: true, value: undefined };
  const items = scalar.value.split(',').map((item) => item.trim()).filter(Boolean);
  if (items.length === 0 || items.length > maxItems) {
    return bad(`${name} must contain between 1 and ${maxItems} values.`);
  }
  if (items.some((item) => item.length > maxItemLength)) {
    return bad(`${name} values must be at most ${maxItemLength} characters.`);
  }
  return { ok: true, value: items };
}

export function getPositiveIntQueryParam(
  value: unknown,
  name: string,
  fallback: number,
  max: number
): QueryParamResult<number> {
  if (value === undefined) return { ok: true, value: fallback };
  const scalar = getScalarQueryParam(value, name, 20);
  if (!scalar.ok) return scalar;
  if (!scalar.value) return { ok: true, value: fallback };
  if (!/^\d+$/.test(scalar.value)) {
    return bad(`${name} must be a positive integer.`);
  }
  const parsed = Number(scalar.value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > max) {
    return bad(`${name} must be between 1 and ${max}.`);
  }
  return { ok: true, value: parsed };
}

export function getPriceQueryParam(
  value: unknown,
  name: string
): QueryParamResult<number | undefined> {
  if (value === undefined) return { ok: true, value: undefined };
  const scalar = getScalarQueryParam(value, name, 30);
  if (!scalar.ok) return scalar;
  if (!scalar.value) return { ok: true, value: undefined };
  if (!/^\d+(\.\d{1,2})?$/.test(scalar.value)) {
    return bad(`${name} must be a non-negative price in rupees.`);
  }
  const parsed = Number(scalar.value);
  if (!Number.isFinite(parsed) || parsed > 100_000_000) {
    return bad(`${name} is out of range.`);
  }
  return { ok: true, value: parsed };
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function sendQueryValidationError(res: { status: (code: number) => { json: (body: unknown) => void } }, message: string): void {
  res.status(400).json({ success: false, message });
}
