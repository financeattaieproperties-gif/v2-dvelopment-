import type { ProjectUnitInput } from '../api';

export type StagedProjectUnit = ProjectUnitInput & { _tempId: string };
export const MAX_PROJECT_BATCH = 500;

const english = {
  title: 'Add project properties', add: 'Add property row', duplicate: 'Duplicate row', remove: 'Remove row',
  details: 'Media and details', empty: 'Add rows for this project. All rows are saved with the project in one operation.',
  hint: 'Review every row, then use the project save button. Media and details opens the apartment editor below.',
  unit: 'Unit number', titleField: 'Title', floor: 'Floor', beds: 'Bedrooms', baths: 'Bathrooms', area: 'Area (m²)',
  price: 'Price', currency: 'Currency', status: 'Status', actions: 'Actions', row: 'row',
  available: 'Available', reserved: 'Reserved', sold: 'Sold', rented: 'Rented',
  saving: 'Saving project and properties…', success: 'Project and properties saved successfully.',
  limit: 'A batch can contain up to 500 properties. Save this batch before adding more.',
  duplicateError: 'Duplicate unit number', invalid: 'Check the unit number, currency and numeric values in row',
  pending: 'properties waiting to save', loadingError: 'Load existing apartments before adding a batch.',
  editingDetails: 'Editing a pending property. These changes are included when you save the project.',
  closeDetails: 'Close details', keepDetails: 'Keep property details',
  uploading: 'Wait for image uploads to finish before saving or switching properties.',
};
const dari: typeof english = {
  title: 'افزودن املاک پروژه', add: 'افزودن ردیف ملک', duplicate: 'کاپی ردیف', remove: 'حذف ردیف',
  details: 'تصاویر و جزئیات', empty: 'ردیف‌های این پروژه را اضافه کنید. همه ردیف‌ها همراه با پروژه یکجا ذخیره می‌شوند.',
  hint: 'تمام ردیف‌ها را بررسی کرده، دکمه ذخیره پروژه را بزنید. تصاویر و جزئیات، فورم واحد را در پایین باز می‌کند.',
  unit: 'شماره واحد', titleField: 'عنوان', floor: 'منزل', beds: 'اتاق خواب', baths: 'حمام', area: 'مساحت (متر مربع)',
  price: 'قیمت', currency: 'واحد پول', status: 'حالت', actions: 'عملیات', row: 'ردیف',
  available: 'موجود', reserved: 'رزرف شده', sold: 'فروخته شده', rented: 'کرایه داده شده',
  saving: 'پروژه و املاک در حال ذخیره شدن است…', success: 'پروژه و املاک موفقانه ذخیره شدند.',
  limit: 'در هر مرحله تا ۵۰۰ ملک اضافه کرده می‌توانید. پیش از افزودن بیشتر، این ردیف‌ها را ذخیره کنید.',
  duplicateError: 'شماره واحد تکراری', invalid: 'شماره واحد، واحد پول و اعداد را در این ردیف بررسی کنید',
  pending: 'ملک در انتظار ذخیره', loadingError: 'پیش از افزودن ردیف‌ها، واحدهای موجود را بارگیری کنید.',
  editingDetails: 'جزئیات ملک در انتظار ذخیره را ویرایش می‌کنید. این تغییرات همراه با پروژه ذخیره می‌شوند.',
  closeDetails: 'بستن جزئیات', keepDetails: 'نگهداشتن جزئیات ملک',
  uploading: 'پیش از ذخیره یا تغییر ملک، منتظر تکمیل بارگذاری تصاویر بمانید.',
};
export function projectBatchLabels() {
  return localStorage.getItem('lang') === 'fa' ? dari : english;
}
export function batchRowLabel(label: string, row: number): string {
  const labels = projectBatchLabels();
  return `${label}${labels === dari ? '،' : ','} ${labels.row} ${row}`;
}
export function validateProjectBatch(rows: ProjectUnitInput[], existingNumbers: string[] = []): string | null {
  const labels = projectBatchLabels();
  if (rows.length > MAX_PROJECT_BATCH) return labels.limit;
  const seen = new Set(existingNumbers.map(value => value.trim().toLocaleLowerCase()));
  for (const [index, row] of rows.entries()) {
    const number = row.unit_number.trim();
    const numeric = (value: number | null, min: number, max: number, whole = false) =>
      value === null || (Number.isFinite(value) && value >= min && value <= max && (!whole || Number.isInteger(value)));
    if (!number || [...number].length > 80 || (row.title && [...row.title].length > 255) ||
      !/^[A-Z]{3}$/.test(row.currency) || !['available', 'reserved', 'sold', 'rented'].includes(row.status) ||
      !numeric(row.floor, -128, 127, true) || !numeric(row.beds, 0, 127, true) || !numeric(row.baths, 0, 127, true) ||
      !numeric(row.area, 0, 999999.99) || !numeric(row.price, 0, 9999999999.99)) return `${labels.invalid} ${index + 1}.`;
    const key = number.toLocaleLowerCase();
    if (seen.has(key)) return `${labels.duplicateError}: ${number}.`;
    seen.add(key);
  }
  return null;
}
