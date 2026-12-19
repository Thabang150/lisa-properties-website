'use client';
import { useEffect, useRef, useState } from 'react';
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
  const replacementTargetRef = useRef<ListingImage | null>(null);
  const maxImages = 10;
  const maxFileSizeBytes = 5 * 1024 * 1024;
  const imagesRef = useRef(value);

  useEffect(() => {
    imagesRef.current = value;
  }, [value]);

  const updateImages = (update: (images: ListingImage[]) => ListingImage[]) => {
    const next = update(imagesRef.current);
    imagesRef.current = next;
    onChange(next);
  };

  useEffect(() => {
    onPendingChange?.(pending.length > 0);
  }, [pending, onPendingChange]);

  useEffect(() => {
    onRemovedImagesChange(removed);
  }, [removed, onRemovedImagesChange]);

  useEffect(() => () => {
    pending.forEach((image) => URL.revokeObjectURL(image.previewUrl));
  }, []);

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
    const validFiles = validateFiles(files);
    const availableSlots = replacement
      ? 1
      : Math.max(0, maxImages - imagesRef.current.length - pending.filter((image) => !image.replacement).length);
    const valid = validFiles.slice(0, availableSlots);
    if (validFiles.length < files.length || validFiles.length > availableSlots) {
      setConfigurationError('Some images were skipped because of the file type, size, or maximum image limit.');
    } else {
      setConfigurationError('');
    }
    const additions = valid.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      progress: 0,
      status: 'pending' as const,
      replacement,
    }));
    setPending((current) => [...current, ...additions]);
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

      const replacement = pendingImage.replacement;
      const replacedAssets: RemovedImage[] = [];
      updateImages((currentImages) => {
        const existing = [...currentImages];
        let finalImages: ListingImage[];
        if (replacement) {
          const replacementIndex = existing.findIndex((image) =>
            (replacement.publicId && image.publicId === replacement.publicId) ||
            image.url === replacement.url
          );
          if (replacementIndex >= 0) {
            const previous = existing[replacementIndex];
            replacedAssets.push({
              publicId: previous.publicId,
              url: previous.url,
              secureUrl: previous.secureUrl,
              provider: previous.provider,
            });
            existing.splice(replacementIndex, 1, {
              ...uploaded,
              isPrimary: previous.isPrimary,
              position: previous.position,
            });
          } else {
            existing.push({ ...uploaded, position: existing.length });
          }
          finalImages = existing;
        } else {
          const shouldBePrimary = !existing.some((image) => image.isPrimary);
          finalImages = [
            ...existing,
            {
              ...uploaded,
              isPrimary: shouldBePrimary,
              position: existing.length,
            },
          ];
        }

        const hasPrimary = finalImages.some((image) => image.isPrimary);
        return finalImages.map((image, position) => ({
          ...image,
          position,
          isPrimary: image.isPrimary || (!hasPrimary && position === 0),
        }));
      });
      if (replacedAssets.length) {
        const replacedImage = replacedAssets[0];
        setRemoved((current) => [
          ...current.filter((image) =>
            image.publicId !== replacedImage.publicId &&
            image.url !== replacedImage.url
          ),
          replacedImage,
        ]);
      }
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
      .filter((image) => image.status === 'pending' || image.status === 'error')
      .forEach((image) => void uploadPending(image));
  };

  const reorder = (images: ListingImage[]) => {
    const ordered = images.map((image, position) => ({ ...image, position }));
    updateImages(() => ordered);
  };

  const setPrimary = (index: number) => {
    updateImages((current) => current.map((image, position) => ({
      ...image,
      position,
      isPrimary: position === index,
    })));
  };

  const removeExisting = (image: ListingImage, _index: number) => {
    const currentImages = imagesRef.current;
    const index = currentImages.findIndex((item) =>
      (image.publicId && item.publicId === image.publicId) || item.url === image.url
    );
    if (index < 0) return;
    const remaining = currentImages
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
    updateImages(() => remaining);
  };

  const replaceExisting = (image: ListingImage) => {
    replacementTargetRef.current = image;
    replacementInputRef.current?.click();
  };

  const handleReplacementFiles = (files: FileList | null) => {
    const target = replacementTargetRef.current;
    if (!files?.length || !target) return;
    addPending(Array.from(files).slice(0, 1), target);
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
            {value.length > 1 && <p className="text-xs text-gray-500">Drag images to reorder</p>}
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
