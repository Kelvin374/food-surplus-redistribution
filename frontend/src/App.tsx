
import { useState } from 'react';

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';

import DonorDashboard from './pages/dashboard/DonorDashboard';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Profile from './pages/profile/Profile';
import OrganizationPage from './pages/profile/Organization';
import ReceiverBrowse from './pages/receiver/ReceiverBrowse';
import ListingDetails from './pages/receiver/ListingDetails';

import MyListings from './pages/listings/MyListings';
import CreateListing from './pages/listings/CreateListing';
import EditListing from './pages/listings/EditListing';

import { useAuth } from './context/AuthContext';

import './App.css';

function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="app-loading">
        Loading your workspace...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function AppLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const closeMobileNav = () => setMobileNavOpen(false);

  return (
    <div className="app-layout">
      {mobileNavOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Close navigation menu"
          onClick={closeMobileNav}
        />
      )}

      <Sidebar
        isOpen={mobileNavOpen}
        onClose={closeMobileNav}
      />

      <div className="main-area">
        <Topbar onMenuClick={() => setMobileNavOpen(true)} />

        <main className="main-content">
          <Routes>
            <Route
              path="/dashboard"
              element={<DonorDashboard />}
            />

            <Route
              path="/listings"
              element={<MyListings />}
            />

            <Route
              path="/listings/new"
              element={<CreateListing />}
            />

            <Route
              path="/listings/:id/edit"
              element={<EditListing />}
            />

            <Route
              path="/organization"
              element={<OrganizationPage />}
            />

            <Route
              path="/profile"
              element={<Profile />}
            />

            <Route
              path="*"
              element={<Navigate to="/dashboard" replace />}
            />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function AppContent() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="app-loading">
        Loading HarvestBridge...
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/browse" element={<ReceiverBrowse />} />
      <Route path="/browse/:id" element={<ListingDetails />} />

      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

