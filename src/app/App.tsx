import { Navigate, Route, Routes } from 'react-router-dom';
import { copy } from '../copy/es';
import { useAuthStore } from '../store/authStore';
import { useSessionStore } from '../store/sessionStore';
import { Layout } from './Layout';
import { Login } from './Login';
import { NoAccess } from './NoAccess';
import { OfflineBanner } from './OfflineBanner';
import { Draw, Home, MyBirthdayDetail, MyBirthdays, People, Settings, Teams } from './screens';
import { Toast } from './Toast';
import { UpdateBanner } from './UpdateBanner';

function Loading() {
  return (
    <div className="app-main">
      <p className="text-muted">{copy.login.loading}</p>
    </div>
  );
}

export function App() {
  const authStatus = useAuthStore((s) => s.status);
  const role = useSessionStore((s) => s.role);

  if (authStatus === 'loading') return <Loading />;
  if (authStatus === 'signedOut') return <Login />;
  if (role === 'loading') return <Loading />;
  if (role === 'none') return <NoAccess />;

  const isAdmin = role === 'admin';
  const home = '/mis-cumpleanos';

  return (
    <>
      <OfflineBanner />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={isAdmin ? <Home /> : <Navigate to={home} replace />} />
          {isAdmin ? (
            <>
              <Route path="/personas" element={<People />} />
              <Route path="/equipos" element={<Teams />} />
              <Route path="/sorteo" element={<Draw />} />
              <Route path="/ajustes" element={<Settings />} />
            </>
          ) : null}
          <Route path="/mis-cumpleanos" element={<MyBirthdays />} />
          <Route path="/mis-cumpleanos/:celebrationId" element={<MyBirthdayDetail />} />
          <Route path="*" element={<Navigate to={isAdmin ? '/' : home} replace />} />
        </Route>
      </Routes>
      <Toast />
      <UpdateBanner />
    </>
  );
}
