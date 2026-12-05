import { Contract, ContractStatus } from '../types';
import { getContractVerificationUrl } from '../utils/contractQr';

export interface GoogleSpreadsheetInfo {
  id: string;
  name: string;
  webViewLink: string;
  modifiedTime?: string;
}

export interface SyncResult {
  success: boolean;
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  contractsCount: number;
  installmentsCount: number;
  message: string;
}

const CONTRACT_HEADERS_FA = [
  'نمبر بیانه خط',
  'نمبر سریال',
  'تاریخ ثبت (عیسوی)',
  'تاریخ جلالی',
  'نام پروژه',
  'نمبر آپارتمان',
  'طبقه / منزل',
  'تعداد اتاق',
  'مساحت (متر مربع)',
  'قیمت کل ($ USD)',
  'مجموع پرداختی ($ USD)',
  'باقیمانده ($ USD)',
  'وضعیت بیانه خط',
  'نام و تخلص خریدار',
  'نام پدر خریدار',
  'نمبر تذکره خریدار',
  'شماره تماس خریدار',
  'مالکان / فروشندگان',
  'مسئول ساختمانی',
  'لینک تاییدیه اصالت و QR',
];

const INSTALLMENT_HEADERS_FA = [
  'نمبر بیانه خط',
  'قسط شماره',
  'تاریخ سررسید (عیسوی)',
  'مبلغ قسط ($ USD)',
  'مبلغ پرداخت شده ($ USD)',
  'وضعیت پرداخت',
  'نام خریدار',
  'پروژه و آپارتمان',
];

const getStatusLabel = (status: ContractStatus, isLocked?: boolean): string => {
  if (isLocked) return 'قفل و تایید نهایی (Locked)';
  switch (status) {
    case 'completed':
      return 'تکمیل شده (Completed)';
    case 'active':
      return 'فعال (Active)';
    case 'signed':
      return 'امضا شده (Signed)';
    case 'approved':
      return 'تایید شده (Approved)';
    case 'under_review':
      return 'تحت بررسی (Under Review)';
    case 'submitted':
      return 'در انتظار بررسی (Submitted)';
    case 'rejected':
      return 'رد شده (Rejected)';
    case 'cancelled':
      return 'لغو شده (Cancelled)';
    case 'archived':
      return 'آرشیو شده (Archived)';
    case 'draft':
    default:
      return 'پیش‌نویس (Draft)';
  }
};

const buildContractRow = (c: Contract): (string | number)[] => {
  const primaryBuyer = c.buyers?.[0] || c.buyer;
  const allBuyersNames =
    c.buyers && c.buyers.length > 0
      ? c.buyers.map((b) => b.fullName).join('، ')
      : primaryBuyer?.fullName || '';

  const totalPaid = c.payments ? c.payments.reduce((acc, p) => acc + (p.amount || 0), 0) : 0;
  const remaining = (c.totalPrice || 0) - totalPaid;
  const area = c.property?.areaSqm || c.areaSqm || 0;

  const sellersList = c.sellers && c.sellers.length > 0
    ? c.sellers.map((s) => s.fullName).join('، ')
    : c.project?.sellers?.map((s) => s.fullName).join('، ') || '';

  const constructionResponsible =
    c.constructionResponsible?.fullName ||
    c.project?.constructionResponsible?.fullName ||
    '';

  return [
    c.contractNumber,
    c.serialNumber || c.property?.serialNumber || '',
    c.contractDate,
    c.jalaliDate || '',
    c.project?.name || '',
    c.property?.apartmentNumber || '',
    c.property?.floor || '',
    c.property?.rooms || '',
    area,
    c.totalPrice || 0,
    totalPaid,
    remaining,
    getStatusLabel(c.status, !!c.lockedAt),
    allBuyersNames,
    primaryBuyer?.fatherName || '',
    primaryBuyer?.nationalId || '',
    primaryBuyer?.phone || '',
    sellersList,
    constructionResponsible,
    getContractVerificationUrl(c.contractNumber),
  ];
};

/**
 * Lists existing Google Sheets spreadsheets in the user's Google Drive.
 */
