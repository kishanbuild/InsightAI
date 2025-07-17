declare module 'pdf-parse' {
  // For performance, ensure PDFData is serializable and minimal
  export interface PDFData {
    numpages: number;
    numrender: number;
    info: Record<string, unknown>;
    metadata: Record<string, unknown>;
    text: string;
    version: string;
  }

  // Utility: type guard for PDFData
  export function isPDFData(data: unknown): data is PDFData {
    return (
      typeof data === 'object' &&
      data !== null &&
      typeof (data as PDFData).numpages === 'number' &&
      typeof (data as PDFData).text === 'string'
    );
  }

  function pdfParse(buffer: Buffer | Uint8Array, options?: Record<string, unknown>): Promise<PDFData>;
  export = pdfParse;
}