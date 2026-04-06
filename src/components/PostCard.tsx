import React, { useState } from 'react';
import ImageGrid from './ImageGrid';
import CommentList from './CommentList';

interface Author {
  userId: string;
  username: string;
  nickname?: string;
  avatar?: string;
}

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

interface Post {
  _id: string;
  title: string;
  content: string;
  author: Author;
  images: ImageItem[];
  likes: number;
  likedBy: string[];
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

interface PostCardProps {
  post: Post;
  currentUserId?: string;
  apiUrl?: string;
  onLike?: (postId: string, liked: boolean) => void;
  onComment?: (postId: string) => void;
  onDelete?: (postId: string) => void;
}

const PostCard: React.FC<PostCardProps> = ({
  post,
  currentUserId,
  apiUrl = 'http://localhost:3000/api',
  onLike,
  onComment: _onComment,
  onDelete
}) => {
  const [isLiked, setIsLiked] = useState(
    post.likedBy?.includes(currentUserId || '') || false
  );
  const [likesCount, setLikesCount] = useState(post.likes);
  const [isLiking, setIsLiking] = useState(false);
  const [showFullContent, setShowFullContent] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentCount, setCommentCount] = useState(post.commentCount);

  // 格式化时间
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return date.toLocaleDateString('zh-CN');
  };

  // 处理点赞
  const handleLike = async () => {
    if (isLiking || !currentUserId) return;

    setIsLiking(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${apiUrl}/community/posts/${post._id}/like`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setIsLiked(data.liked);
        setLikesCount(data.likes);
        onLike?.(post._id, data.liked);
      }
    } catch (error) {
      console.error('点赞失败:', error);
    } finally {
      setIsLiking(false);
    }
  };

  // 截断内容
  const truncateContent = (content: string, maxLength: number = 150) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  const shouldTruncate = post.content.length > 150;
  const displayContent = showFullContent
    ? post.content
    : truncateContent(post.content);

  return (
    <div className="post-card">
      {/* 作者信息 */}
      <div className="post-header">
        <div className="author-avatar">
          {post.author.avatar ? (
            <img 
              src={post.author.avatar.startsWith('http') ? post.author.avatar : `http://localhost:3000${post.author.avatar}`} 
              alt={post.author.nickname || post.author.username} 
            />
          ) : (
            <div className="avatar-placeholder">
              {(post.author.nickname || post.author.username).charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="author-info">
          <div className="author-name">
            {post.author.nickname || post.author.username}
          </div>
          <div className="post-time">{formatTime(post.createdAt)}</div>
        </div>
        {currentUserId === post.author.userId && (
          <button
            className="delete-btn"
            onClick={() => onDelete?.(post._id)}
            title="删除"
          >
            🗑️
          </button>
        )}
      </div>

      {/* 帖子内容 */}
      <div className="post-content">
        <h3 className="post-title">{post.title}</h3>
        <p className="post-text">
          {displayContent}
          {shouldTruncate && (
            <button
              className="expand-btn"
              onClick={() => setShowFullContent(!showFullContent)}
            >
              {showFullContent ? '收起' : '展开'}
            </button>
          )}
        </p>
      </div>

      {/* 图片网格 */}
      {post.images && post.images.length > 0 && (
        <ImageGrid images={post.images} apiUrl={apiUrl} />
      )}

      {/* 操作栏 */}
      <div className="post-actions">
        <button
          className={`action-btn ${isLiked ? 'liked' : ''}`}
          onClick={handleLike}
          disabled={isLiking || !currentUserId}
        >
          <span className="action-icon">{isLiked ? '❤️' : '🤍'}</span>
          <span className="action-count">{likesCount}</span>
        </button>

        <button className="action-btn" onClick={() => setShowComments(!showComments)}>
          <span className="action-icon">💬</span>
          <span className="action-count">{commentCount}</span>
        </button>

        <button className="action-btn">
          <span className="action-icon">↗️</span>
          <span className="action-text">分享</span>
        </button>
      </div>

      {/* 评论区域 */}
      {showComments && (
        <CommentList
          postId={post._id}
          currentUserId={currentUserId}
          apiUrl={apiUrl}
          onCommentCountChange={setCommentCount}
        />
      )}

      <style>{`
        .post-card {
          background: white;
          border-radius: 16px;
          padding: 20px;
          margin-bottom: 16px;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
          transition: box-shadow 0.3s ease;
        }

        .post-card:hover {
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
        }

        .post-header {
          display: flex;
          align-items: center;
          margin-bottom: 18px;
        }

        .author-avatar {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          overflow: hidden;
          margin-right: 16px;
          flex-shrink: 0;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .author-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .avatar-placeholder {
          width: 100%;
          height: 100%;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          font-weight: bold;
        }

        .author-info {
          flex: 1;
        }

        .author-name {
          font-size: 17px;
          font-weight: 600;
          color: #333;
          margin-bottom: 4px;
        }

        .post-time {
          font-size: 14px;
          color: #999;
        }

        .delete-btn {
          background: none;
          border: none;
          font-size: 18px;
          cursor: pointer;
          padding: 8px;
          border-radius: 50%;
          transition: background 0.2s;
          opacity: 0.6;
        }

        .delete-btn:hover {
          background: #fff2f0;
          opacity: 1;
        }

        .post-content {
          margin-bottom: 12px;
        }

        .post-title {
          font-size: 18px;
          font-weight: 600;
          color: #333;
          margin: 0 0 8px 0;
          line-height: 1.4;
        }

        .post-text {
          font-size: 15px;
          color: #666;
          line-height: 1.6;
          margin: 0;
          white-space: pre-wrap;
        }

        .expand-btn {
          background: none;
          border: none;
          color: #667eea;
          font-size: 14px;
          cursor: pointer;
          padding: 0;
          margin-left: 4px;
        }

        .expand-btn:hover {
          text-decoration: underline;
        }

        .post-actions {
          display: flex;
          gap: 24px;
          padding-top: 16px;
          border-top: 1px solid #f0f0f0;
          margin-top: 16px;
        }

        .action-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          background: none;
          border: none;
          font-size: 14px;
          color: #666;
          cursor: pointer;
          padding: 8px 12px;
          border-radius: 8px;
          transition: all 0.2s;
        }

        .action-btn:hover:not(:disabled) {
          background: #f5f5f5;
        }

        .action-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .action-btn.liked {
          color: #ff4d4f;
        }

        .action-btn.liked:hover:not(:disabled) {
          background: #fff2f0;
        }

        .action-icon {
          font-size: 18px;
        }

        .action-count,
        .action-text {
          font-size: 14px;
        }
      `}</style>
    </div>
  );
};

export default PostCard;
