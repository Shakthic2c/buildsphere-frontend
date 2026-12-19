import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type AppTheme =
  | 'ocean-blue'
  | 'forest-green'
  | 'royal-purple'
  | 'sunset-orange'
  | 'minimal-light'
  | 'dark-mode'
  | 'midnight-blue'
  | 'crimson-ruby'
  | 'teal-lagoon'
  | 'amber-gold'
  | 'slate-indigo'
  | 'emerald-obsidian';

export type LayoutMode = 'saas-sidebar' | 'urban-grid' | 'rapido-flow' | 'mobile-dock';

export interface LayoutOption {
  id: LayoutMode;
  name: string;
  description: string;
}

export const BUILDSPHERE_LAYOUTS: LayoutOption[] = [
  {
    id: 'urban-grid',
    name: 'Urban Company Style',
    description: 'Service-first card grid, quick booking & bottom/top nav',
  },
  {
    id: 'rapido-flow',
    name: 'Rapido Express Style',
    description: 'Compact action-first cards, floating sheet & instant booking',
  },
  {
    id: 'saas-sidebar',
    name: 'Classic SaaS Sidebar',
    description: 'Full left navigation drawer with expandable modules',
  },
  {
    id: 'mobile-dock',
    name: 'Mobile Bottom Dock',
    description: 'App-style bottom navigation bar with quick + Add action',
  },
];

export interface ThemeOption {
  id: AppTheme;
  name: string;
  description: string;
  isDark: boolean;
  palette: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
  };
}

export const BUILDSPHERE_THEMES: ThemeOption[] = [
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    description: 'Professional blue and crisp white',
    isDark: false,
    palette: {
      primary: '#2563eb',
      secondary: '#0ea5e9',
      background: '#f1f5f9',
      surface: '#ffffff',
      text: '#0f172a',
    },
  },
  {
    id: 'forest-green',
    name: 'Forest Green',
    description: 'Construction-inspired emerald & slate',
    isDark: false,
    palette: {
      primary: '#059669',
      secondary: '#10b981',
      background: '#f0fdf4',
      surface: '#ffffff',
      text: '#064e3b',
    },
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    description: 'Premium executive violet & pearl',
    isDark: false,
    palette: {
      primary: '#7c3aed',
      secondary: '#a855f7',
      background: '#f5f3ff',
      surface: '#ffffff',
      text: '#1e1b4b',
    },
  },
  {
    id: 'sunset-orange',
    name: 'Sunset Orange',
    description: 'Warm amber, terracotta & cream',
    isDark: false,
    palette: {
      primary: '#ea580c',
      secondary: '#f59e0b',
      background: '#fff7ed',
      surface: '#ffffff',
      text: '#431407',
    },
  },
  {
    id: 'minimal-light',
    name: 'Minimal Light',
    description: 'Clean monochrome white & neutral',
    isDark: false,
    palette: {
      primary: '#18181b',
      secondary: '#52525b',
      background: '#fafafa',
      surface: '#ffffff',
      text: '#09090b',
    },
  },
  {
    id: 'dark-mode',
    name: 'Dark Mode',
    description: 'Modern sleek dark interface',
    isDark: true,
    palette: {
      primary: '#3b82f6',
      secondary: '#60a5fa',
      background: '#0f172a',
      surface: '#1e293b',
      text: '#f8fafc',
    },
  },
  {
    id: 'midnight-blue',
    name: 'Midnight Blue',
    description: 'Deep navy & electric cyan',
    isDark: true,
    palette: {
      primary: '#38bdf8',
      secondary: '#818cf8',
      background: '#060d1f',
      surface: '#0f1c36',
      text: '#e2e8f0',
    },
  },
  {
    id: 'crimson-ruby',
    name: 'Crimson Ruby',
    description: 'Bold ruby red & warm ivory',
    isDark: false,
    palette: {
      primary: '#dc2626',
      secondary: '#f43f5e',
      background: '#fef2f2',
      surface: '#ffffff',
      text: '#450a0a',
    },
  },
  {
    id: 'teal-lagoon',
    name: 'Teal Lagoon',
    description: 'Fresh architectural teal & mist',
    isDark: false,
    palette: {
      primary: '#0d9488',
      secondary: '#14b8a6',
      background: '#f0fdfa',
      surface: '#ffffff',
      text: '#134e4a',
    },
  },
  {
    id: 'amber-gold',
    name: 'Amber Gold',
    description: 'RateBolo-inspired gold & deep navy',
    isDark: false,
    palette: {
      primary: '#d97706',
      secondary: '#fbbf24',
      background: '#fffbeb',
      surface: '#ffffff',
      text: '#1e293b',
    },
  },
  {
    id: 'slate-indigo',
    name: 'Slate Indigo',
    description: 'Executive indigo & cool steel',
    isDark: false,
    palette: {
      primary: '#4f46e5',
      secondary: '#6366f1',
      background: '#eef2ff',
      surface: '#ffffff',
      text: '#1e1b4b',
    },
  },
  {
    id: 'emerald-obsidian',
    name: 'Emerald Obsidian',
    description: 'Sleek dark obsidian & neon emerald',
    isDark: true,
    palette: {
      primary: '#10b981',
      secondary: '#34d399',
      background: '#090d0b',
      surface: '#111915',
      text: '#ecfdf5',
    },
  },
];

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly themeKey = 'buildsphere-theme';
  private readonly layoutKey = 'buildsphere-layout';
  private readonly themeSubject = new BehaviorSubject<AppTheme>(this.getTheme());
  private readonly layoutSubject = new BehaviorSubject<LayoutMode>(this.getLayout());

  readonly currentTheme$ = this.themeSubject.asObservable();
  readonly currentLayout$ = this.layoutSubject.asObservable();
  readonly themes = BUILDSPHERE_THEMES;
  readonly layouts = BUILDSPHERE_LAYOUTS;

  setLayout(layout: LayoutMode): void {
    localStorage.setItem(this.layoutKey, layout);
    document.documentElement.setAttribute('data-layout', layout);
    this.layoutSubject.next(layout);
  }

  getLayout(): LayoutMode {
    const stored = localStorage.getItem(this.layoutKey) as LayoutMode | null;
    if (stored && BUILDSPHERE_LAYOUTS.some((l) => l.id === stored)) {
      return stored;
    }
    return 'urban-grid';
  }

  setTheme(theme: AppTheme): void {
    localStorage.setItem(this.themeKey, theme);
    this.applyTheme(theme);
    this.themeSubject.next(theme);
  }

  getTheme(): AppTheme {
    const stored = localStorage.getItem(this.themeKey) as AppTheme | null;
    if (stored && BUILDSPHERE_THEMES.some((t) => t.id === stored)) {
      return stored;
    }
    return 'ocean-blue';
  }

  applyTheme(theme: AppTheme): void {
    const option = BUILDSPHERE_THEMES.find((t) => t.id === theme) ?? BUILDSPHERE_THEMES[0];
    document.documentElement.setAttribute('data-theme', option.id);
    document.documentElement.classList.toggle('ion-palette-dark', option.isDark);
  }

  initializeTheme(): void {
    this.applyTheme(this.getTheme());
    document.documentElement.setAttribute('data-layout', this.getLayout());
  }
}
