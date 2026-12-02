import type { ReactNode } from 'react';

type Tone = 'accent' | 'neutral' | 'outline';

export function Tag({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`tag tag-${tone}`}>{children}</span>;
}
