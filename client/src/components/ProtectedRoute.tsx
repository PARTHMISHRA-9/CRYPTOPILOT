import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          {/* Custom Spinner */}
          <div className="h-12 w-12 animate-spin rounded-full border-t-2 border-r-2 border-indigo-500"></div>
          <p className="text-sm font-medium text-text-secondary animate-pulse">Initializing connection...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};
