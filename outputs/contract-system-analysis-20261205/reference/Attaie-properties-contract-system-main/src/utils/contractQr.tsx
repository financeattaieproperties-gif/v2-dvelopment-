import React from 'react';
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react';
import QRCode from 'qrcode';
import { Contract } from '../types';

export interface ContractQRCodeOptions {
  size?: number;
  marginSize?: number;
  fgColor?: string;
  bgColor?: string;
  level?: 'L' | 'M' | 'Q' | 'H';
  title?: string;
  className?: string;
  includeMargin?: boolean;
  imageSettings?: {
    src: string;
    height: number;
    width: number;
    excavate: boolean;
    x?: number;
    y?: number;
  };
}

export interface QRCodeLegacyOptions {
  width?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
}

/**
 * Builds the canonical public verification URL for a given contract or contract identifier.
 * This URL can be scanned by any smartphone camera or QR reader to authenticate the deed in real time.
 */
export function getContractVerificationUrl(contractOrId: Contract | string): string {
  let cleanId = '';
  if (typeof contractOrId === 'string') {
    cleanId = contractOrId.trim();
  } else if (contractOrId) {
    cleanId = (contractOrId.contractNumber || contractOrId.serialNumber || contractOrId.id || '').trim();
  }

  if (typeof window !== 'undefined' && window.location) {
    const origin = window.location.origin;
    const pathname = window.location.pathname || '/';
    return `${origin}${pathname}?verify=${encodeURIComponent(cleanId)}`;
  }
  return `https://contract.attaieproperties.com/?verify=${encodeURIComponent(cleanId)}`;
}

/**
 * Helper function that generates a QR Code React Element for a contract's URL using 'qrcode.react'.
 * Produces a crisp vector SVG QR code with zero pixelation at any print scale (ideal for A4 legal deeds).
 *
 * @param contractOrId Contract entity or contract number/ID string
 * @param options Visual and error-correction configuration options
 * @returns React.ReactElement containing the rendered SVG QR Code
 */
export function generateContractQRCode(
  contractOrId: Contract | string,
  options?: ContractQRCodeOptions
): React.ReactElement {
  const targetUrl = getContractVerificationUrl(contractOrId);
  const size = options?.size ?? 128;
  const fgColor = options?.fgColor ?? '#064e3b'; // Deep emerald brand tone
  const bgColor = options?.bgColor ?? '#ffffff';
  const level = options?.level ?? 'M';
  const marginSize = options?.marginSize ?? (options?.includeMargin ? 1 : 0);
  const title = options?.title || 'اسکن جهت اصالت‌سنجی دیجیتال بیانه خط';

  return (
    <QRCodeSVG
      value={targetUrl}
      size={size}
      fgColor={fgColor}
      bgColor={bgColor}
      level={level}
      marginSize={marginSize}
      title={title}
      className={options?.className}
      imageSettings={options?.imageSettings}
    />
  );
}

/**
 * React Component for displaying a contract's verification QR Code using 'qrcode.react'.
 * Supports responsive sizing, dark/light styling, and vector printing.
 */
export interface ContractQRCodeProps extends ContractQRCodeOptions {
  contract: Contract | string;
}

export const ContractQRCode: React.FC<ContractQRCodeProps> = ({
  contract,
  ...options
}) => {
  return generateContractQRCode(contract, options);
};

/**
 * Generates a high-quality, crisp QR code as a PNG Data URL encoding the contract verification URL.
 * Allows users to download or embed the QR code as a raster image.
 */
export async function generateContractQRCodeDataUrl(
  contractOrId: Contract | string,
  options?: QRCodeLegacyOptions
): Promise<string> {
  const targetUrl = getContractVerificationUrl(contractOrId);

  try {
    const dataUrl = await QRCode.toDataURL(targetUrl, {
      width: options?.width || 320,
      margin: options?.margin ?? 1,
      color: {
        dark: options?.darkColor || '#064e3b',
        light: options?.lightColor || '#ffffff',
      },
      errorCorrectionLevel: options?.errorCorrectionLevel || 'M',
    });
    return dataUrl;
  } catch (error) {
    console.error('Error generating contract QR code data URL:', error);
    throw error;
  }
}

/**
 * Generates an SVG string of the QR code for crisp vector rendering and high-res print outputs.
 */
export async function generateContractQRSVG(
  contractOrId: Contract | string,
  options?: QRCodeLegacyOptions
): Promise<string> {
  const targetUrl = getContractVerificationUrl(contractOrId);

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

export { QRCodeSVG, QRCodeCanvas };
