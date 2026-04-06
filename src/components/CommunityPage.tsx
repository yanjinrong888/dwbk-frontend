import React, { useState, useEffect, useCallback } from 'react';
import CreatePostForm from './CreatePostForm';
import PostCard from './PostCard';

interface Post {
  _id: string;
  title: string;
  content: string;
  author: {
    userId: string;
    username: string;
    nickname?: string;
    avatar?: string;
  };
  images: Array<{
    fileId: string;
    url: string;
    filename?: string;
    originalName?: string;
  }>;
  likes: number;
  likedBy: string[];
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

interface CommunityPageProps {
  apiUrl?: string;
}

const CommunityPage: React.FC<CommunityPageProps> = ({
  apiUrl = 'http://localhost:3000/api'
}) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // 获取当前用户ID
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setCurrentUserId(payload.id);
      } catch (e) {
        console.error('解析 token 失败:', e);
      }
    }
  }, []);

  // 获取帖子列表
  const fetchPosts = useCallback(async (pageNum: number = 1, append: boolean = false) => {
    if (isLoading) return;

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${apiUrl}/community/posts?page=${pageNum}&limit=10`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token') || ''}`
          }
        }
      );

      if (!response.ok) {
        throw new Error('获取帖子失败');
      }

      const data = await response.json();

      if (data.success) {
        if (append) {
          setPosts((prev) => [...prev, ...data.posts]);
        } else {
          setPosts(data.posts);
        }
        setHasMore(data.posts.length === 10);
      }
    } catch (err: any) {
      setError(err.message || '获取帖子失败');
    } finally {
      setIsLoading(false);
    }
  }, [apiUrl, isLoading]);

  // 初始加载
  useEffect(() => {
    fetchPosts(1, false);
  }, []);

  // 加载更多
  const loadMore = () => {
    if (!isLoading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchPosts(nextPage, true);
    }
  };

  // 发布成功回调
  const handlePostSuccess = () => {
    setShowCreateForm(false);
    setPage(1);
    fetchPosts(1, false);
  };

  // 删除帖子
  const handleDeletePost = async (postId: string) => {
    if (!confirm('确定要删除这条动态吗？')) return;

    try {
      const response = await fetch(`${apiUrl}/community/posts/${postId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`
        }
      });

      if (response.ok) {
        setPosts((prev) => prev.filter((p) => p._id !== postId));
      } else {
        const data = await response.json();
        alert(data.message || '删除失败');
      }
    } catch (error) {
      alert('删除失败，请重试');
    }
  };

  // 点赞回调
  const handleLike = (postId: string, liked: boolean) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post._id === postId) {
          return {
            ...post,
            likes: liked ? post.likes + 1 : Math.max(0, post.likes - 1),
            likedBy: liked
              ? [...post.likedBy, currentUserId]
              : post.likedBy.filter((id) => id !== currentUserId)
          };
        }
        return post;
      })
    );
  };

  return (
    <div className="community-page">
      {/* 页面头部 */}
      <div className="page-header">
        <h1>社区动态</h1>
        <button
          className="create-btn"
          onClick={() => setShowCreateForm(true)}
        >
          <span className="btn-icon">✏️</span>
          发布动态
        </button>
      </div>

      {/* 发布表单弹窗 */}
      {showCreateForm && (
        <div className="modal-overlay" onClick={() => setShowCreateForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <CreatePostForm
              onSuccess={handlePostSuccess}
              onCancel={() => setShowCreateForm(false)}
              apiUrl={apiUrl}
            />
          </div>
        </div>
      )}

      {/* 错误提示 */}
      {error && (
        <div className="error-banner">
          {error}
          <button onClick={() => fetchPosts(1, false)}>重试</button>
        </div>
      )}

      {/* 帖子列表 */}
      <div className="posts-container">
        {posts.length === 0 && !isLoading ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <p>还没有动态，来发布第一条吧！</p>
          </div>
        ) : (
          <>
            {posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                currentUserId={currentUserId}
                apiUrl={apiUrl}
                onLike={handleLike}
                onDelete={handleDeletePost}
              />
            ))}

            {/* 加载更多 */}
            {hasMore && (
              <div className="load-more">
                <button
                  onClick={loadMore}
                  disabled={isLoading}
                  className="load-more-btn"
                >
                  {isLoading ? '加载中...' : '加载更多'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <style>{`
        .community-page {
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
        }

        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
          padding: 0 4px;
        }

        .page-header h1 {
          font-size: 24px;
          font-weight: 700;
          color: #333;
          margin: 0;
        }

        .create-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 20px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 24px;
          font-size: 15px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s;
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        }

        .create-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
        }

        .btn-icon {
          font-size: 18px;
        }

        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.6);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 20px;
          backdrop-filter: blur(4px);
        }

        .modal-content {
          max-height: 90vh;
          overflow-y: auto;
          animation: slideUp 0.3s ease;
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .error-banner {
          background: #fff2f0;
          border: 1px solid #ffccc7;
          color: #ff4d4f;
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .error-banner button {
          background: #ff4d4f;
          color: white;
          border: none;
          padding: 6px 12px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 13px;
        }

        .posts-container {
          min-height: 200px;
        }

        .empty-state {
          text-align: center;
          padding: 60px 20px;
          color: #999;
        }

        .empty-icon {
          font-size: 64px;
          margin-bottom: 16px;
        }

        .empty-state p {
          font-size: 16px;
          margin: 0;
        }

        .load-more {
          text-align: center;
          padding: 20px;
        }

        .load-more-btn {
          padding: 12px 32px;
          background: white;
          border: 1px solid #e0e0e0;
          border-radius: 24px;
          font-size: 14px;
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

export default CommunityPage;
