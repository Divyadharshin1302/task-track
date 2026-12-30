import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import ThemePicker from './components/ThemePicker.jsx';
import AuthPage from './pages/AuthPage.jsx';
import TasksPage from './pages/TasksPage.jsx';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <p className="center">Loading…</p>;

  return (
    <>
      <ThemePicker />
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <AuthPage key="login" mode="login" />} />
        <Route path="/register" element={user ? <Navigate to="/" /> : <AuthPage key="register" mode="register" />} />
        <Route path="/" element={user ? <TasksPage /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}
