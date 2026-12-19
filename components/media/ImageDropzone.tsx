'use client';
import { useRef } from 'react';

interface ImageDropzoneProps {
  accept: string;
  maxFiles: number;
  maxFileSizeBytes: number;
  uploading: boolean;
  onFiles: (files: File[]) => void;
}

export default function ImageDropzone({
  accept,
  maxFiles,
  maxFileSizeBytes,
  uploading,
  onFiles,
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    onFiles(Array.from(files).slice(0, maxFiles));
  };

  return (
    <div
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        handleFiles(event.dataTransfer.files);
      }}
      onClick={() => !uploading && inputRef.current?.click()}
      className="cursor-pointer rounded-xl border-2 border-dashed border-gray-300 p-8 text-center transition hover:border-gold hover:bg-gold/5"
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={accept}
        className="hidden"
        disabled={uploading}
        onChange={(event) => handleFiles(event.target.files)}
      />
      <p className="font-semibold text-charcoal">Drag and drop images here</p>
      <p className="mt-1 text-sm text-gray-500">or click to browse</p>
      <p className="mt-2 text-xs text-gray-400">
        JPG, PNG, WebP or GIF · Maximum {Math.round(maxFileSizeBytes / 1024 / 1024)} MB each · Up to {maxFiles} images
      </p>
    </div>
  );
}
