/**
 * Safely extract a string query parameter from Express request
 */
export function getQueryString(value: string | string[] | undefined): string | undefined {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value) && value.length > 0) {
    return value[0];
  }
  return undefined;
}

/**
 * Safely extract a number from query parameter
 */
export function getQueryNumber(value: string | string[] | undefined): number | undefined {
  const str = getQueryString(value);
  if (str === undefined) return undefined;
  const num = parseInt(str, 10);
  return isNaN(num) ? undefined : num;
}

/**
 * Safely extract a boolean from query parameter
 */
export function getQueryBoolean(value: string | string[] | undefined): boolean | undefined {
  const str = getQueryString(value);
  if (str === undefined) return undefined;
  return str === 'true' || str === '1';
}
