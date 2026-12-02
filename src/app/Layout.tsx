import { Suspense, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { copy } from '../copy/es';
import { Confetti } from '../ui/Confetti';
import { Icon } from '../ui/Icon';
import { ErrorBoundary } from './ErrorBoundary';
import { Sidebar } from './Sidebar';

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app">
      {sidebarOpen ? (
        <div className="sidebar-backdrop" data-testid="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      ) : null}
      <Sidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} />
      <button
        type="button"
        className="icon-button sidebar-toggle"
        aria-expanded={sidebarOpen}
        aria-label={copy.nav.toggleSidebar}
        onClick={() => setSidebarOpen((o) => !o)}
      >
        <Icon name="menu" />
      </button>
      <main className="app-main">
        <ErrorBoundary>
          <Suspense fallback={null}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
        <img className="mascot" src="/capibara.svg" alt="" aria-hidden="true" />
      </main>
      <Confetti />
    </div>
  );
}
