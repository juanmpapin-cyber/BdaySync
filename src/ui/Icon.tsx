import {
  Cake, Check, ChevronDown, ChevronRight, Gift, Home, LogOut, Menu, Plus, Settings, Shuffle, Users,
  UsersRound, X, type LucideProps,
} from 'lucide-react';

const ICONS = {
  cake: Cake, gift: Gift, home: Home, users: Users, teams: UsersRound, shuffle: Shuffle,
  settings: Settings, logout: LogOut, plus: Plus, x: X, check: Check,
  'chevron-down': ChevronDown, 'chevron-right': ChevronRight, menu: Menu,
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, ...rest }: { name: IconName } & LucideProps) {
  const Glyph = ICONS[name];
  return <Glyph size={14} aria-hidden {...rest} />;
}
