import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { isSupabaseConfigured } from './lib/supabase';
import Layout from './components/layout/Layout';
import LoginPage from './pages/auth/LoginPage';
import SetupPage from './pages/SetupPage';
import Dashboard from './pages/Dashboard';
import ProductsPage from './pages/products/ProductsPage';
import ProductFormPage from './pages/products/ProductFormPage';
import ProductDetailPage from './pages/products/ProductDetailPage';
import SuppliersPage from './pages/suppliers/SuppliersPage';
import CompetitorsPage from './pages/competitors/CompetitorsPage';
import CategoriesPage from './pages/categories/CategoriesPage';
import BrandsPage from './pages/brands/BrandsPage';
import TagsPage from './pages/tags/TagsPage';
import KeywordsPage from './pages/keywords/KeywordsPage';
import PlatformsPage from './pages/platforms/PlatformsPage';
import UsersPage from './pages/users/UsersPage';
import LogisticsPage from './pages/logistics/LogisticsPage';
import SourcingAgentsPage from './pages/sourcing-agents/SourcingAgentsPage';
import AttributesPage from './pages/attributes/AttributesPage';
import DirectoryPage from './pages/directory/DirectoryPage';
import Spinner from './components/ui/Spinner';

const PrivateRoute = ({ children, adminOnly = false }) => {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Spinner size="lg" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return children;
};

const AppRoutes = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Spinner size="lg" /></div>;
  if (!user) return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/new" element={<ProductFormPage />} />
        <Route path="products/:id" element={<ProductDetailPage />} />
        <Route path="products/:id/edit" element={<ProductFormPage />} />
        <Route path="suppliers" element={<SuppliersPage />} />
        <Route path="sourcing-agents" element={<SourcingAgentsPage />} />
        <Route path="competitors" element={<CompetitorsPage />} />
        <Route path="logistics" element={<LogisticsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="brands" element={<BrandsPage />} />
        <Route path="tags" element={<TagsPage />} />
        <Route path="keywords" element={<KeywordsPage />} />
        <Route path="platforms" element={<PlatformsPage />} />
        <Route path="attributes" element={<AttributesPage />} />
        <Route path="directory" element={<DirectoryPage />} />
        <Route path="users" element={<PrivateRoute adminOnly><UsersPage /></PrivateRoute>} />
      </Route>
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  // Show setup screen if Supabase credentials are not configured
  if (!isSupabaseConfigured) {
    return <SetupPage />;
  }

  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
