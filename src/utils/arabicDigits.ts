const AR_DIGITS_MAP: Record<string, string> = {
  '0': '٠',
  '1': '١',
  '2': '٢',
  '3': '٣',
  '4': '٤',
  '5': '٥',
  '6': '٦',
  '7': '٧',
  '8': '٨',
  '9': '٩',
};

export function toArDigits(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  return String(val).replace(/[0-9]/g, (d) => AR_DIGITS_MAP[d] || d);
}

export function localizeDigits(val: unknown, isAr: boolean): string {
  if (val === null || val === undefined || val === '') return '';
  const str = String(val);
  return isAr ? toArDigits(str) : str;
}

export function formatLocalizedNum(
  num: number | string | null | undefined,
  isAr: boolean,
  options?: Intl.NumberFormatOptions
): string {
  if (num === null || num === undefined || num === '') return '';
  const parsed = Number(num);
  if (isNaN(parsed)) return localizeDigits(num, isAr);
  const formatted = new Intl.NumberFormat(isAr ? 'ar-EG' : 'fr-FR', options).format(parsed);
  return isAr ? toArDigits(formatted) : formatted;
}

export function formatLocalizedDate(
  dateVal: string | Date | null | undefined,
  isAr: boolean,
  options?: Intl.DateTimeFormatOptions
): string {
  if (!dateVal) return '';
  const date = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (isNaN(date.getTime())) return localizeDigits(dateVal, isAr);
  const formatted = date.toLocaleDateString(isAr ? 'ar-EG' : 'fr-FR', options);
  return isAr ? toArDigits(formatted) : formatted;
}

