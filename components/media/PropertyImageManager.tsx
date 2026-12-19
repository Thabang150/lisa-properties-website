'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getListingImageUrl } from '@/lib/apiClient';
import {
  getSignedUploadConfiguration,
  uploadToCloudinary,
  uploadToLocal,
} from '@/lib/media/mediaApi';
import { ListingImage, RemovedImage, SignedUploadConfiguration } from '@/lib/media/mediaTypes';
import ImageDropzone from './ImageDropzone';
import ImageGallery from './ImageGallery';
import ImagePreview from './ImagePreview';

interface PropertyImageManagerProps {
  token: string;
  listingId?: string;
  scopeId: string;
  value: ListingImage[];
  onChange: (images: ListingImage[]) => void;
  onRemovedImagesChange: (images: RemovedImage[]) => void;
  onPendingChange?: (pending: boolean) => void;
}

interface PendingImage {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: 'pending' | 'uploading' | 'error';
  error?: string;
  replacement?: ListingImage;
}

export default function PropertyImageManager({
  token,
  listingId,
  scopeId,
  value,
  onChange,
  onRemovedImagesChange,
  onPendingChange,
}: PropertyImageManagerProps) {
  const [pending, setPending] = useState<PendingImage[]>([]);
  const [removed, setRemoved] = useState<RemovedImage[]>([]);
  const [configuration, setConfiguration] = useState<SignedUploadConfiguration | null>(null);
  const [configurationError, setConfigurationError] = useState('');
  const replacementInputRef = useRef<HTMLInputElement>(null);
  const replacementTargetRef = useRef<{ image: ListingImage; index: number } | null>(null);
  const maxImages = 10;
  const maxFileSizeBytes = 5 * 1024 * 1024;

  useEffect(() => {
    onPendingChange?.(pending.some((image) => image.status !== 'error'));
  }, [pending, onPendingChange]);

  useEffect(() => {
    onRemovedImagesChange(removed);
  }, [removed, onRemovedImagesChange]);

  useEffect(() => () => {
    pending.forEach((image) => URL.revokeObjectURL(image.previewUrl));
  }, []);

  const existingPrimary = useMemo(
    () => value.find((image) => image.isPrimary) || value[0],
    [value]
  );

  const ensureConfiguration = async () => {
    if (configuration) return configuration;
    const next = await getSignedUploadConfiguration(token, scopeId, listingId);
    setConfiguration(next);
    return next;
  };

  const validateFiles = (files: File[]) => {
    const accepted = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    return files.filter((file) => {
      if (!accepted.includes(file.type)) return false;
      if (file.size > maxFileSizeBytes) return false;
      return true;
    });
  };

  const addPending = (files: File[], replacement?: ListingImage) => {
    const valid = validateFiles(files).slice(0, maxImages - value.length - pending.length);
    const additions = valid.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      progress: 0,
      status: 'pending' as const,
      replacement,
    }));
    setPending((current) => replacement
      ? [...current, ...additions]
      : [...current, ...additions]);
  };

  const uploadPending = async (pendingImage: PendingImage) => {
    setPending((current) => current.map((item) =>
      item.id === pendingImage.id ? { ...item, status: 'uploading', error: undefined } : item
    ));

    try {
      const nextConfiguration = await ensureConfiguration();
      const uploaded = nextConfiguration.provider === 'cloudinary'
        ? await uploadToCloudinary(pendingImage.file, nextConfiguration, (progress) => {
            setPending((current) => current.map((item) =>
              item.id === pendingImage.id ? { ...item, progress } : item
            ));
          })
        : await uploadToLocal(pendingImage.file, token, (progress) => {
            setPending((current) => current.map((item) =>
              item.id === pendingImage.id ? { ...item, progress } : item
            ));
          });

      const existing = [...value];
      let finalImages: ListingImage[];
      const replacement = pendingImage.replacement;
      if (replacement) {
        const replacementIndex = existing.findIndex((image) =>
          (replacement.publicId && image.publicId === replacement.publicId) ||
          image.url === replacement.url
        );
        if (replacementIndex >= 0) {
          existing.splice(replacementIndex, 1, {
            ...uploaded,
            isPrimary: existing[replacementIndex].isPrimary,
            position: existing[replacementIndex].position,
          });
          setRemoved((current) => [
            ...current.filter((image) =>
              image.publicId !== replacement.publicId &&
              image.url !== replacement.url
            ),
            {
              publicId: replacement.publicId,
              url: replacement.url,
              secureUrl: replacement.secureUrl,
              provider: replacement.provider,
            },
          ]);
        } else {
          existing.push({ ...uploaded, position: existing.length });
        }
        finalImages = existing;
      } else {
        const shouldBePrimary = existing.length === 0;
        finalImages = [
          ...existing,
          {
            ...uploaded,
            isPrimary: shouldBePrimary,
            position: existing.length,
          },
        ];
      }

      const ordered = finalImages.map((image, position) => ({
        ...image,
        position,
        isPrimary: existingPrimary ? image.isPrimary : position === 0,
      }));
      onChange(ordered);
      setPending((current) => current.filter((item) => item.id !== pendingImage.id));
      URL.revokeObjectURL(pendingImage.previewUrl);
    } catch (error: any) {
      setPending((current) => current.map((item) =>
        item.id === pendingImage.id
          ? { ...item, status: 'error', error: error.message || 'Upload failed' }
          : item
      ));
    }
  };

  const uploadAll = () => {
    pending
      .filter((image) => image.status === 'pending')
      .forEach((image) => void uploadPending(image));
  };

  const reorder = (images: ListingImage[]) => {
    const ordered = images.map((image, position) => ({ ...image, position }));
    onChange(ordered);
  };

  const setPrimary = (index: number) => {
    onChange(value.map((image, position) => ({
      ...image,
      position,
      isPrimary: position === index,
    })));
  };

  const removeExisting = (image: ListingImage, index: number) => {
    const remaining = value
      .filter((_, position) => position !== index)
      .map((item, position) => ({ ...item, position }));
    if (image.isPrimary && remaining.length) {
      remaining[0] = { ...remaining[0], isPrimary: true };
    }
    setRemoved((current) => [
      ...current.filter((item) => item.publicId !== image.publicId && item.url !== image.url),
      {
        publicId: image.publicId,
        url: image.url,
        secureUrl: image.secureUrl,
        provider: image.provider,
      },
    ]);
    onChange(remaining);
  };

  const replaceExisting = (image: ListingImage) => {
    replacementTargetRef.current = { image, index: value.findIndex((item) => item.url === image.url) };
    replacementInputRef.current?.click();
  };

  const handleReplacementFiles = (files: FileList | null) => {
    const target = replacementTargetRef.current;
    if (!files?.length || !target) return;
    addPending(Array.from(files).slice(0, 1), target.image);
    replacementTargetRef.current = null;
  };

  return (
    <div className="space-y-6">
      <input
        ref={replacementInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(event) => handleReplacementFiles(event.target.files)}
      />
      <ImageDropzone
        accept="image/jpeg,image/png,image/webp,image/gif"
        maxFiles={maxImages}
        maxFileSizeBytes={maxFileSizeBytes}
        uploading={pending.some((item) => item.status === 'uploading')}
        onFiles={(files) => {
          setConfigurationError('');
          addPending(files);
        }}
      />
      {configurationError && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{configurationError}</p>
      )}
      {pending.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="font-semibold text-charcoal">Pending uploads</p>
            <button type="button" onClick={uploadAll} className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-white">
              Upload all
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {pending.map((item) => (
              <ImagePreview
                key={item.id}
                src={item.previewUrl}
                alt={item.file.name}
                progress={item.progress}
                status={item.status}
                error={item.error}
                onRemove={() => {
                  URL.revokeObjectURL(item.previewUrl);
                  setPending((current) => current.filter((pendingItem) => pendingItem.id !== item.id));
                }}
                onUpload={() => void uploadPending(item)}
              />
            ))}
          </div>
        </div>
      )}
      {value.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="font-semibold text-charcoal">Property gallery</p>
            {existingPrimary && <p className="text-xs text-gray-500">Drag images to reorder</p>}
          </div>
          <ImageGallery
            images={value}
            onReorder={reorder}
            onPrimary={setPrimary}
            onRemove={removeExisting}
            onReplace={replaceExisting}
            onImageUrl={(url, width, height) => getListingImageUrl(url, { width, height })}
          />
        </div>
      )}
    </div>
  );
}
