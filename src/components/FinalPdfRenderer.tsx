'use client';

import { useState, useEffect } from 'react';
import { Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';

// Import CSS at the top level
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Configure worker with local file - this must be done before any PDF operations
if (typeof window !== 'undefined') {
  // Use the local worker file in public directory
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
}

interface FinalPdfRendererProps {
  fileUrl: string;
  className?: string;
}

export default function FinalPdfRenderer({ fileUrl, className = '' }: FinalPdfRendererProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, [fileUrl]);

  const handleDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setIsLoading(false);
    setError(null);
  };

  const handleDocumentLoadError = (error: Error) => {
    setIsLoading(false);
    setError(`Failed to load PDF: ${error.message || 'Unknown error'}`);
  };

  const retryLoading = () => {
    setError(null);
    setIsLoading(true);
    setNumPages(0);
    setCurrentPage(1);
  };

  // Don't render until client-side
  if (!isClient) {
    return (
      <div className={`flex justify-center items-center h-64 ${className}`}>
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="ml-2">Initializing PDF renderer...</span>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className={`flex flex-col items-center justify-center min-h-64 p-6 ${className}`}>
        <AlertCircle className="h-16 w-16 text-red-500 mb-4" />
        <h3 className="text-xl font-semibold text-gray-900 mb-3">PDF Loading Failed</h3>
        <p className="text-sm text-gray-600 text-center max-w-md mb-4">{error}</p>
        
        <details className="text-xs text-gray-500 text-center mb-6 cursor-pointer border rounded p-3">
          <summary className="font-medium">Technical Details</summary>
          <div className="mt-3 space-y-2 text-left">
            <p><strong>URL:</strong> <span className="break-all">{fileUrl}</span></p>
            <p><strong>PDF.js Version:</strong> {pdfjs.version}</p>
            <p><strong>Worker Source:</strong> {pdfjs.GlobalWorkerOptions.workerSrc}</p>
            <p><strong>Component:</strong> FinalPdfRenderer</p>
            <p><strong>Worker Type:</strong> Local file</p>
          </div>
        </details>
        
        <div className="flex gap-3">
          <button
            onClick={retryLoading}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Retry Loading
          </button>
          
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
          >
            Open in New Tab
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full ${className}`}>
      {/* Header with page navigation */}
      {numPages > 1 && (
        <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage <= 1}
              className="px-3 py-1 bg-blue-500 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-600"
            >
              Previous
            </button>
            
            <span className="text-sm text-gray-600">
              Page {currentPage} of {numPages}
            </span>
            
            <button
              onClick={() => setCurrentPage(prev => Math.min(numPages, prev + 1))}
              disabled={currentPage >= numPages}
              className="px-3 py-1 bg-blue-500 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-600"
            >
              Next
            </button>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
              PDF.js v{pdfjs.version}
            </span>
            {numPages <= 5 && (
              <button
                onClick={() => setCurrentPage(1)}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Show All Pages
              </button>
            )}
          </div>
        </div>
      )}

      <Document
        file={fileUrl}
        onLoadSuccess={handleDocumentLoadSuccess}
        onLoadError={handleDocumentLoadError}
        loading={
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            <span className="ml-3 text-lg">Loading PDF document...</span>
          </div>
        }
        error={
          <div className="flex flex-col items-center justify-center h-64 p-4 bg-red-50 border border-red-200 rounded">
            <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
            <h3 className="text-lg font-semibold text-red-800 mb-2">Document Loading Error</h3>
            <p className="text-sm text-red-600 text-center">
              The PDF document could not be loaded from the server.
            </p>
          </div>
        }
        options={{
          disableAutoFetch: false,
          disableStream: false,
        }}
      >
        {isLoading && (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            <span className="ml-3 text-lg">Preparing PDF pages...</span>
          </div>
        )}
        
        {/* Render pages */}
        {numPages > 0 && (
          <div className="p-4">
            {currentPage === 1 && numPages <= 5 ? (
              // Show all pages if there are 5 or fewer and user clicked "Show All Pages"
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                    Showing all {numPages} page{numPages !== 1 ? 's' : ''}
                  </span>
                </div>
                {Array.from(new Array(numPages), (el, index) => (
                  <div key={`page_${index + 1}`} className="flex justify-center">
                    <div className="relative bg-white shadow-lg rounded-lg overflow-hidden">
                      <div className="absolute top-3 left-3 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded z-10">
                        Page {index + 1}
                      </div>
                      <Page
                        pageNumber={index + 1}
                        width={Math.min(800, typeof window !== 'undefined' ? window.innerWidth - 100 : 800)}
                        loading={
                          <div className="flex justify-center items-center h-40 bg-gray-50">
                            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                            <span className="ml-2 text-sm text-gray-600">Loading page {index + 1}...</span>
                          </div>
                        }
                        error={
                          <div className="flex justify-center items-center h-40 bg-red-50 border border-red-200">
                            <AlertCircle className="h-8 w-8 text-red-500 mr-3" />
                            <span className="text-sm text-red-600">Failed to load page {index + 1}</span>
                          </div>
                        }
                        onLoadError={(error: Error) => console.error(`Page ${index + 1} error:`, error)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              // Show single page for larger documents or navigation mode
              <div className="flex justify-center">
                <div className="relative bg-white shadow-lg rounded-lg overflow-hidden">
                  <div className="absolute top-3 left-3 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded z-10">
                    Page {currentPage} of {numPages}
                  </div>
                  <Page
                    pageNumber={currentPage}
                    width={Math.min(800, typeof window !== 'undefined' ? window.innerWidth - 100 : 800)}
                    loading={
                      <div className="flex justify-center items-center h-40 bg-gray-50">
                        <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                        <span className="ml-2 text-sm text-gray-600">Loading page {currentPage}...</span>
                      </div>
                    }
                    error={
                      <div className="flex justify-center items-center h-40 bg-red-50 border border-red-200">
                        <AlertCircle className="h-8 w-8 text-red-500 mr-3" />
                        <span className="text-sm text-red-600">Failed to load page {currentPage}</span>
                      </div>
                    }
                    onLoadError={(error: Error) => console.error(`Page ${currentPage} error:`, error)}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </Document>
    </div>
  );
}
