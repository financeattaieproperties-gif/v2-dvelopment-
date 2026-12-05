import QRCode from 'qrcode';
import { PRODUCTION_APP_URL } from '../services/api';

export interface QRCodeOptions {
  width?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
}

/**
 * Builds the canonical public verification URL for a given contract number or serial.
 * This URL can be scanned by any smartphone camera or QR reader to authenticate the deed.
 */
export function getContractVerificationUrl(contractId: string): string {
  return `${PRODUCTION_APP_URL}/?verify=${encodeURIComponent(contractId.trim())}`;
}

/**
 * Generates a high-quality, crisp QR code as a PNG Data URL encoding the contract verification URL.
 * Allows users to scan the QR code using any smartphone camera for instant digital authentication.
 *
 * @param contractId The unique contract number (e.g. CNT-2026-001)
 * @param options Styling and error correction configuration
 * @returns Promise resolving to the base64 data URL
 */
export async function generateContractQRCode(
  contractId: string,
  options?: QRCodeOptions
): Promise<string> {
  const targetUrl = getContractVerificationUrl(contractId);

  try {
    const dataUrl = await QRCode.toDataURL(targetUrl, {
      width: options?.width || 320,
      margin: options?.margin ?? 1,
      color: {
        dark: options?.darkColor || '#064e3b', // Deep emerald dark slate for high scan contrast & branding
        light: options?.lightColor || '#ffffff',
      },
      errorCorrectionLevel: options?.errorCorrectionLevel || 'M',
    });
    return dataUrl;
  } catch (error) {
    console.error('Error generating contract QR code:', error);
    throw error;
  }
}

/**
 * Generates an SVG string of the QR code for crisp vector rendering and high-res print outputs.
 *
 * @param contractId The unique contract number
 * @param options Styling and error correction configuration
 * @returns Promise resolving to the raw SVG string
 */
export async function generateContractQRSVG(
  contractId: string,
  options?: QRCodeOptions
): Promise<string> {
  const targetUrl = getContractVerificationUrl(contractId);

  try {
    const svgString = await QRCode.toString(targetUrl, {
      type: 'svg',
      width: options?.width || 320,
      margin: options?.margin ?? 1,
      color: {
        dark: options?.darkColor || '#064e3b',
        light: options?.lightColor || '#ffffff',
      },
      errorCorrectionLevel: options?.errorCorrectionLevel || 'M',
    });
    return svgString;
  } catch (error) {
    console.error('Error generating contract QR SVG:', error);
    throw error;
  }
}

/**
 * Triggers a download of the QR code image for printing or archival purposes.
 */
export function downloadContractQRCode(
  contractId: string,
  dataUrl: string,
  filename?: string
): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename || `QR-Verification-${contractId}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
