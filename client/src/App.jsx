import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Explore from './pages/Explore';
import Detail from './pages/Detail';
import Login from './pages/Login';
import Tracker from './pages/Tracker';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Explore />} />
        <Route path="/opportunity/:id" element={<Detail />} />
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/tracker" element={<Tracker />} />
        </Route>
        <Route path="*" element={<div className="msg">Page not found</div>} />
      </Route>
    </Routes>
  );
}