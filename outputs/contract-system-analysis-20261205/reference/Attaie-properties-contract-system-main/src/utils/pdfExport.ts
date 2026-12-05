export const PDF_PAGE_WIDTH_PX = 794;
export const PDF_PAGE_HEIGHT_PX = 1123;
export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

const UNSUPPORTED_COLOR =
  /oklch\(|oklab\(|lab\(|lch\(|color\(|color-mix\(/i;

const COLOR_PROPERTIES = [
  'color',
  'background-color',
  'border-color',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'outline-color',
  'text-decoration-color',
  'column-rule-color',
  'caret-color',
  '-webkit-text-fill-color',
  '-webkit-text-stroke-color',
  'fill',
  'stroke',
  'stop-color',
  'flood-color',
  'lighting-color',
];

const PDF_IMAGE_PLACEHOLDER =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400">
      <rect width="300" height="400" fill="#f1f5f9"/>
      <rect x="20" y="20" width="260" height="360" fill="none" stroke="#94a3b8" stroke-width="3"/>
      <text x="150" y="205" text-anchor="middle" fill="#64748b" font-size="18">Photo</text>
    </svg>`
  );

const replaceOklchColors = (value: string): string =>
  value.replace(/oklch\(([^)]+)\)/gi, (color, channels: string) => {
    const [colorChannels, alphaChannel] = channels.split('/');
    const [lightnessValue, chromaValue, hueValue] = colorChannels.trim().split(/\s+/);
    const lightness = Number.parseFloat(lightnessValue) / (lightnessValue?.endsWith('%') ? 100 : 1);
    const chroma = Number.parseFloat(chromaValue);
    const hue = (Number.parseFloat(hueValue) * Math.PI) / 180;
    const alpha = alphaChannel
      ? Number.parseFloat(alphaChannel) / (alphaChannel.trim().endsWith('%') ? 100 : 1)
      : 1;

    if (![lightness, chroma, hue, alpha].every(Number.isFinite)) {
      return color;
    }

    const a = chroma * Math.cos(hue);
    const b = chroma * Math.sin(hue);
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const linearRgb = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    const rgb = linearRgb.map((channel) => {
      const srgb = channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055;
      return Math.round(Math.max(0, Math.min(1, srgb)) * 255);
    });

    return alpha < 1 ? `rgba(${rgb.join(', ')}, ${alpha})` : `rgb(${rgb.join(', ')})`;
  });

const canvasColorContext = (): CanvasRenderingContext2D | null => {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  return canvas.getContext('2d', { willReadFrequently: true });
};

const cssColorToRgb = (value: string): string => {
  if (!value || value === 'none' || value === 'transparent') {
    return value;
  }

  let next = replaceOklchColors(value);
  if (!UNSUPPORTED_COLOR.test(next)) {
    return next;
  }

  const ctx = canvasColorContext();
  if (ctx) {
    try {
      ctx.fillStyle = '#000000';
      ctx.fillStyle = next;
      if (typeof ctx.fillStyle === 'string' && !UNSUPPORTED_COLOR.test(ctx.fillStyle)) {
        return ctx.fillStyle;
      }
    } catch {
      // Continue to DOM fallback.
    }
  }

  const probe = document.createElement('div');
  probe.style.color = next;
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  if (computed && !UNSUPPORTED_COLOR.test(computed)) {
    return computed;
  }

  return '#0f172a';
};

const sanitizeCssText = (cssText: string): string => {
  if (!UNSUPPORTED_COLOR.test(cssText)) {
    return cssText;
  }
  return cssColorToRgb(replaceOklchColors(cssText));
};

const sanitizeStyleDeclaration = (style: CSSStyleDeclaration) => {
  Array.from({ length: style.length }, (_, index) => style.item(index)).forEach((property) => {
    const value = style.getPropertyValue(property);
    if (!UNSUPPORTED_COLOR.test(value)) {
      return;
    }
    style.setProperty(property, cssColorToRgb(value), style.getPropertyPriority(property));
  });
};

const sanitizeStyleSheets = (doc: Document) => {
  const sanitizeRules = (rules: CSSRuleList) => {
    Array.from(rules).forEach((rule) => {
      const styleRule = rule as CSSStyleRule;
      if (styleRule.style) {
        sanitizeStyleDeclaration(styleRule.style);
      }
      if (typeof styleRule.cssText === 'string' && UNSUPPORTED_COLOR.test(styleRule.cssText)) {
        try {
          (styleRule as CSSStyleRule).selectorText = styleRule.selectorText;
        } catch {
          // Some rule types are read-only.
        }
      }
      const groupingRule = rule as CSSGroupingRule;
      if (groupingRule.cssRules) {
        sanitizeRules(groupingRule.cssRules);
      }
    });
  };

  Array.from(doc.styleSheets).forEach((styleSheet) => {
    try {
      sanitizeRules(styleSheet.cssRules);
    } catch {
      // Cross-origin stylesheets throw on cssRules; ignore them.
    }
  });

  doc.querySelectorAll('style').forEach((styleEl) => {
    if (styleEl.textContent && UNSUPPORTED_COLOR.test(styleEl.textContent)) {
      styleEl.textContent = replaceOklchColors(styleEl.textContent);
    }
  });
};

const convertCustomProperties = (element: HTMLElement, computed: CSSStyleDeclaration) => {
  for (let index = 0; index < computed.length; index += 1) {
    const property = computed.item(index);
    if (!property.startsWith('--')) {
      continue;
    }
    const value = computed.getPropertyValue(property);
    if (!value || !UNSUPPORTED_COLOR.test(value)) {
      continue;
    }
    element.style.setProperty(property, cssColorToRgb(value));
  }
};

const inlineSafeComputedColors = (doc: Document, view: Window) => {
  convertCustomProperties(doc.documentElement, view.getComputedStyle(doc.documentElement));
  if (doc.body) {
    convertCustomProperties(doc.body, view.getComputedStyle(doc.body));
  }

  doc.querySelectorAll('*').forEach((node) => {
    const element = node as HTMLElement;
    if (!element.style) {
      return;
    }
    const computed = view.getComputedStyle(element);
    convertCustomProperties(element, computed);
    COLOR_PROPERTIES.forEach((property) => {
      const value = computed.getPropertyValue(property);
      if (!value || !UNSUPPORTED_COLOR.test(value)) {
        return;
      }
      element.style.setProperty(property, cssColorToRgb(value), 'important');
    });

    ['box-shadow', 'text-shadow', 'background-image', 'background', 'border-image-source'].forEach(
      (property) => {
        const value = computed.getPropertyValue(property);
        if (!value || !UNSUPPORTED_COLOR.test(value)) {
          return;
        }
        const converted = sanitizeCssText(value);
        if (UNSUPPORTED_COLOR.test(converted)) {
          element.style.setProperty(property, 'none', 'important');
        } else {
          element.style.setProperty(property, converted, 'important');
        }
      }
    );

    if (element instanceof SVGElement) {
      ['fill', 'stroke'].forEach((attribute) => {
        const attrValue = element.getAttribute(attribute);
        if (attrValue && UNSUPPORTED_COLOR.test(attrValue)) {
          element.setAttribute(attribute, cssColorToRgb(attrValue));
        }
      });
    }
  });
};

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    image.src = src;
  });

const canvasFromImage = (image: CanvasImageSource, width: number, height: number): string | null => {
  if (!width || !height) {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }
  try {
    ctx.drawImage(image, 0, 0, width, height);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
};

export const inlineImagesForPdf = async (root: HTMLElement): Promise<void> => {
  const images = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    images.map(async (image) => {
      const source = image.currentSrc || image.getAttribute('src') || '';
      if (!source || source.startsWith('data:')) {
        return;
      }
      const fromDom = canvasFromImage(
        image,
        image.naturalWidth || image.width,
        image.naturalHeight || image.height
      );
      if (fromDom) {
        image.src = fromDom;
        return;
      }
      try {
        const fetched = await loadImage(source);
        const dataUrl = canvasFromImage(
          fetched,
          fetched.naturalWidth || fetched.width,
          fetched.naturalHeight || fetched.height
        );
        image.src = dataUrl || PDF_IMAGE_PLACEHOLDER;
      } catch {
        image.src = PDF_IMAGE_PLACEHOLDER;
      }
    })
  );
};

const applyPdfCloneLayout = (clonedDocument: Document) => {
  sanitizeStyleSheets(clonedDocument);
  inlineSafeComputedColors(clonedDocument, clonedDocument.defaultView || window);

  const exportStyles = clonedDocument.createElement('style');
  exportStyles.setAttribute('data-pdf-export', 'true');
  exportStyles.textContent = `
    html, body {
      width: ${PDF_PAGE_WIDTH_PX}px !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      color: #0f172a !important;
      direction: rtl !important;
      font-size: 8.5pt !important;
      line-height: 1.35 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    #printable-contract {
      width: ${PDF_PAGE_WIDTH_PX}px !important;
      max-width: none !important;
      margin: 0 !important;
      padding: 0 !important;
      border: 1.5pt solid #047857 !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      background: #ffffff !important;
    }
    .no-print, .no-print * {
      display: none !important;
    }
    /* Match the print stylesheet: rem utilities would otherwise collapse to
       ~8.5px against the 8.5pt page root and the deed tables look tiny. */
    .text-xs {
      font-size: 11.5px !important;
      line-height: 1.4 !important;
    }
    .text-sm {
      font-size: 11.5px !important;
      line-height: 1.4 !important;
    }
    #printable-contract table td,
    #printable-contract table th {
      font-size: 11.5px !important;
      line-height: 1.45 !important;
      vertical-align: middle !important;
    }
    .party-info-card {
      display: flex !important;
      flex-direction: row-reverse !important;
      align-items: stretch !important;
      gap: 12px !important;
    }
    .party-info-photo {
      flex: 0 0 auto !important;
      margin: 0 !important;
    }
    .party-info-table-wrap {
      display: flex !important;
      flex: 1 1 0% !important;
      min-width: 0 !important;
    }
    #printable-contract .party-info-table {
      width: 100% !important;
      height: 151px !important;
      min-height: 151px !important;
      table-layout: fixed !important;
    }
    #printable-contract .party-info-table td {
      height: 25% !important;
      font-size: 13px !important;
    }
    .party-info-label-column {
      width: 18% !important;
    }
    .party-info-value-column {
      width: 32% !important;
    }
    button, input, select, header, nav {
      display: none !important;
    }
    .print-only {
      display: flex !important;
    }
    .print-page {
      width: ${PDF_PAGE_WIDTH_PX}px !important;
      min-height: ${PDF_PAGE_HEIGHT_PX}px !important;
      box-sizing: border-box !important;
      padding: 15px !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      gap: 8px !important;
      background: #ffffff !important;
      overflow: hidden !important;
    }
    .print-page-break {
      display: none !important;
    }
    .photo-3x4-frame {
      width: 3cm !important;
      height: 4cm !important;
      min-width: 3cm !important;
      min-height: 4cm !important;
      max-width: 3cm !important;
      max-height: 4cm !important;
      box-sizing: border-box !important;
      border: 1pt solid #475569 !important;
    }
  `;
  clonedDocument.head.appendChild(exportStyles);
};

const rasterizePage = async (page: HTMLElement): Promise<HTMLCanvasElement> => {
  const { default: html2canvas } = await import('html2canvas-pro');
  const width = Math.max(page.scrollWidth, page.clientWidth, PDF_PAGE_WIDTH_PX);
  const height = Math.max(page.scrollHeight, page.clientHeight, 1);
  const scale = Math.min(2, 4096 / Math.max(width, height));
  const options = {
    scale,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
    logging: false,
    imageTimeout: 2000,
    foreignObjectRendering: false,
    width,
    windowWidth: width,
    onclone: applyPdfCloneLayout,
  } as const;

  try {
    return await html2canvas(page, options);
  } catch (firstError) {
    console.warn('PDF page capture retrying after color/layout sanitization failed once.', firstError);
    try {
      return await html2canvas(page, {
        ...options,
        scale: Math.min(1, scale),
        imageTimeout: 500,
        onclone: (clonedDocument: Document) => {
          applyPdfCloneLayout(clonedDocument);
          clonedDocument.querySelectorAll('img, canvas').forEach((node) => {
            const image = node as HTMLImageElement;
            const source = image.getAttribute?.('src') || '';
            if (source && !source.startsWith('data:')) {
              image.setAttribute('src', PDF_IMAGE_PLACEHOLDER);
            }
          });
        },
      });
    } catch (retryError) {
      console.error('Critical failure during PDF rasterization retry:', retryError);
      throw new Error(`Failed to capture page content: ${retryError instanceof Error ? retryError.message : 'Unknown error'}`);
    }
  }
};

export interface ContractPdfExportResult {
  blob: Blob;
  fileName: string;
  pageCount: number;
}

export const exportContractPagesToPdf = async (
  pages: HTMLElement[],
  fileName: string
): Promise<ContractPdfExportResult> => {
  if (!pages.length) {
    throw new Error('No contract pages were found to export.');
  }

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Image inlining is performed on the live preview node, so preserve its
  // original sources and restore them even when rasterization fails.
  const originalImageSources = pages.flatMap((page) =>
    Array.from(page.querySelectorAll('img'), (image) => ({ image, source: image.getAttribute('src') }))
  );

  try {
    for (const page of pages) {
      await inlineImagesForPdf(page);
      await Promise.all(
        Array.from(page.querySelectorAll('img')).map(async (image) => {
          if (image.complete) return;
          try {
            await image.decode();
          } catch {
            // Placeholder handling occurs during rasterization.
          }
        })
      );
    }

    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });

    for (const [index, page] of pages.entries()) {
      if (index > 0) {
        pdf.addPage();
      }
      const canvas = await rasterizePage(page);
      if (!canvas.width || !canvas.height) {
        throw new Error(`Contract page ${index + 1} rendered an empty canvas.`);
      }
      const imageData = canvas.toDataURL('image/jpeg', 0.92);
      const ratio = Math.min(A4_WIDTH_MM / canvas.width, A4_HEIGHT_MM / canvas.height);
      const imageWidth = canvas.width * ratio;
      const imageHeight = canvas.height * ratio;
      pdf.addImage(
        imageData,
        'JPEG',
        (A4_WIDTH_MM - imageWidth) / 2,
        (A4_HEIGHT_MM - imageHeight) / 2,
        imageWidth,
        imageHeight,
        `contract-page-${index + 1}`,
        'FAST'
      );
    }

    const blob = pdf.output('blob');
    return { blob, fileName, pageCount: pdf.getNumberOfPages() };
  } finally {
    originalImageSources.forEach(({ image, source }) => {
      if (source === null) image.removeAttribute('src');
      else image.setAttribute('src', source);
    });
  }
};

export const downloadPdfBlob = (blob: Blob, fileName: string) => {
  const downloadUrl = URL.createObjectURL(blob);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.href = downloadUrl;
  downloadAnchor.download = fileName;
  downloadAnchor.rel = 'noopener';
  downloadAnchor.style.display = 'none';
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
};
