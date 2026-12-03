declare module "pdf-parse/lib/pdf-parse.js" {
  interface PdfTextItem {
    str: string;
    transform?: number[];
  }

  interface PdfPageData {
    getTextContent(): Promise<{ items: PdfTextItem[] }>;
  }

  interface PdfParseOptions {
    max?: number;
    pagerender?: (pageData: PdfPageData) => Promise<string>;
  }

  interface PdfParseResult {
    numpages: number;
    numrender: number;
    text: string;
  }

  function pdfParse(
    dataBuffer: Buffer,
    options?: PdfParseOptions
  ): Promise<PdfParseResult>;

  export default pdfParse;
}

