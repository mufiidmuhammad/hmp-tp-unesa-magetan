import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from './components/PublicLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/public/HomePage';
import { ProfilePage } from './pages/public/ProfilePage';
import { OfficersPage } from './pages/public/OfficersPage';
import { ArticlesPage } from './pages/public/ArticlesPage';
import { ArticleDetailPage } from './pages/public/ArticleDetailPage';
import { ProgramsPage } from './pages/public/ProgramsPage';
import { AgendasPage } from './pages/public/AgendasPage';
import { GalleryPage } from './pages/public/GalleryPage';
import { AspirationPage } from './pages/public/AspirationPage';
import { LoginPage } from './pages/admin/LoginPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { DashboardPage } from './pages/admin/DashboardPage';
import { OfficersAdminPage } from './pages/admin/OfficersAdminPage';
import { ArticlesAdminPage } from './pages/admin/ArticlesAdminPage';
import { ProgramsAdminPage } from './pages/admin/ProgramsAdminPage';
import { AgendasAdminPage } from './pages/admin/AgendasAdminPage';
import { GalleryAdminPage } from './pages/admin/GalleryAdminPage';
import { ArchivesAdminPage } from './pages/admin/ArchivesAdminPage';
import { ProfileSettingsAdminPage } from './pages/admin/ProfileSettingsAdminPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';

export function App() {
  return (
    <Routes>
      {/* Sistem 1: Public Website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/profil" element={<ProfilePage />} />
        <Route path="/fungsionaris" element={<OfficersPage />} />
        <Route path="/berita" element={<ArticlesPage />} />
        <Route path="/berita/:slug" element={<ArticleDetailPage />} />
        <Route path="/program" element={<ProgramsPage />} />
        <Route path="/agenda" element={<AgendasPage />} />
        <Route path="/galeri" element={<GalleryPage />} />
        <Route path="/aspirasi" element={<AspirationPage />} />
      </Route>

      {/* Sistem 2: HMP Management Center */}
      <Route path="/admin/login" element={<LoginPage />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route
          path="fungsionaris"
          element={
            <ProtectedRoute requiredPermission="officers.manage">
              <OfficersAdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="berita"
          element={
            <ProtectedRoute requiredPermission="articles.manage">
              <ArticlesAdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="program"
          element={
            <ProtectedRoute requiredPermission="programs.manage">
              <ProgramsAdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="agenda"
          element={
            <ProtectedRoute requiredPermission="agendas.manage">
              <AgendasAdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="galeri"
          element={
            <ProtectedRoute requiredPermission="galleries.manage">
              <GalleryAdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="arsip"
          element={
            <ProtectedRoute requiredPermission="archives.read_internal">
              <ArchivesAdminPage />
            </ProtectedRoute>
          }
        />
        <Route path="pengaturan" element={<ProfileSettingsAdminPage />} />
        <Route
          path="kelola-admin"
          element={
            <ProtectedRoute requiredPermission="admins.manage">
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
