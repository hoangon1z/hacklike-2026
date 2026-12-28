export type SiteThemePreset = 'default' | 'noel' | 'tet';
export type SiteThemeAnimationLevel = 'off' | 'light' | 'rich';

export interface SiteThemeConfig {
  preset: SiteThemePreset;
  year: number;
  greeting: string;
  badgeText: string;
  animationLevel: SiteThemeAnimationLevel;
  allowUserSwitch: boolean;
}

export const DEFAULT_SITE_THEME: SiteThemeConfig = {
  preset: 'default',
  year: 2026,
  greeting: '',
  badgeText: '',
  animationLevel: 'rich',
  allowUserSwitch: true,
};

export const THEME_PRESET_LABELS: Record<SiteThemePreset, string> = {
  default: 'Mặc định',
  noel: 'Giáng Sinh (Noel)',
  tet: 'Tết Nguyên Đán',
};

export function sanitizeSiteTheme(input: unknown): SiteThemeConfig {
  if (!input || typeof input !== 'object') return DEFAULT_SITE_THEME;
  const raw = input as Record<string, unknown>;
  const preset: SiteThemePreset =
    raw.preset === 'noel' || raw.preset === 'tet' || raw.preset === 'default'
      ? raw.preset
      : 'default';
  const parsedYear = Number(raw.year);
  const year =
    Number.isInteger(parsedYear) && parsedYear >= 2020 && parsedYear <= 2099
      ? parsedYear
      : preset !== 'default' ? 2027 : DEFAULT_SITE_THEME.year;
  const greeting =
    typeof raw.greeting === 'string' ? raw.greeting.trim().slice(0, 120) : '';
  const badgeText =
    typeof raw.badgeText === 'string' ? raw.badgeText.trim().slice(0, 48) : '';
  const animationLevel: SiteThemeAnimationLevel =
    raw.animationLevel === 'off' ||
    raw.animationLevel === 'light' ||
    raw.animationLevel === 'rich'
      ? raw.animationLevel
      : 'rich';
  const allowUserSwitch =
    typeof raw.allowUserSwitch === 'boolean' ? raw.allowUserSwitch : true;

  return {
    preset,
    year,
    greeting,
    badgeText,
    animationLevel,
    allowUserSwitch,
  };
}

export function resolveThemeArtwork(preset: SiteThemePreset): {
  hero: string;
  workflow: string;
} {
  if (preset === 'noel') {
    return {
      hero: '/optimized/hero-noel-3d.webp',
      workflow: '/optimized/workflow-noel-3d.webp',
    };
  }
  if (preset === 'tet') {
    return {
      hero: '/optimized/hero-tet-3d.webp',
      workflow: '/optimized/workflow-tet-3d.webp',
    };
  }
  return {
    hero: '/optimized/landing-hero-blue-3d.webp',
    workflow: '/optimized/landing-workflow-blue-3d.webp',
  };
}

export function resolveThemeCopy(
  preset: SiteThemePreset,
  config: SiteThemeConfig,
): {
  badge: string;
  greeting: string;
  subtitle: string;
} {
  const year = config.year;
  if (preset === 'noel') {
    return {
      badge: config.badgeText || `Noel ${year}`,
      greeting: config.greeting || `Giáng Sinh An Lành ${year}`,
      subtitle:
        'Tận hưởng mùa lễ hội ấm áp — đặt dịch vụ nhanh chóng, theo dõi đơn hàng mượt mà.',
    };
  }
  if (preset === 'tet') {
    return {
      badge: config.badgeText || `Tết ${year}`,
      greeting: config.greeting || `Chúc Mừng Năm Mới ${year}`,
      subtitle:
        'An Khang Thịnh Vượng · Vạn Sự Như Ý — tăng tốc tương tác bứt phá đầu xuân.',
    };
  }
  return {
    badge: config.badgeText || '',
    greeting: config.greeting || '',
    subtitle: '',
  };
}
