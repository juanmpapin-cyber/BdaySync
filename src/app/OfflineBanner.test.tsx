import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { copy } from '../copy/es';
import { OfflineBanner } from './OfflineBanner';

function goOffline(offline: boolean): void {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(!offline);
  act(() => { window.dispatchEvent(new Event(offline ? 'offline' : 'online')); });
}

describe('aviso de sin conexión', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('aparece al perder la red y desaparece al volver', () => {
    render(<OfflineBanner />);
    expect(screen.queryByText(copy.connection.offline)).not.toBeInTheDocument();

    goOffline(true);
    expect(screen.getByText(copy.connection.offline)).toBeInTheDocument();

    goOffline(false);
    expect(screen.queryByText(copy.connection.offline)).not.toBeInTheDocument();
  });
});
