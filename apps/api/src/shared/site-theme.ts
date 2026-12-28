export const SITE_THEME_PRESETS = ['default', 'noel', 'tet'] as const;
export type SiteThemePreset = (typeof SITE_THEME_PRESETS)[number];

export const SITE_THEME_ANIMATION_LEVELS = ['off', 'light', 'rich'] as const;
export type SiteThemeAnimationLevel = (typeof SITE_THEME_ANIMATION_LEVELS)[number];

export const SITE_THEME_KEYS = {
  themePreset: 'SITE_THEME_PRESET',
  themeYear: 'SITE_THEME_YEAR',
  themeGreeting: 'SITE_THEME_GREETING',
  themeBadgeText: 'SITE_THEME_BADGE_TEXT',
  themeAnimationLevel: 'SITE_THEME_ANIMATION_LEVEL',
  themeAllowUserSwitch: 'SITE_THEME_ALLOW_USER_SWITCH',
} as const;

export interface SiteThemeConfig {
  preset: SiteThemePreset;
  year: number;
  greeting: string;
  badgeText: string;
  animationLevel: SiteThemeAnimationLevel;
  allowUserSwitch: boolean;
}

export function currentVietnamYear(now = new Date()): number {
  const vn = new Date(now.getTime() + 7 * 3600000);
  return Math.min(2099, Math.max(2020, vn.getUTCFullYear()));
}

export function siteThemeConfig(
  values: Record<string, unknown>,
  now = new Date(),
): SiteThemeConfig {
  const rawPreset = values[SITE_THEME_KEYS.themePreset];
  const preset: SiteThemePreset =
    typeof rawPreset === 'string' &&
    (SITE_THEME_PRESETS as readonly string[]).includes(rawPreset)
      ? (rawPreset as SiteThemePreset)
      : 'default';

  const rawYear = values[SITE_THEME_KEYS.themeYear];
  const parsedYear = typeof rawYear === 'number' ? rawYear : Number(rawYear);
  const year =
    Number.isInteger(parsedYear) && parsedYear >= 2020 && parsedYear <= 2099
      ? parsedYear
      : preset !== 'default' ? 2027 : currentVietnamYear(now);

  const rawGreeting = values[SITE_THEME_KEYS.themeGreeting];
  const greeting =
    typeof rawGreeting === 'string' ? rawGreeting.trim().slice(0, 120) : '';

  const rawBadgeText = values[SITE_THEME_KEYS.themeBadgeText];
  const badgeText =
    typeof rawBadgeText === 'string' ? rawBadgeText.trim().slice(0, 48) : '';

  const rawAnimation = values[SITE_THEME_KEYS.themeAnimationLevel];
  const animationLevel: SiteThemeAnimationLevel =
    typeof rawAnimation === 'string' &&
    (SITE_THEME_ANIMATION_LEVELS as readonly string[]).includes(rawAnimation)
      ? (rawAnimation as SiteThemeAnimationLevel)
      : 'rich';

  const rawAllowSwitch = values[SITE_THEME_KEYS.themeAllowUserSwitch];
  const allowUserSwitch =
    typeof rawAllowSwitch === 'boolean' ? rawAllowSwitch : true;

  return {
    preset,
    year,
    greeting,
    badgeText,
    animationLevel,
    allowUserSwitch,
  };
}
