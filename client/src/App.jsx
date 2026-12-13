import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import Explore from './pages/Explore';
import Category from './pages/Category';
import Detail from './pages/Detail';
import Login from './pages/Login';
import Tracker from './pages/Tracker';
import Interests from './pages/Interests';
import Submit from './pages/Submit';
import Admin from './pages/Admin';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Explore />} />
        <Route path="/browse" element={<Navigate to="/browse/conference" replace />} />
        <Route path="/browse/:type" element={<Category />} />
        <Route path="/opportunity/:id" element={<Detail />} />
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/tracker" element={<Tracker />} />
          <Route path="/interests" element={<Interests />} />
          <Route path="/submit" element={<Submit />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<Admin />} />
          </Route>
        </Route>
        <Route path="*" element={<div className="msg">Page not found</div>} />
      </Route>
    </Routes>
  );
}