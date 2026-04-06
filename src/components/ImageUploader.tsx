import React, { useState, useRef, useCallback } from 'react';

interface ImageFile {
  id: string;
  file: File;
  preview: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  progress: number;
  error?: string;
  uploadedData?: any;
}

interface ImageUploaderProps {
  maxCount?: number;
  maxSize?: number; // MB
  onImagesChange?: (images: ImageFile[]) => void;
  onUploadComplete?: (uploadedImages: any[]) => void;
  apiUrl?: string;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({
  maxCount = 9,
  maxSize = 10,
  onImagesChange,
  onUploadComplete,
  apiUrl = 'http://localhost:3000/api'
}) => {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 生成唯一ID
  const generateId = () => Math.random().toString(36).substring(2, 9);

  // 验证文件
  const validateFile = (file: File): string | null => {
    // 检查文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return '只支持 JPG、PNG、GIF、WEBP 格式的图片';
    }

    // 检查文件大小
    if (file.size > maxSize * 1024 * 1024) {
      return `图片大小不能超过 ${maxSize}MB`;
    }

    return null;
  };

  // 创建图片预览
  const createPreview = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.readAsDataURL(file);
    });
  };

  // 添加图片
  const addImages = useCallback(async (files: FileList | null) => {
    if (!files) return;

    const newImages: ImageFile[] = [];
    const remainingSlots = maxCount - images.length;

    for (let i = 0; i < Math.min(files.length, remainingSlots); i++) {
      const file = files[i];
      const error = validateFile(file);

      if (error) {
        newImages.push({
          id: generateId(),
          file,
          preview: '',
          status: 'error',
          progress: 0,
          error
        });
      } else {
        const preview = await createPreview(file);
        newImages.push({
          id: generateId(),
          file,
          preview,
          status: 'pending',
          progress: 0
        });
      }
    }

    const updatedImages = [...images, ...newImages].slice(0, maxCount);
    setImages(updatedImages);
    onImagesChange?.(updatedImages);

    // 自动上传非错误的图片
    newImages.forEach((img) => {
      if (img.status === 'pending') {
        uploadImage(img.id);
      }
    });
  }, [images, maxCount, onImagesChange]);

  // 上传单张图片
  const uploadImage = async (imageId: string) => {
    const image = images.find((img) => img.id === imageId);
    if (!image || image.status === 'uploading') return;

    // 更新状态为上传中
    setImages((prev) =>
      prev.map((img) =>
        img.id === imageId ? { ...img, status: 'uploading', progress: 0 } : img
      )
    );

    try {
      const formData = new FormData();
      formData.append('image', image.file);

      const token = localStorage.getItem('token');
      const response = await fetch(`${apiUrl}/uploads/image`, {
        method: 'POST',
        headers: {
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '上传失败');
      }

      const data = await response.json();

      // 更新状态为成功
      setImages((prev) => {
        const updated = prev.map((img) =>
          img.id === imageId
            ? {
                ...img,
                status: 'success' as const,
                progress: 100,
                uploadedData: data.image
              }
            : img
        ) as ImageFile[];

        // 通知上传完成
        const uploadedImages = updated
          .filter((img) => img.status === 'success' && img.uploadedData)
          .map((img) => img.uploadedData);
        onUploadComplete?.(uploadedImages);
        onImagesChange?.(updated);

        return updated;
      });
    } catch (error: any) {
      // 更新状态为错误
      setImages((prev) =>
        prev.map((img) =>
          img.id === imageId
            ? { ...img, status: 'error' as const, error: error.message }
            : img
        ) as ImageFile[]
      );
    }
  };

  // 删除图片
  const removeImage = (imageId: string) => {
    setImages((prev) => {
      const updated = prev.filter((img) => img.id !== imageId);
      onImagesChange?.(updated);

      // 通知上传完成（更新后的列表）
      const uploadedImages = updated
        .filter((img) => img.status === 'success' && img.uploadedData)
        .map((img) => img.uploadedData);
      onUploadComplete?.(uploadedImages);

      return updated;
    });
  };

  // 重试上传
  const retryUpload = (imageId: string) => {
    setImages((prev) =>
      prev.map((img) =>
        img.id === imageId ? { ...img, status: 'pending', error: undefined } : img
      )
    );
    uploadImage(imageId);
  };

  // 处理文件选择
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    addImages(e.target.files);
    e.target.value = ''; // 清空 input 以便可以重复选择相同文件
  };

  // 处理拖拽事件
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addImages(e.dataTransfer.files);
  };

  // 触发文件选择
  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="image-uploader">
      {/* 隐藏的文件输入 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        multiple
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />

      {/* 图片网格 */}
      <div
        className={`image-grid ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* 已选择的图片 */}
        {images.map((image) => (
          <div key={image.id} className="image-item">
            <img src={image.preview} alt="预览" className="image-preview" />

            {/* 上传进度遮罩 */}
            {image.status === 'uploading' && (
              <div className="upload-overlay">
                <div className="progress-ring">
                  <svg viewBox="0 0 36 36">
                    <path
                      className="progress-ring-bg"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="progress-ring-fill"
                      strokeDasharray={`${image.progress}, 100`}
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <span className="progress-text">{image.progress}%</span>
                </div>
              </div>
            )}

            {/* 错误状态 */}
            {image.status === 'error' && (
              <div className="error-overlay">
                <span className="error-icon">⚠️</span>
                <span className="error-text">{image.error}</span>
                <button
                  className="retry-btn"
                  onClick={() => retryUpload(image.id)}
                >
                  重试
                </button>
              </div>
            )}

            {/* 删除按钮 */}
            <button
              className="delete-btn"
              onClick={() => removeImage(image.id)}
              disabled={image.status === 'uploading'}
            >
              ×
            </button>

            {/* 成功标记 */}
            {image.status === 'success' && (
              <div className="success-badge">✓</div>
            )}
          </div>
        ))}

        {/* 添加图片按钮 */}
        {images.length < maxCount && (
          <div className="add-image-btn" onClick={triggerFileSelect}>
            <span className="add-icon">+</span>
            <span className="add-text">
              {images.length === 0 ? '添加图片' : `${images.length}/${maxCount}`}
            </span>
          </div>
        )}
      </div>

      {/* 提示文字 */}
      <div className="uploader-tips">
        <p>支持 JPG、PNG、GIF、WEBP 格式，单张不超过 {maxSize}MB</p>
        <p>最多可上传 {maxCount} 张图片</p>
      </div>

      <style>{`
        .image-uploader {
          width: 100%;
        }

        .image-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          padding: 12px;
          background: #f5f5f5;
          border-radius: 12px;
          border: 2px dashed transparent;
          transition: all 0.3s ease;
        }

        .image-grid.dragging {
          border-color: #667eea;
          background: #f0f4ff;
        }

        .image-item {
          position: relative;
          aspect-ratio: 1;
          border-radius: 8px;
          overflow: hidden;
          background: #e0e0e0;
        }

        .image-preview {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .upload-overlay,
        .error-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.6);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .progress-ring {
          position: relative;
          width: 50px;
          height: 50px;
        }

        .progress-ring svg {
          transform: rotate(-90deg);
          width: 100%;
          height: 100%;
        }

        .progress-ring-bg {
          fill: none;
          stroke: rgba(255, 255, 255, 0.3);
          stroke-width: 3;
        }

        .progress-ring-fill {
          fill: none;
          stroke: #667eea;
          stroke-width: 3;
          stroke-linecap: round;
          transition: stroke-dasharray 0.3s ease;
        }

        .progress-text {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          font-size: 12px;
          font-weight: bold;
        }

        .error-icon {
          font-size: 24px;
          margin-bottom: 4px;
        }

        .error-text {
          font-size: 10px;
          text-align: center;
          padding: 0 8px;
          margin-bottom: 8px;
        }

        .retry-btn {
          padding: 4px 12px;
          background: #667eea;
          color: white;
          border: none;
          border-radius: 4px;
          font-size: 12px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .retry-btn:hover {
          background: #5a6fd6;
        }

        .delete-btn {
          position: absolute;
          top: 4px;
          right: 4px;
          width: 24px;
          height: 24px;
          background: rgba(0, 0, 0, 0.5);
          color: white;
          border: none;
          border-radius: 50%;
          font-size: 16px;
          line-height: 1;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s;
        }

        .delete-btn:hover:not(:disabled) {
          background: rgba(255, 0, 0, 0.8);
        }

        .delete-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .success-badge {
          position: absolute;
          bottom: 4px;
          right: 4px;
          width: 20px;
          height: 20px;
          background: #52c41a;
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
        }

        .add-image-btn {
          aspect-ratio: 1;
          border: 2px dashed #d9d9d9;
          border-radius: 8px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.3s ease;
          background: #fafafa;
        }

        .add-image-btn:hover {
          border-color: #667eea;
          background: #f0f4ff;
        }

        .add-icon {
          font-size: 32px;
          color: #999;
          line-height: 1;
          margin-bottom: 4px;
        }

        .add-text {
          font-size: 12px;
          color: #666;
        }

        .uploader-tips {
          margin-top: 8px;
          padding: 0 12px;
        }

        .uploader-tips p {
          margin: 0;
          font-size: 12px;
          color: #999;
          line-height: 1.5;
        }
      `}</style>
    </div>
  );
};

export default ImageUploader;
