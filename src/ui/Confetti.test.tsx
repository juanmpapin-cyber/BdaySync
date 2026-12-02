import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useUiStore } from '../store/uiStore';
import { Confetti } from './Confetti';

describe('Confetti', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useUiStore.setState({ confetti: 0 });
  });
  afterEach(() => vi.useRealTimers());

  it('no muestra nada hasta que se festeja', () => {
    const { container } = render(<Confetti />);
    expect(container.querySelector('.confetti')).toBeNull();
  });

  it('al festejar tira confeti decorativo y se va solo', () => {
    const { container } = render(<Confetti />);
    act(() => useUiStore.getState().celebrate());
    const layer = container.querySelector('.confetti');
    expect(layer).not.toBeNull();
    expect(layer?.getAttribute('aria-hidden')).toBe('true');
    expect(layer?.querySelectorAll('.confetti-piece').length).toBeGreaterThan(20);
    act(() => vi.advanceTimersByTime(4000));
    expect(container.querySelector('.confetti')).toBeNull();
  });
});
