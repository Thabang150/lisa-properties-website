'use client';

interface ImagePreviewProps {
  src: string;
  alt: string;
  progress?: number;
  status?: 'pending' | 'uploading' | 'error';
  error?: string;
  onRemove?: () => void;
  onUpload?: () => void;
  replaceMode?: boolean;
  onReplace?: () => void;
}

export default function ImagePreview({
  src,
  alt,
  progress,
  status,
  error,
  onRemove,
  onUpload,
  replaceMode,
  onReplace,
}: ImagePreviewProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-white">
      <img src={src} alt={alt} className="h-36 w-full object-cover" />
      {status === 'uploading' && (
        <div className="absolute inset-x-0 bottom-0 bg-white/95 px-3 py-2">
          <div className="h-2 overflow-hidden rounded-full bg-gray-200">
            <div className="h-full bg-gold transition-all" style={{ width: `${progress ?? 0}%` }} />
          </div>
          <p className="mt-1 text-xs text-gray-600">{progress ?? 0}% uploaded</p>
        </div>
      )}
      {status === 'error' && (
        <p className="absolute inset-x-2 bottom-2 rounded bg-red-700 px-2 py-1 text-xs text-white">{error}</p>
      )}
      <div className="absolute right-2 top-2 flex gap-2">
        {onReplace && (
          <button type="button" onClick={onReplace} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-charcoal shadow">
            {replaceMode ? 'Replacing' : 'Replace'}
          </button>
        )}
        {onRemove && (
          <button type="button" onClick={onRemove} className="h-7 w-7 rounded-full bg-red-600 text-sm font-bold text-white shadow" aria-label="Remove image">
            ×
          </button>
        )}
      </div>
      {(status === 'pending' || status === 'error') && onUpload && (
        <button type="button" onClick={onUpload} className="absolute bottom-2 left-2 rounded-lg bg-charcoal px-3 py-1.5 text-xs font-semibold text-white">
          {status === 'error' ? 'Retry upload' : 'Upload'}
        </button>
      )}
    </div>
  );
}
