import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from "class-validator";
import {
  SITE_THEME_ANIMATION_LEVELS,
  SITE_THEME_PRESETS,
  SiteThemeAnimationLevel,
  SiteThemePreset,
} from "../../shared/site-theme";

export class UpdateSettingsDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  depositPromotionEnabled?: boolean;
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(31)
  depositPromotionDays?: number;
  @ValidateIf((_, value) => value !== undefined)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  depositPromotionPercent?: number;
  @IsOptional()
  @IsString()
  @ValidateIf((_, value) => value !== "")
  @IsUrl({ require_protocol: true })
  supportTelegram?: string;
  @IsOptional()
  @IsString()
  @ValidateIf((_, value) => value !== "")
  @IsUrl({ require_protocol: true })
  supportFanpage?: string;
  @IsOptional() @IsNumber() @Min(1) usdtRate?: number;
  @IsOptional() @IsNumber() @Min(1) providerRateMultiplier?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(1000) defaultMarkupPercent?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) minimumSafeMarginPercent?: number;
  @IsOptional() @IsNumber() @Min(0) providerLowBalanceThreshold?: number;
  @IsOptional() @IsBoolean() bankingEnabled?: boolean;
  @IsOptional() @IsBoolean() usdtBep20Enabled?: boolean;
  @IsOptional() @IsBoolean() preventLossSales?: boolean;
  @IsOptional() @IsIn(SITE_THEME_PRESETS) themePreset?: SiteThemePreset;
  @IsOptional() @IsInt() @Min(2020) @Max(2099) themeYear?: number;
  @IsOptional() @IsString() @MaxLength(120) themeGreeting?: string;
  @IsOptional() @IsString() @MaxLength(48) themeBadgeText?: string;
  @IsOptional() @IsIn(SITE_THEME_ANIMATION_LEVELS) themeAnimationLevel?: SiteThemeAnimationLevel;
  @IsOptional() @IsBoolean() themeAllowUserSwitch?: boolean;
}
