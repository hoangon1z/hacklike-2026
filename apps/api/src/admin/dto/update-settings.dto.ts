import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  Matches,
  ValidateIf,
} from "class-validator";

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
}
