import React, { useState } from 'react';

interface ImageItem {
  fileId: string;
  url: string;
  filename?: string;
  originalName?: string;
  dimensions?: {
    width: number;
    height: number;
  };
}

interface ImageGridProps {
  images: ImageItem[];
  apiUrl?: string;
  onImageClick?: (index: number) => void;
}

const ImageGrid: React.FC<ImageGridProps> = ({
  images,
  apiUrl = 'http://localhost:3000/api',
  onImageClick
}) => {
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());

  if (!images || images.length === 0) return null;

  const handleImageLoad = (fileId: string) => {
    setLoadedImages((prev) => new Set(prev).add(fileId));
  };

  const getImageUrl = (image: ImageItem) => {
    if (image.url.startsWith('http')) {
      return image.url;
    }
    return `${apiUrl}${image.url}`;
  };

  // 根据图片数量决定布局
  const renderGrid = () => {
    const count = images.length;

    // 1张图片
    if (count === 1) {
      return (
        <div className="image-grid-single" onClick={() => onImageClick?.(0)}>
          <img
            src={getImageUrl(images[0])}
            alt={images[0].originalName || '图片'}
            className={`grid-image ${loadedImages.has(images[0].fileId) ? 'loaded' : ''}`}
            onLoad={() => handleImageLoad(images[0].fileId)}
          />
          {!loadedImages.has(images[0].fileId) && <div className="image-skeleton" />}
        </div>
      );
    }

    // 2张图片
    if (count === 2) {
      return (
        <div className="image-grid-two">
          {images.map((image, index) => (
            <div
              key={image.fileId}
              className="grid-item"
              onClick={() => onImageClick?.(index)}
            >
              <img
                src={getImageUrl(image)}
                alt={image.originalName || '图片'}
                className={`grid-image ${loadedImages.has(image.fileId) ? 'loaded' : ''}`}
                onLoad={() => handleImageLoad(image.fileId)}
              />
              {!loadedImages.has(image.fileId) && <div className="image-skeleton" />}
            </div>
          ))}
        </div>
      );
    }

    // 3张图片
    if (count === 3) {
      return (
        <div className="image-grid-three">
          <div
            className="grid-item large"
            onClick={() => onImageClick?.(0)}
          >
            <img
              src={getImageUrl(images[0])}
              alt={images[0].originalName || '图片'}
              className={`grid-image ${loadedImages.has(images[0].fileId) ? 'loaded' : ''}`}
              onLoad={() => handleImageLoad(images[0].fileId)}
            />
            {!loadedImages.has(images[0].fileId) && <div className="image-skeleton" />}
          </div>
          <div className="grid-column">
            {images.slice(1).map((image, index) => (
              <div
                key={image.fileId}
                className="grid-item small"
                onClick={() => onImageClick?.(index + 1)}
              >
                <img
                  src={getImageUrl(image)}
                  alt={image.originalName || '图片'}
                  className={`grid-image ${loadedImages.has(image.fileId) ? 'loaded' : ''}`}
                  onLoad={() => handleImageLoad(image.fileId)}
                />
                {!loadedImages.has(image.fileId) && <div className="image-skeleton" />}
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 4张图片
    if (count === 4) {
      return (
        <div className="image-grid-four">
          {images.map((image, index) => (
            <div
              key={image.fileId}
              className="grid-item"
              onClick={() => onImageClick?.(index)}
            >
              <img
                src={getImageUrl(image)}
                alt={image.originalName || '图片'}
                className={`grid-image ${loadedImages.has(image.fileId) ? 'loaded' : ''}`}
                onLoad={() => handleImageLoad(image.fileId)}
              />
              {!loadedImages.has(image.fileId) && <div className="image-skeleton" />}
            </div>
          ))}
        </div>
      );
    }

    // 5-6张图片
    if (count <= 6) {
      return (
        <div className="image-grid-six">
          {images.map((image, index) => (
            <div
              key={image.fileId}
              className="grid-item"
              onClick={() => onImageClick?.(index)}
            >
              <img
                src={getImageUrl(image)}
                alt={image.originalName || '图片'}
                className={`grid-image ${loadedImages.has(image.fileId) ? 'loaded' : ''}`}
                onLoad={() => handleImageLoad(image.fileId)}
              />
              {!loadedImages.has(image.fileId) && <div className="image-skeleton" />}
            </div>
          ))}
        </div>
      );
    }

    // 7-9张图片
    return (
      <div className="image-grid-nine">
        {images.slice(0, 9).map((image, index) => (
          <div
            key={image.fileId}
            className="grid-item"
            onClick={() => onImageClick?.(index)}
          >
            <img
              src={getImageUrl(image)}
              alt={image.originalName || '图片'}
              className={`grid-image ${loadedImages.has(image.fileId) ? 'loaded' : ''}`}
              onLoad={() => handleImageLoad(image.fileId)}
            />
            {!loadedImages.has(image.fileId) && <div className="image-skeleton" />}
            {index === 8 && count > 9 && (
              <div className="more-overlay">+{count - 9}</div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="image-grid-container">
      {renderGrid()}

      <style>{`
        .image-grid-container {
          width: 100%;
          margin: 12px 0;
        }

        /* 单张图片 */
        .image-grid-single {
          width: 100%;
          max-height: 400px;
          border-radius: 12px;
          overflow: hidden;
          cursor: pointer;
          position: relative;
          background: #f5f5f5;
        }

        .image-grid-single .grid-image {
          width: 100%;
          height: 100%;
          object-fit: contain;
          opacity: 0;
          transition: opacity 0.3s ease;
        }

        .image-grid-single .grid-image.loaded {
          opacity: 1;
        }

        /* 两张图片 */
        .image-grid-two {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 4px;
          border-radius: 12px;
          overflow: hidden;
        }

        .image-grid-two .grid-item {
          aspect-ratio: 1;
          position: relative;
          background: #f5f5f5;
          cursor: pointer;
          overflow: hidden;
        }

        /* 三张图片 */
        .image-grid-three {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 4px;
          border-radius: 12px;
          overflow: hidden;
        }

        .image-grid-three .grid-item.large {
          aspect-ratio: 1;
          position: relative;
          background: #f5f5f5;
          cursor: pointer;
          overflow: hidden;
        }

        .image-grid-three .grid-column {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .image-grid-three .grid-item.small {
          flex: 1;
          position: relative;
          background: #f5f5f5;
          cursor: pointer;
          overflow: hidden;
        }

        /* 四张图片 */
        .image-grid-four {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 4px;
          border-radius: 12px;
          overflow: hidden;
        }

        .image-grid-four .grid-item {
          aspect-ratio: 1;
          position: relative;
          background: #f5f5f5;
          cursor: pointer;
          overflow: hidden;
        }

        /* 五到六张图片 */
        .image-grid-six {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 4px;
          border-radius: 12px;
          overflow: hidden;
        }

        .image-grid-six .grid-item {
          aspect-ratio: 1;
          position: relative;
          background: #f5f5f5;
          cursor: pointer;
          overflow: hidden;
        }

        /* 七到九张图片 */
        .image-grid-nine {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 4px;
          border-radius: 12px;
          overflow: hidden;
        }

        .image-grid-nine .grid-item {
          aspect-ratio: 1;
          position: relative;
          background: #f5f5f5;
          cursor: pointer;
          overflow: hidden;
        }

        /* 通用图片样式 */
        .grid-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          opacity: 0;
          transition: opacity 0.3s ease, transform 0.3s ease;
        }

        .grid-image.loaded {
          opacity: 1;
        }

        .grid-item:hover .grid-image.loaded {
          transform: scale(1.05);
        }

        /* 骨架屏 */
        .image-skeleton {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(
            90deg,
            #f0f0f0 25%,
            #e0e0e0 50%,
            #f0f0f0 75%
          );
          background-size: 200% 100%;
          animation: skeleton-loading 1.5s infinite;
        }

        @keyframes skeleton-loading {
          0% {
            background-position: 200% 0;
          }
          100% {
            background-position: -200% 0;
          }
        }

        /* 更多图片遮罩 */
        .more-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.6);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          font-weight: bold;
        }
      `}</style>
    </div>
  );
};

export default ImageGrid;
