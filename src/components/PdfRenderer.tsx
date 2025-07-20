'use client';

import { cn } from '@/lib/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import {
    ChevronDown,
    ChevronUp,
    Loader2,
    RotateCw,
    Search,
    Maximize2,
    Minimize2,
} from 'lucide-react';
import { FC, useState, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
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

if (typeof window !== 'undefined' && !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
}

interface PdfRendererProps {
    fileUrl: string;
}

const PdfRenderer: FC<PdfRendererProps> = ({ fileUrl }) => {
    const { toast } = useToast();

    const [numPages, setNumPages] = useState<number>();
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [scale, setScale] = useState<number>(1);
    const [rotation, setRotation] = useState<number>(0);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isFitWidth, setIsFitWidth] = useState<boolean>(false);

    const CustomPageValidator = z.object({
        page: z
            .string()
            .refine((num) => Number(num) > 0 && Number(num) <= numPages!),
    });

    type TCustomPageValidator = z.infer<typeof CustomPageValidator>;

    const {
        register,
        handleSubmit,
        formState: { errors },
        setValue,
    } = useForm<TCustomPageValidator>({
        defaultValues: { page: '1' },
        resolver: zodResolver(CustomPageValidator),
    });

    const documentOptions = useMemo(() => ({
        disableAutoFetch: false,
        disableStream: false,
    }), []);

    const handlePageSubmit = useCallback(({ page }: TCustomPageValidator) => {
        setCurrentPage(Number(page));
        setValue('page', String(page));
    }, [setValue]);

    const handleLoadError = useCallback((error: Error) => {
        console.error('PDF load error:', error);
        setIsLoading(false);
        toast({
            title: 'Error loading PDF',
            description: 'Please try again later',
            variant: 'destructive',
        });
    }, [toast]);

    const toggleFitWidth = () => {
        setIsFitWidth(!isFitWidth);
    };

    return (
        <div className="w-full bg-white dark:bg-black rounded-md shadow flex flex-col items-center h-full">
            <div className="h-14 w-full border-b border-zinc-200 dark:border-gray-700 flex items-center justify-between px-2 flex-shrink-0 bg-white dark:bg-black">
                <div className="flex items-center gap-1.5">
                    <Button
                        variant="ghost"
                        aria-label="previous page"
                        disabled={currentPage <= 1}
                        onClick={() => {
                            setCurrentPage((prev) => (prev - 1 > 1 ? prev - 1 : 1));
                            setValue('page', String(currentPage - 1));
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
                        <p className="text-zinc-700 dark:text-gray-300 text-sm space-x-1">
                            <span>/</span>
                            <span>{numPages ?? 'x'}</span>
                        </p>
                    </div>

                    <Button
                        variant="ghost"
                        aria-label="next page"
                        disabled={numPages === undefined || currentPage === numPages}
                        onClick={() => {
                            setCurrentPage((prev) => (prev + 1 > numPages! ? numPages! : prev + 1));
                            setValue('page', String(currentPage + 1));
                        }}
                    >
                        <ChevronUp className="h-4 w-4" />
                    </Button>
                </div>

                <div className="space-x-2">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button className="gap-1.5" aria-label="zoom" variant="ghost">
                                <Search className="h-4 w-4" />
                                {Math.round(scale * 100)}%
                                <ChevronDown className="h-3 w-3 opacity-50" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="bg-white dark:bg-black border-gray-200 dark:border-gray-600">
                            {[0.5, 0.75, 1, 1.25, 1.5, 2].map((val) => (
                                <DropdownMenuItem
                                    key={val}
                                    onSelect={() => setScale(val)}
                                    className="text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700"
                                >
                                    {val * 100}%
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <Button
                        variant="ghost"
                        aria-label="rotate"
                        onClick={() => setRotation((prev) => (prev >= 270 ? 0 : prev + 90))}
                    >
                        <RotateCw className="h-4 w-4" />
                    </Button>

                    <Button
                        variant="ghost"
                        aria-label="toggle fit width"
                        onClick={toggleFitWidth}
                    >
                        {isFitWidth ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                    </Button>

                    <PdfFullscreen fileUrl={fileUrl} />
                </div>
            </div>

            <div className="flex-1 w-full overflow-hidden bg-gray-50 dark:bg-gray-800">
                <SimpleBar autoHide={false} className="h-full w-full">
                    <div className="flex justify-center p-4 bg-gray-50 dark:bg-gray-800">
                        <Document
                            loading={<div className="flex justify-center"><Loader2 className="my-24 h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" /></div>}
                            onLoadError={handleLoadError}
                            onLoadSuccess={({ numPages }) => {
                                setNumPages(numPages);
                                setIsLoading(false);
                            }}
                            file={fileUrl}
                            className="flex justify-center"
                            options={documentOptions}
                        >
                            <Page
                                className="shadow-lg mx-auto ring-1 ring-gray-200 dark:ring-gray-600"
                                width={isFitWidth ? undefined : 800}
                                pageNumber={currentPage}
                                scale={scale}
                                rotate={rotation}
                                loading={<div className="flex justify-center"><Loader2 className="my-24 h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" /></div>}
                                onRenderSuccess={() => setIsLoading(false)}
                                onRenderError={(error) => {
                                    console.debug('Page render error (handled):', error);
                                    setIsLoading(false);
                                }}
                            />
                        </Document>
                    </div>
                </SimpleBar>
            </div>
        </div>
    );
};

export default PdfRenderer;
