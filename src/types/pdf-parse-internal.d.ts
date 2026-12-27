declare module "pdf-parse/lib/pdf-parse.js" {
  interface PdfParseResult {
    numpages: number;
    numrender: number;
    info: Record<string, unknown>;
    metadata: unknown;
    text: string;
    version: string;
  }

  interface PageData {
    getTextContent: (options?: Record<string, unknown>) => Promise<{
      items: Array<{ str?: string; transform?: number[] }>;
    }>;
  }

  interface PdfParseOptions {
    pagerender?: (pageData: PageData) => Promise<string> | string;
    max?: number;
    version?: string;
  }

  function pdfParse(
    data: Buffer | Uint8Array,
    options?: PdfParseOptions,
  ): Promise<PdfParseResult>;

  export default pdfParse;
}