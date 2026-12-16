import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AlertToastHost } from './components/AlertToast';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AlertQueueProvider } from './hooks/useAlertQueue';
import { SiteProvider } from './hooks/useSite';
import { SocketProvider } from './hooks/useSocket';
import { Dashboard } from './pages/Dashboard';
import { Entries } from './pages/Entries';
import { Login } from './pages/Login';

export function App(): JSX.Element {
  return (
    <SocketProvider>
      <SiteProvider>
        <AlertQueueProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                    <AlertToastHost />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/entries"
                element={
                  <ProtectedRoute>
                    <Entries />
                    <AlertToastHost />
                  </ProtectedRoute>
                }
              />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </AlertQueueProvider>
      </SiteProvider>
    </SocketProvider>
  );
}

export default App;
