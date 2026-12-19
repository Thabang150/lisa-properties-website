'use client';
import { ListingImage, RemovedImage } from '@/lib/media/mediaTypes';
import ImagePreview from './ImagePreview';

interface ImageGalleryProps {
  images: ListingImage[];
  onReorder: (images: ListingImage[]) => void;
  onPrimary: (index: number) => void;
  onRemove: (image: ListingImage, index: number) => void;
  onReplace: (image: ListingImage, index: number) => void;
  onImageUrl: (url: string, width?: number, height?: number) => string;
}

export default function ImageGallery({
  images,
  onReorder,
  onPrimary,
  onRemove,
  onReplace,
  onImageUrl,
}: ImageGalleryProps) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
      {images.map((image, index) => (
        <div
          key={`${image.publicId || image.url}-${index}`}
          draggable
          onDragStart={(event) => event.dataTransfer.setData('text/plain', String(index))}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const from = Number(event.dataTransfer.getData('text/plain'));
            if (!Number.isInteger(from) || from === index) return;
            const reordered = [...images];
            const [moved] = reordered.splice(from, 1);
            reordered.splice(index, 0, moved);
            onReorder(reordered);
          }}
          className="cursor-move"
        >
          <ImagePreview
            src={onImageUrl(image.secureUrl || image.url, 420, 280)}
            alt={image.altText || `Property image ${index + 1}`}
            onRemove={() => onRemove(image, index)}
            onReplace={() => onReplace(image, index)}
          />
          <button
            type="button"
            onClick={() => onPrimary(index)}
            className={`mt-2 w-full rounded-lg px-3 py-2 text-xs font-semibold ${
              image.isPrimary ? 'bg-gold text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {image.isPrimary ? 'Primary image' : 'Set as primary'}
          </button>
        </div>
      ))}
    </div>
  );
}
