"use client";

import { trpc } from "@/app/trpc/client";
import { useUploadThing } from "@/lib/uploadthing";
import { Cloud, File, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Dropzone from "react-dropzone";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "./ui/dialog";
import { Progress } from "./ui/progress";
import { useToast } from "./ui/use-toast";
import VisuallyHidden from "@/components/ui/visually-hidden";

interface UploadDropzoneProps {
  isSubscribed: boolean;
  onUploadComplete?: () => void;
}

function UploadDropzone({ isSubscribed, onUploadComplete }: UploadDropzoneProps) {
  const router = useRouter();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();

  const { startUpload } = useUploadThing(
    isSubscribed ? "proPlanUploader" : "freePlanUploader"
  );

  const { mutate: startPolling } = trpc.getFile.useMutation({
    onSuccess: (file) => {
      if ("id" in file) {
        console.log(`[Upload] File retrieved successfully: ${file.id}`);
        setIsUploading(false);
        setUploadProgress(0);
        onUploadComplete?.();
        router.push(`/dashboard/${file.id}`);
      } else {
        console.error('[Upload] File polling returned error:', file);
        setIsUploading(false);
        setUploadProgress(0);
        // Optionally show a toast here for error
      }
    },
    onError: (error) => {
      console.error('[Upload] File polling error:', error);
      toast({
        title: "File processing failed",
        description: "The file was uploaded but couldn't be processed. Please try again.",
        variant: "destructive",
      });
      setIsUploading(false);
      setUploadProgress(0);
    },
    retry: true,
    retryDelay: 500,
  });

  const startSimulatedProgress = () => {
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          return prev;
        }
        return prev + 5;
      });
    }, 500);
    return interval;
  };

  return (
    <Dropzone
      multiple={false}
      onDrop={async (acceptedFiles) => {
        if (isUploading) {
          console.log('[Upload] Already uploading, ignoring new drop');
          return;
        }

        setIsUploading(true);
        const progressInterval = startSimulatedProgress();

        try {
          console.log(`[Upload] Starting upload for ${acceptedFiles.length} file(s)`);
          console.log("[startUpload] Initiating upload", { acceptedFiles });

          const res = await startUpload(acceptedFiles);

          if (!res) {
            console.error("[startUpload] Upload failed - no response", { acceptedFiles });
            toast({
              title: "Something went wrong",
              description: "Please try again later",
              variant: "destructive",
            });
            setIsUploading(false);
            clearInterval(progressInterval);
            return;
          }

          const [fileResponse] = res;
          const key = fileResponse?.key;

          if (!key) {
            console.error("[startUpload] Upload failed - no file key", { fileResponse });
            toast({
              title: "Something went wrong",
              description: "Please try again later",
              variant: "destructive",
            });
            setIsUploading(false); 
            clearInterval(progressInterval);
            return;
          }

          console.log("[startUpload] Upload successful", { fileResponse });
          clearInterval(progressInterval);
          setUploadProgress(100);

          console.log(`[Upload] Starting file polling for key: ${key}`);
          startPolling({ key });
        } catch (error) {
          console.error('[Upload] Upload error:', error);
          clearInterval(progressInterval);
          setIsUploading(false); 
          setUploadProgress(0);
          toast({
            title: "Upload failed",
            description: "Please check your connection and try again",
            variant: "destructive",
          });
        }
      }}
    >
      {({ getRootProps, getInputProps, acceptedFiles }) => (
        <div
          {...getRootProps({
            onClick: (e: React.MouseEvent) => {
              e.stopPropagation();
            },
          })}
          className="border h-64 m-4 border-dashed border-gray-300 rounded-lg"
        >
          <div className="flex items-center justify-center h-full w-full">
            <label
              htmlFor="dropzone-file"
              className="flex flex-col items-center justify-center w-full h-full rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
            >
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <Cloud className="h-6 w-6 text-zinc-500 mb-2" />
                <p className="mb-2 text-sm text-zinc-700">
                  <span className="font-semibold">Click to upload</span>{" "}
                  or drag and drop
                </p>
                <p className="text-xs text-zinc-500">
                  PDF (up to {isSubscribed ? "16" : "4"}MB)
                </p>
              </div>

              {acceptedFiles && acceptedFiles[0] && (
                <div className="max-w-xs bg-white flex items-center rounded-md overflow-hidden outline-[1px] outline-zinc-200 divide-x divide-zinc-200">
                  <div className="px-3 py-2 h-full grid place-items-center">
                    <File className="h-4 w-4 text-rose-500" />
                  </div>
                  <div className="px-3 py-2 h-full text-sm truncate">
                    {acceptedFiles[0].name}
                  </div>
                </div>
              )}

              {isUploading && (
                <div className="w-full mt-4 max-w-xs mx-auto">
                  <Progress
                    value={uploadProgress}
                    className="h-1 w-full bg-zinc-200"
                    indicatorColor={
                      uploadProgress === 100 ? "bg-green-500" : undefined
                    }
                  />
                  {uploadProgress === 100 && (
                    <div className="flex gap-1 items-center justify-center text-sm text-zinc-700 text-center pt-2">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Redirecting...
                    </div>
                  )}
                </div>
              )}

              <input
                {...getInputProps()}
                type="file"
                id="dropzone-file"
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}
    </Dropzone>
  );
}

interface UploadButtonProps {
  isSubscribed: boolean;
}

export default function UploadButton({ isSubscribed }: UploadButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleUploadComplete = () => {
    setIsOpen(false);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(v) => {
        if (!v) setIsOpen(v);
      }}
    >
      <DialogTrigger onClick={() => setIsOpen(true)} asChild>
        <Button>Upload PDF</Button>
      </DialogTrigger>
      <DialogContent>
        <VisuallyHidden>
          <DialogTitle>Upload PDF</DialogTitle>
        </VisuallyHidden>
        <UploadDropzone 
          isSubscribed={isSubscribed} 
          onUploadComplete={handleUploadComplete}
        />
      </DialogContent>
    </Dialog>
  );
}
