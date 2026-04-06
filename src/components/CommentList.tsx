import React, { useState, useEffect, useCallback } from 'react';

interface Author {
  userId: string;
  username: string;
  nickname?: string;
  avatar?: string;
}

interface Comment {
  _id: string;
  postId: string;
  author: Author;
  content: string;
  parentId?: string | null;
  likes: number;
  createdAt: string;
  updatedAt: string;
}

interface CommentListProps {
  postId: string;
  currentUserId?: string;
  apiUrl?: string;
  onCommentCountChange?: (count: number) => void;
}

const CommentList: React.FC<CommentListProps> = ({
  postId,
  currentUserId,
  apiUrl = 'http://localhost:3000/api',
  onCommentCountChange
}) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // 获取评论列表
  const fetchComments = useCallback(async (pageNum: number = 1, append: boolean = false) => {
    if (isLoading) return;

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${apiUrl}/community/comments?postId=${postId}&page=${pageNum}&limit=20`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token') || ''}`
          }
        }
      );

      if (!response.ok) {
        throw new Error('获取评论失败');
      }

      const data = await response.json();

      if (data.success) {
        // 处理评论数据，确保头像与发送用户的最新头像保持一致
        const processedComments = data.comments.map((comment: any) => {
          // 确保 author 字段存在
          if (!comment.author) {
            comment.author = {
              username: '未知用户',
              nickname: '未知用户',
              avatar: '👤'
            };
          }
          // 确保头像URL格式正确
          if (comment.author.avatar && !comment.author.avatar.startsWith('http')) {
            comment.author.avatar = `http://localhost:3000${comment.author.avatar}`;
          }
          return comment;
        });
        
        if (append) {
          setComments((prev) => [...prev, ...processedComments]);
        } else {
          setComments(processedComments);
        }
        setHasMore(data.comments.length === 20);
        onCommentCountChange?.(data.pagination?.total || data.comments.length);
      }
    } catch (err: any) {
      setError(err.message || '获取评论失败');
    } finally {
      setIsLoading(false);
    }
  }, [apiUrl, postId, isLoading, onCommentCountChange]);

  // 初始加载
  useEffect(() => {
    fetchComments(1, false);
  }, [fetchComments]);

  // 加载更多
  const loadMore = () => {
    if (!isLoading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchComments(nextPage, true);
    }
  };

  // 提交评论
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !currentUserId || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`${apiUrl}/community/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`
        },
        body: JSON.stringify({
          postId,
          content: newComment.trim(),
          parentId: replyTo?._id || null
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setComments((prev) => [data.comment, ...prev]);
          setNewComment('');
          setReplyTo(null);
          onCommentCountChange?.(comments.length + 1);
        }
      } else {
        const data = await response.json();
        alert(data.message || '评论失败');
      }
    } catch (error) {
      alert('评论失败，请重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 点赞评论
  const handleLike = async (commentId: string) => {
    if (!currentUserId) return;

    try {
      const response = await fetch(`${apiUrl}/community/comments/${commentId}/like`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setComments((prev) =>
            prev.map((comment) =>
              comment._id === commentId
                ? { ...comment, likes: data.likes }
                : comment
            )
          );
        }
      }
    } catch (error) {
      console.error('点赞失败:', error);
    }
  };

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

  // 获取显示名称
  const getDisplayName = (author: Author) => {
    return author.nickname || author.username;
  };

  // 获取头像显示
  const getAvatarDisplay = (author: Author) => {
    if (author.avatar) {
      return (
        <img
          src={author.avatar.startsWith('http') ? author.avatar : `http://localhost:3000${author.avatar}`}
          alt={getDisplayName(author)}
          className="comment-avatar-img"
        />
      );
    }
    return (
      <div className="comment-avatar-placeholder">
        {getDisplayName(author).charAt(0).toUpperCase()}
      </div>
    );
  };

  return (
    <div className="comment-section">
      {/* 评论输入框 */}
      {currentUserId && (
        <form className="comment-form" onSubmit={handleSubmit}>
          {replyTo && (
            <div className="reply-indicator">
              <span>回复 @{getDisplayName(replyTo.author)}</span>
              <button type="button" onClick={() => setReplyTo(null)}>取消</button>
            </div>
          )}
          <div className="comment-input-wrapper">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={replyTo ? `回复 ${getDisplayName(replyTo.author)}...` : '写下你的评论...'}
              rows={3}
              disabled={isSubmitting}
            />
            <button
              type="submit"
              disabled={!newComment.trim() || isSubmitting}
              className="submit-btn"
            >
              {isSubmitting ? '发送中...' : '发送'}
            </button>
          </div>
        </form>
      )}

      {/* 错误提示 */}
      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => fetchComments(1, false)}>重试</button>
        </div>
      )}

      {/* 评论列表 */}
      <div className="comments-list">
        {comments.length === 0 && !isLoading ? (
          <div className="empty-comments">
            <span className="empty-icon">💬</span>
            <p>暂无评论，来发表第一条评论吧！</p>
          </div>
        ) : (
          <>
            {comments.map((comment) => (
              <div key={comment._id} className="comment-item">
                <div className="comment-avatar">
                  {getAvatarDisplay(comment.author)}
                </div>
                <div className="comment-content">
                  <div className="comment-header">
                    <span className="comment-author">
                      {getDisplayName(comment.author)}
                    </span>
                    <span className="comment-time">
                      {formatTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="comment-text">{comment.content}</p>
                  <div className="comment-actions">
                    <button
                      className="action-btn"
                      onClick={() => handleLike(comment._id)}
                      disabled={!currentUserId}
                    >
                      <span className="action-icon">👍</span>
                      <span className="action-count">{comment.likes}</span>
                    </button>
                    <button
                      className="action-btn"
                      onClick={() => setReplyTo(comment)}
                      disabled={!currentUserId}
                    >
                      <span className="action-icon">↩️</span>
                      <span>回复</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {/* 加载更多 */}
            {hasMore && (
              <div className="load-more-comments">
                <button
                  onClick={loadMore}
                  disabled={isLoading}
                  className="load-more-btn"
                >
                  {isLoading ? '加载中...' : '加载更多评论'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <style>{`
        .comment-section {
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid #f0f0f0;
        }

        .comment-form {
          margin-bottom: 20px;
        }

        .reply-indicator {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 12px;
          background: #f0f4ff;
          border-radius: 8px 8px 0 0;
          font-size: 13px;
          color: #667eea;
        }

        .reply-indicator button {
          background: none;
          border: none;
          color: #999;
          cursor: pointer;
          font-size: 12px;
        }

        .reply-indicator button:hover {
          color: #667eea;
        }

        .comment-input-wrapper {
          display: flex;
          gap: 12px;
          align-items: flex-end;
        }

        .comment-input-wrapper textarea {
          flex: 1;
          padding: 12px 16px;
          border: 1px solid #e0e0e0;
          border-radius: 12px;
          font-size: 14px;
          resize: vertical;
          min-height: 80px;
          font-family: inherit;
          transition: border-color 0.2s;
        }

        .comment-input-wrapper textarea:focus {
          outline: none;
          border-color: #667eea;
        }

        .comment-input-wrapper textarea:disabled {
          background: #f5f5f5;
          cursor: not-allowed;
        }

        .submit-btn {
          padding: 12px 24px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 24px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s;
          white-space: nowrap;
        }

        .submit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }

        .submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .error-message {
          background: #fff2f0;
          border: 1px solid #ffccc7;
          color: #ff4d4f;
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 14px;
        }

        .error-message button {
          background: #ff4d4f;
          color: white;
          border: none;
          padding: 6px 12px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        }

        .comments-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .empty-comments {
          text-align: center;
          padding: 40px 20px;
          color: #999;
        }

        .empty-icon {
          font-size: 48px;
          margin-bottom: 12px;
          display: block;
        }

        .empty-comments p {
          font-size: 14px;
          margin: 0;
        }

        .comment-item {
          display: flex;
          gap: 12px;
          padding: 12px 0;
        }

        .comment-avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          overflow: hidden;
          flex-shrink: 0;
        }

        .comment-avatar-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .comment-avatar-placeholder {
          width: 100%;
          height: 100%;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          font-weight: bold;
        }

        .comment-content {
          flex: 1;
        }

        .comment-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 6px;
        }

        .comment-author {
          font-size: 14px;
          font-weight: 600;
          color: #333;
        }

        .comment-time {
          font-size: 12px;
          color: #999;
        }

        .comment-text {
          font-size: 14px;
          color: #666;
          line-height: 1.6;
          margin: 0 0 8px 0;
          white-space: pre-wrap;
        }

        .comment-actions {
          display: flex;
          gap: 16px;
        }

        .action-btn {
          display: flex;
          align-items: center;
          gap: 4px;
          background: none;
          border: none;
          font-size: 13px;
          color: #999;
          cursor: pointer;
          padding: 4px 8px;
          border-radius: 4px;
          transition: all 0.2s;
        }

        .action-btn:hover:not(:disabled) {
          background: #f5f5f5;
          color: #667eea;
        }

        .action-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .action-icon {
          font-size: 14px;
        }

        .action-count {
          font-size: 13px;
        }

        .load-more-comments {
          text-align: center;
          padding: 16px;
        }

        .load-more-btn {
          padding: 10px 24px;
          background: white;
          border: 1px solid #e0e0e0;
          border-radius: 20px;
          font-size: 13px;
          color: #666;
          cursor: pointer;
          transition: all 0.3s;
        }

        .load-more-btn:hover:not(:disabled) {
          border-color: #667eea;
          color: #667eea;
          background: #f0f4ff;
        }

        .load-more-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default CommentList;