export async function listUserSpreadsheets(accessToken: string): Promise<GoogleSpreadsheetInfo[]> {
  try {
    const query = encodeURIComponent("mimeType='application/vnd.google-apps.spreadsheet' and trashed=false");
    const fields = encodeURIComponent('files(id,name,webViewLink,modifiedTime)');
    const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime desc&pageSize=15`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `Drive API error: ${res.status}`);
    }

    const data = await res.json();
    return data.files || [];
  } catch (error: any) {
    console.error('Failed to list user spreadsheets:', error);
    throw error;
  }
}

/**
 * Automatically creates a comprehensive, styled Google Spreadsheet with structured tables,
 * pre-configured column headers, and exports all current contracts and installment schedules.
 */
export async function autoCreateContractsSpreadsheet(
  accessToken: string,
  contracts: Contract[],
  customTitle?: string
): Promise<SyncResult> {
  const title =
    customTitle ||
    `بیانه خط‌ها و قراردادهای املاک عطایی - Attaie Properties (${new Date().toISOString().split('T')[0]})`;

  // 1. Create Spreadsheet with two sheets
  const createPayload = {
    properties: {
      title,
      locale: 'fa_AF',
      autoRecalc: 'ON_CHANGE',
    },
    sheets: [
      {
        properties: {
          sheetId: 0,
          title: 'بیانه خط‌ها (Contracts)',
          gridProperties: {
            rowCount: Math.max(contracts.length + 50, 100),
            columnCount: CONTRACT_HEADERS_FA.length + 2,
            frozenRowCount: 1,
          },
          rightToLeft: true,
        },
      },
      {
        properties: {
          sheetId: 1,
          title: 'جدول اقساط (Installments)',
          gridProperties: {
            rowCount: 200,
            columnCount: INSTALLMENT_HEADERS_FA.length + 2,
            frozenRowCount: 1,
          },
          rightToLeft: true,
        },
      },
    ],
  };

  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(createPayload),
  });

  if (!createRes.ok) {
    const err = await createRes.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Sheets API create error: ${createRes.status}`);
  }

  const createdSheet = await createRes.json();
  const spreadsheetId = createdSheet.spreadsheetId;
  const spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  // 2. Format Header Rows (Styling: Emerald background, white bold text, center alignment)
  const formattingRequests = [
    // Header format for Sheet 0 (Contracts)
    {
      repeatCell: {
        range: {
          sheetId: 0,
          startRowIndex: 0,
          endRowIndex: 1,
          startColumnIndex: 0,
          endColumnIndex: CONTRACT_HEADERS_FA.length,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 0.02, green: 0.44, blue: 0.32 }, // Emerald #047857
            textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 }, fontSize: 10 },
            horizontalAlignment: 'CENTER',
            verticalAlignment: 'MIDDLE',
            wrapStrategy: 'WRAP',
          },
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment,wrapStrategy)',
      },
    },
    // Header format for Sheet 1 (Installments)
    {
      repeatCell: {
        range: {
          sheetId: 1,
          startRowIndex: 0,
          endRowIndex: 1,
          startColumnIndex: 0,
          endColumnIndex: INSTALLMENT_HEADERS_FA.length,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 0.08, green: 0.35, blue: 0.55 }, // Ocean Blue
            textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 }, fontSize: 10 },
            horizontalAlignment: 'CENTER',
            verticalAlignment: 'MIDDLE',
            wrapStrategy: 'WRAP',
          },
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment,wrapStrategy)',
      },
    },
  ];

  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ requests: formattingRequests }),
  });

  // 3. Populate Data Rows
  const contractsRows: (string | number)[][] = [CONTRACT_HEADERS_FA];
  const installmentsRows: (string | number)[][] = [INSTALLMENT_HEADERS_FA];

  let totalInstallmentsCount = 0;

  contracts.forEach((c) => {
    contractsRows.push(buildContractRow(c));

    const primaryBuyer = c.buyers?.[0] || c.buyer;

    // Installments
    if (c.installments && c.installments.length > 0) {
      c.installments.forEach((inst, idx) => {
        totalInstallmentsCount++;
        const isPaid = inst.status === 'paid' || (inst.paidAmount && inst.paidAmount >= inst.scheduledAmount);
        installmentsRows.push([
          c.contractNumber,
          `قسط ${inst.installmentNumber || idx + 1}`,
          inst.dueDate || '',
          inst.scheduledAmount || 0,
          inst.paidAmount || 0,
          isPaid ? 'پرداخت شده (Paid)' : inst.status === 'partially_paid' ? 'پرداخت قسمتی (Partial)' : 'در انتظار پرداخت (Pending)',
          primaryBuyer?.fullName || '',
          `${c.project?.name || ''} - اپارتمان ${c.property?.apartmentNumber || ''}`,
        ]);
      });
    }
  });

  // Populate Sheet 0 (Contracts)
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/'${encodeURIComponent('بیانه خط‌ها (Contracts)')}'!A1?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: `'بیانه خط‌ها (Contracts)'!A1`,
        values: contractsRows,
      }),
    }
  );

  // Populate Sheet 1 (Installments)
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/'${encodeURIComponent('جدول اقساط (Installments)')}'!A1?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: `'جدول اقساط (Installments)'!A1`,
        values: installmentsRows,
      }),
    }
  );

  return {
    success: true,
    spreadsheetId,
    spreadsheetUrl,
    title,
    contractsCount: contracts.length,
    installmentsCount: totalInstallmentsCount,
    message: `جدول گوگل شیتس با موفقیت ایجاد گردید و ${contracts.length} بیانه خط و ${totalInstallmentsCount} قسط در آن ثبت شد.`,
  };
}

