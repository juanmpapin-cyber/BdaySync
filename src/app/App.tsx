import { copy } from '../copy/es';
import { useAuthStore } from '../store/authStore';
import { Login } from './Login';
import { OfflineBanner } from './OfflineBanner';
import { Toast } from './Toast';
import { UpdateBanner } from './UpdateBanner';

export function App() {
  const authStatus = useAuthStore((s) => s.status);

  if (authStatus === 'loading') {
    return (
      <div className="app-main">
        <p className="text-muted">{copy.login.loading}</p>
      </div>
    );
  }
  if (authStatus === 'signedOut') return <Login />;

  return (
    <>
      <OfflineBanner />
      <div className="app-main" />
      <Toast />
      <UpdateBanner />
    </>
  );
}
