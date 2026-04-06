import React, { useState } from 'react';
import ImageUploader from './ImageUploader';

interface CreatePostFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  apiUrl?: string;
}

const CreatePostForm: React.FC<CreatePostFormProps> = ({
  onSuccess,
  onCancel,
  apiUrl = 'http://localhost:3000/api'
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [uploadedImages, setUploadedImages] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // 处理图片上传完成
  const handleUploadComplete = (images: any[]) => {
    setUploadedImages(images);
  };

  // 提交表单
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // 验证
    if (!title.trim()) {
      setError('请输入标题');
      return;
    }

    if (!content.trim()) {
      setError('请输入内容');
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('请先登录');
        setIsSubmitting(false);
        return;
      }

      const response = await fetch(`${apiUrl}/community/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          images: uploadedImages.map((img) => ({
            fileId: img.fileId,
            filename: img.filename,
            originalName: img.originalName,
            size: img.size,
            mimeType: img.mimeType,
            url: img.url
          }))
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || '发布失败');
      }

      // 清空表单
      setTitle('');
      setContent('');
      setUploadedImages([]);

      // 通知成功
      onSuccess?.();
    } catch (err: any) {
      setError(err.message || '发布失败，请重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="create-post-form">
      <div className="form-header">
        <h2>发布动态</h2>
        {onCancel && (
          <button className="close-btn" onClick={onCancel}>
            ×
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        {/* 标题输入 */}
        <div className="form-group">
          <input
            type="text"
            placeholder="添加标题..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            className="title-input"
          />
          <span className="char-count">{title.length}/100</span>
        </div>

        {/* 内容输入 */}
        <div className="form-group">
          <textarea
            placeholder="分享你的想法..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={2000}
            rows={6}
            className="content-input"
          />
          <span className="char-count">{content.length}/2000</span>
        </div>

        {/* 图片上传 */}
        <div className="form-group">
          <label className="section-label">添加图片</label>
          <ImageUploader
            maxCount={9}
            maxSize={10}
            onUploadComplete={handleUploadComplete}
            apiUrl={apiUrl}
          />
        </div>

        {/* 错误提示 */}
        {error && <div className="error-message">{error}</div>}

        {/* 提交按钮 */}
        <div className="form-actions">
          {onCancel && (
            <button
              type="button"
              className="cancel-btn"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              取消
            </button>
          )}
          <button
            type="submit"
            className="submit-btn"
            disabled={isSubmitting || !title.trim() || !content.trim()}
          >
            {isSubmitting ? '发布中...' : '发布'}
          </button>
        </div>
      </form>

      <style>{`
        .create-post-form {
          background: white;
          border-radius: 16px;
          padding: 24px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
          max-width: 600px;
          width: 100%;
        }

        .form-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          padding-bottom: 16px;
          border-bottom: 1px solid #f0f0f0;
        }

        .form-header h2 {
          margin: 0;
          font-size: 20px;
          color: #333;
          font-weight: 600;
        }

        .close-btn {
          background: none;
          border: none;
          font-size: 24px;
          color: #999;
          cursor: pointer;
          padding: 0;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          transition: all 0.2s;
        }

        .close-btn:hover {
          background: #f5f5f5;
          color: #666;
        }

        .form-group {
          margin-bottom: 20px;
          position: relative;
        }

        .title-input {
          width: 100%;
          padding: 12px 16px;
          border: 1px solid #e0e0e0;
          border-radius: 12px;
          font-size: 16px;
          transition: all 0.3s;
          box-sizing: border-box;
        }

        .title-input:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        .content-input {
          width: 100%;
          padding: 12px 16px;
          border: 1px solid #e0e0e0;
          border-radius: 12px;
          font-size: 15px;
          line-height: 1.6;
          resize: vertical;
          min-height: 120px;
          transition: all 0.3s;
          box-sizing: border-box;
          font-family: inherit;
        }

        .content-input:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        .char-count {
          position: absolute;
          bottom: 8px;
          right: 12px;
          font-size: 12px;
          color: #999;
        }

        .section-label {
          display: block;
          margin-bottom: 8px;
          font-size: 14px;
          color: #666;
          font-weight: 500;
        }

        .error-message {
          background: #fff2f0;
          border: 1px solid #ffccc7;
          color: #ff4d4f;
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 16px;
          font-size: 14px;
        }

        .form-actions {
          display: flex;
          gap: 12px;
          justify-content: flex-end;
          padding-top: 16px;
          border-top: 1px solid #f0f0f0;
        }

        .cancel-btn {
          padding: 12px 24px;
          border: 1px solid #d9d9d9;
          background: white;
          border-radius: 8px;
          font-size: 15px;
          color: #666;
          cursor: pointer;
          transition: all 0.3s;
        }

        .cancel-btn:hover:not(:disabled) {
          border-color: #667eea;
          color: #667eea;
        }

        .submit-btn {
          padding: 12px 32px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 15px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s;
        }

        .submit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }

        .submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }
      `}</style>
    </div>
  );
};

export default CreatePostForm;
