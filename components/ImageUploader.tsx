'use client';
import { useState, useRef } from 'react';

interface ImageUploaderProps {
  onImagesUpload: (urls: string[]) => void;
  token: string;
  multiple?: boolean;
  maxFiles?: number;
}

export default function ImageUploader({
  onImagesUpload,
  token,
  multiple = true,
  maxFiles = 10,
}: ImageUploaderProps) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  const apiOrigin = apiUrl.replace(/\/api\/?$/, '');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setError('');
    setUploading(true);

    try {
      const filesToUpload = Array.from(files).slice(0, maxFiles);
      const uploadedUrls: string[] = [];

      for (const file of filesToUpload) {
        const formData = new FormData();
        formData.append(multiple ? 'images' : 'image', file);

        const endpoint = multiple ? `${apiUrl}/uploads/multiple` : `${apiUrl}/uploads/single`;
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Upload failed for ${file.name}`);
        }

        const data = await response.json();
        if (multiple && data.urls) {
          uploadedUrls.push(...data.urls.map((u: any) => u.url));
        } else if (data.url) {
          uploadedUrls.push(data.url);
        }
      }

      const allImages = [...uploadedImages, ...uploadedUrls];
      setUploadedImages(allImages);
      onImagesUpload(allImages);

      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      setError(err.message || 'Failed to upload images');
    } finally {
      setUploading(false);
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleUploadFiles(e.dataTransfer.files);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleUploadFiles(e.target.files);
  };

  const removeImage = (index: number) => {
    const updated = uploadedImages.filter((_, i) => i !== index);
    setUploadedImages(updated);
    onImagesUpload(updated);
  };

  return (
    <div className="space-y-4">
      {/* Drag and Drop Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition ${
          isDragging
            ? 'border-gold bg-gold/5'
            : 'border-gray-300 hover:border-gold hover:bg-gold/2'
        } ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple={multiple}
          accept="image/*"
          onChange={handleFileInput}
          disabled={uploading}
          className="hidden"
        />

        <div className="text-4xl mb-2">📸</div>
        <p className="text-gray-700 font-semibold mb-1">
          {uploading ? 'Uploading...' : 'Drag and drop images here'}
        </p>
        <p className="text-sm text-gray-500">
          or <span className="text-gold font-semibold">click to browse</span>
        </p>
        <p className="text-xs text-gray-400 mt-2">
          Supported formats: JPG, PNG, WebP, GIF (Max 5MB each)
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Uploaded Images Preview */}
      {uploadedImages.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-gray-700 mb-3">
            Uploaded Images ({uploadedImages.length}/{maxFiles})
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {uploadedImages.map((url, index) => (
              <div key={index} className="relative group">
                <img
                  src={url.startsWith('http') ? url : `${apiOrigin}${url}`}
                  alt={`Uploaded ${index + 1}`}
                  className="w-full h-32 object-cover rounded-lg border border-gray-200"
                />
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
