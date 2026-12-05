/**
 * Converts numbers into Dari / Persian words.
 * Standard for Afghan legal contracts and financial records.
 */

const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const TEENS = [
  'ده',
  'یازده',
  'دوازده',
  'سیزده',
  'چهارده',
  'پانزده',
  'شانزده',
  'هفده',
  'هجده',
  'نوزده',
];
const TENS = [
  '',
  '',
  'بیست',
  'سی',
  'چهل',
  'پنجاه',
  'شصت',
  'هفتاد',
  'هشتاد',
  'نود',
];
const HUNDREDS = [
  '',
  'یکصد',
  'دویست',
  'سیصد',
  'چهارصد',
  'پانصد',
  'ششصد',
  'هفتصد',
  'هشتصد',
  'نهصد',
];
const SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون'];

function convertThreeDigits(num: number): string {
  const parts: string[] = [];
  const h = Math.floor(num / 100);
  const remainder = num % 100;

  if (h > 0) {
    parts.push(HUNDREDS[h]);
  }

  if (remainder >= 10 && remainder < 20) {
    parts.push(TEENS[remainder - 10]);
  } else {
    const t = Math.floor(remainder / 10);
    const o = remainder % 10;
    if (t > 0) parts.push(TENS[t]);
    if (o > 0) parts.push(ONES[o]);
  }

  return parts.join(' و ');
}

export function numberToPersianWords(num: number): string {
  if (num === 0) return 'صفر';
  if (num < 0) return 'منفی ' + numberToPersianWords(Math.abs(num));

  // Round to 2 decimal places if needed
  const integerPart = Math.floor(num);
  const decimalPart = Math.round((num - integerPart) * 100);

  let current = integerPart;
  const groups: number[] = [];

  while (current > 0) {
    groups.push(current % 1000);
    current = Math.floor(current / 1000);
  }

  const wordParts: string[] = [];

  for (let i = groups.length - 1; i >= 0; i--) {
    const groupVal = groups[i];
    if (groupVal > 0) {
      const groupWords = convertThreeDigits(groupVal);
      const scaleWords = SCALES[i];
      if (scaleWords) {
        wordParts.push(`${groupWords} ${scaleWords}`);
      } else {
        wordParts.push(groupWords);
      }
    }
  }

  let result = wordParts.join(' و ');

  if (decimalPart > 0) {
    result += ` و ${numberToPersianWords(decimalPart)} صدم`;
  }

  return result;
}

export function formatCurrencyWithWords(
  amount: number,
  currency: 'USD' | 'AFN' | 'EUR' = 'USD'
): string {
  const words = numberToPersianWords(amount);
  const currencyLabels: Record<string, string> = {
    USD: 'دالر آمریکایی',
    AFN: 'افغانی',
    EUR: 'یورو',
  };
  return `${words} ${currencyLabels[currency] || currency}`;
}

export function formatPersianDigits(input: string | number): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/[0-9]/g, (w) => persianDigits[+w]);
}