/**
 * Syncs contracts data into an existing Google Spreadsheet.
 */
export async function syncContractsToExistingSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  contracts: Contract[]
): Promise<SyncResult> {
  // First fetch spreadsheet metadata to detect sheet names
  const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!metaRes.ok) {
    const err = await metaRes.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Failed to fetch spreadsheet: ${metaRes.status}`);
  }

  const meta = await metaRes.json();
  const sheets: Array<{ properties: { title: string; sheetId: number } }> = meta.sheets || [];

  const firstSheetName = sheets[0]?.properties?.title || 'Contracts';
  const secondSheetName = sheets[1]?.properties?.title || null;

  // Prepare contract rows
  const contractsRows: (string | number)[][] = [CONTRACT_HEADERS_FA];
  const installmentsRows: (string | number)[][] = [INSTALLMENT_HEADERS_FA];
  let totalInstallmentsCount = 0;

  contracts.forEach((c) => {
    contractsRows.push(buildContractRow(c));
    const primaryBuyer = c.buyers?.[0] || c.buyer;

    if (c.installments && c.installments.length > 0) {
      c.installments.forEach((inst, idx) => {
        totalInstallmentsCount++;
        const isPaid = inst.status === 'paid' || (inst.paidAmount && inst.paidAmount >= inst.scheduledAmount);
        installmentsRows.push([
          c.contractNumber,
          `قسط ${inst.installmentNumber || idx + 1}`,
          inst.dueDate || '',
          inst.scheduledAmount || 0,
          inst.paidAmount || 0,
          isPaid ? 'پرداخت شده (Paid)' : inst.status === 'partially_paid' ? 'پرداخت قسمتی (Partial)' : 'در انتظار پرداخت (Pending)',
          primaryBuyer?.fullName || '',
          `${c.project?.name || ''} - اپارتمان ${c.property?.apartmentNumber || ''}`,
        ]);
      });
    }
  });

  // Clear and update first sheet
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/'${encodeURIComponent(firstSheetName)}'!A1:Z${contractsRows.length + 10}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: `'${firstSheetName}'!A1`,
        values: contractsRows,
      }),
    }
  );

  // If a second sheet exists, update installments
  if (secondSheetName) {
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/'${encodeURIComponent(secondSheetName)}'!A1:Z${installmentsRows.length + 10}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          range: `'${secondSheetName}'!A1`,
          values: installmentsRows,
        }),
      }
    );
  }

  return {
    success: true,
    spreadsheetId,
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    title: meta.properties?.title || 'Google Sheet',
    contractsCount: contracts.length,
    installmentsCount: totalInstallmentsCount,
    message: `داده‌های ${contracts.length} بیانه خط با موفقیت با گوگل شیتس همگام‌سازی شد.`,
  };
}
