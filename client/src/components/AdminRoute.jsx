import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Convenience check for the UI. The real security is requireAdmin on the server (401 and 403).
export default function AdminRoute() {
  const { user } = useAuth();
  return user && user.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />;
}