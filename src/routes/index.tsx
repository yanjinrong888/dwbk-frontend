import { createBrowserRouter } from 'react-router-dom';
import App from '../App';

// 错误页面组件
const ErrorPage = () => {
  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      height: '80vh', 
      textAlign: 'center'
    }}>
      <h1 style={{ fontSize: '4rem', marginBottom: '1rem' }}>404</h1>
      <h2 style={{ fontSize: '2rem', marginBottom: '1rem', color: '#333' }}>页面未找到</h2>
      <p style={{ fontSize: '1.2rem', marginBottom: '2rem', color: '#666' }}>抱歉，您访问的页面不存在</p>
      <a 
        href="/" 
        style={{
          padding: '0.8rem 1.5rem',
          background: 'linear-gradient(135deg, #667eea, #764ba2)',
          color: 'white',
          textDecoration: 'none',
          borderRadius: '8px',
          fontSize: '1rem',
          fontWeight: '500',
          transition: 'all 0.3s ease'
        }}
      >
        返回首页
      </a>
    </div>
  );
};

// 定义路由配置
const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <ErrorPage />,
    // 移除所有子路由，因为我们使用App.tsx中的状态来管理页面显示
  },
  {
    path: '/home',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/explore',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/community',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/identify',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/login',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/my',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/search',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/filter-results',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/animal-detail/:id',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/category/:category',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/categories',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/knowledge-test',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/learning-progress',
    element: <App />,
    errorElement: <ErrorPage />
  },
  {
    path: '/habitat/:habitat',
    element: <App />,
    errorElement: <ErrorPage />
  }
]);

export default router;