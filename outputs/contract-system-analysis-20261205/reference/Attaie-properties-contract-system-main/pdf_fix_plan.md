# Implementation Plan: Fix PDF Export Dependency and Robustness

## 1. Problem Analysis
The PDF export functionality is currently broken because the primary library used for rasterizing the HTML (`html2canvas-pro`) is imported in the code but is missing from the project's `package.json` dependencies. This causes a build failure and a runtime crash when attempting to generate a PDF.

**Root Cause:** Missing dependency `html2canvas-pro`.

## 2. Proposed Solution

### Step 1: Dependency Installation
Install the missing libraries required for PDF generation:
- `html2canvas-pro`: For converting HTML elements to canvas images.
- `jspdf`: For generating the final PDF document from those images.

### Step 2: Verification of Build
Run `npm run build` to confirm that Vite/Rollup can now resolve all imports and that the project compiles successfully.

### Step 3: Robustness Improvements in `src/utils/pdfExport.ts`
To prevent future crashes and improve reliability, I will:
- Add a check to verify if the libraries are available before calling them.
- Improve the `rasterizePage` error handling to provide a more descriptive error message if the canvas capture fails.
- Ensure the `PDF_IMAGE_PLACEHOLDER` is used consistently when images fail to load.

## 3. Definition of Done
- [ ] `npm run build` completes without "failed to resolve import" errors.
- [ ] `html2canvas-pro` and `jspdf` are present in `package.json`.
- [ ] PDF export logic is verified to not crash the application.
