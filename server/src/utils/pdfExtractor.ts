import { AppError } from './errors.js';

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
  characterCount: number;
  status: 'success' | 'scanned_or_empty';
  notice: string;
}

const PDF_MAGIC = '%PDF-';
const MIN_READABLE_CHARS = 80;

export async function extractTextFromPdfBuffer(
  buffer: Buffer
): Promise<PdfExtractionResult> {
  if (!buffer || buffer.length === 0) {
    throw new AppError(400, 'EMPTY_FILE', 'Uploaded PDF file is empty.');
  }

  const header = buffer.subarray(0, 8).toString('utf8');
  if (!header.startsWith(PDF_MAGIC)) {
    throw new AppError(
      400,
      'INVALID_PDF',
      'The uploaded file does not appear to be a valid PDF document.'
    );
  }

  try {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const data = new Uint8Array(buffer);
    const loadingTask = pdfjs.getDocument({
      data,
      useSystemFonts: true,
      disableFontFace: true,
      verbosity: 0,
    });
    const doc = await loadingTask.promise;
    const pageCount = Math.max(1, doc.numPages);
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      pageTexts.push(strings.join(' '));
    }

    await loadingTask.destroy();

    const cleaned = pageTexts
      .join('\n\n')
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    const charCount = cleaned.length;

    if (charCount < MIN_READABLE_CHARS) {
      return {
        text: cleaned,
        pageCount,
        characterCount: charCount,
        status: 'scanned_or_empty',
        notice:
          'This PDF contains very little or no selectable text (it may be a scanned image or flattened PDF). CareerPilot cannot reliably OCR image-only PDFs automatically. Please export a text-based PDF from Google Docs / Word, or paste/enter your experience directly on your Profile page.',
      };
    }

    return {
      text: cleaned,
      pageCount,
      characterCount: charCount,
      status: 'success',
      notice: `Extracted ${charCount.toLocaleString()} characters across ${pageCount} page${pageCount === 1 ? '' : 's'}.`,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      422,
      'PDF_EXTRACTION_FAILED',
      'Unable to parse text from this PDF file. Please ensure the PDF is not password-protected or corrupted.'
    );
  }
}
