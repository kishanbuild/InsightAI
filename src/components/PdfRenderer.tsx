'use client';

import { cn } from '@/lib/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  RotateCw,
  Search,
} from 'lucide-react';
import { FC, useEffect, useState, Suspense } from 'react';
import { useForm } from 'react-hook-form';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { useResizeDetector } from 'react-resize-detector';
import SimpleBar from 'simplebar-react';
import { z } from 'zod';
import PdfFullscreen from './PdfFullscreen';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Input } from './ui/input';
import { useToast } from './ui/use-toast';

pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

interface PdfRendererProps {
  url: string;
}

const PdfRenderer: FC<PdfRendererProps> = ({ url }) => {
  const { toast } = useToast();

  const [numPages, setNumPages] = useState<number>();
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [scale, setScale] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [renderedScale, setRenderedScale] = useState<number | null>(null);

  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const isLoading = renderedScale !== scale || loading;

  const { width, ref, height } = useResizeDetector();

  useEffect(() => {
    const fetchPdf = async () => {
      try {
        setLoading(true);
        setError(null);
        setPdfBlob(null);

        const res = await fetch(url, {
          headers: {
            'Accept': 'application/pdf',
          },
          cache: 'no-cache'
        });

        if (!res.ok) {
          throw new Error(`Failed to fetch PDF: ${res.status} ${res.statusText}`);
        }

        const blob = await res.blob();

        const arr = new Uint8Array(await blob.arrayBuffer()).subarray(0, 4);
        const header = String.fromCharCode(...arr);
        if (header !== '%PDF') {
          throw new Error('Invalid PDF format');
        }

        setPdfBlob(blob);
      } catch (err) {
        console.error('PDF Fetch Error:', err);
        setError(err instanceof Error ? err.message : 'Failed to load PDF');
      } finally {
        setLoading(false);
      }
    };

    fetchPdf();
  }, [url]);

  const CustomPageValidator = z.object({
    page: z.string().refine((num) => Number(num) > 0 && Number(num) <= (numPages ?? 1)),
  });

  type TCustomPageValidator = z.infer<typeof CustomPageValidator>;

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<TCustomPageValidator>({
    defaultValues: {
      page: '1',
    },
    resolver: zodResolver(CustomPageValidator),
  });

  const handlePageSubmit = ({ page }: TCustomPageValidator) => {
    setCurrentPage(Number(page));
    setValue('page', String(page));
  };

  return (
    <div className="w-full bg-white rounded-md shadow flex flex-col items-center">
      <div className="h-14 w-full border-b border-zinc-200 flex items-center justify-between px-2">
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            aria-label="previous page"
            disabled={currentPage <= 1}
            onClick={() => {
              const newPage = Math.max(1, currentPage - 1);
              setCurrentPage(newPage);
              setValue('page', String(newPage));
            }}
          >
            <ChevronDown className="h-4 w-4" />
          </Button>

          <div className="flex items-center gap-1.5">
            <Input
              {...register('page')}
              className={cn(
                'w-12 h-8',
                errors.page && 'focus-visible:ring-red-700'
              )}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSubmit(handlePageSubmit)();
                }
              }}
            />
            <p className="text-zinc-700 text-sm space-x-1">
              <span>/</span>
              <span>{numPages ?? 'x'}</span>
            </p>
          </div>

          <Button
            variant="ghost"
            aria-label="next page"
            disabled={numPages === undefined || currentPage === numPages}
            onClick={() => {
              const newPage = Math.min(currentPage + 1, numPages!);
              setCurrentPage(newPage);
              setValue('page', String(newPage));
            }}
          >
            <ChevronUp className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-x-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="gap-1.5" aria-label="zoom">
                <Search className="h-4 w-4" />
                {Math.round(scale * 100)}%
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {[1, 1.5, 2, 2.5].map((s) => (
                <DropdownMenuItem key={s} onSelect={() => setScale(s)}>
                  {s * 100}%
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="ghost"
            aria-label="rotate 90 degrees"
            onClick={() => setRotation((prev) => (prev + 90) % 360)}
          >
            <RotateCw className="h-4 w-4" />
          </Button>

          <PdfFullscreen fileUrl={url} />
        </div>
      </div>

      <div className="flex-1 w-full max-h-screen">
        <SimpleBar autoHide={false} className="max-h-[calc(100vh-10rem)]">
          <div ref={ref} className="h-full flex justify-center">
            {error && <div className="text-red-600 p-4">{error}</div>}
            {!pdfBlob && !error && (
              <Loader2 className="my-24 h-6 w-6 animate-spin text-gray-500" />
            )}

            {pdfBlob && (
              <Suspense
                fallback={
                  <div className="flex justify-center">
                    <Loader2 className="my-24 h-6 w-6 animate-spin" />
                  </div>
                }
              >
                <Document
                  file={pdfBlob}
                  onLoadSuccess={({ numPages }) => {
                    setNumPages(numPages);
                    setCurrentPage(1);
                  }}
                  onLoadError={(err) => {
                    console.error('PDF Load Error:', err);
                    toast({
                      title: 'Error loading PDF',
                      description: err.message || 'Please try again later',
                      variant: 'destructive',
                    });
                  }}
                  className="max-h-full"
                >
                  {isLoading && renderedScale ? (
                    <Page
                      key={'@' + renderedScale}
                      pageNumber={currentPage}
                      width={width || 1}
                      height={height || 1}
                      scale={scale}
                      rotate={rotation}
                    />
                  ) : null}

                  <Page
                    className={cn(isLoading ? 'hidden' : '')}
                    key={'@' + scale}
                    pageNumber={currentPage}
                    width={width || 1}
                    height={height || 1}
                    scale={scale}
                    rotate={rotation}
                    loading={
                      <div className="flex justify-center">
                        <Loader2 className="my-24 h-6 w-6 animate-spin" />
                      </div>
                    }
                    onRenderSuccess={() => setRenderedScale(scale)}
                  />
                </Document>
              </Suspense>
            )}
          </div>
        </SimpleBar>
      </div>
    </div>
  );
};

export default PdfRenderer;
