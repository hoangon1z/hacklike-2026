import { IsISO8601, Max, ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Matches, MaxLength, Min, ValidateIf } from 'class-validator';
import { ServicePricingMode } from '@prisma/client';
export class UpdateServiceDto {
  @IsOptional() @IsISO8601() version?: string;
  @IsOptional() @IsBoolean() approve?: boolean;
  @ValidateIf((_object, value) => value !== undefined) @IsString() @Matches(/\S/) @MaxLength(300) displayName?: string;
  @IsOptional() @IsString() @MaxLength(10000) description?: string | null;
  @IsOptional() @IsBoolean() adminEnabled?: boolean;
  @IsOptional() @IsEnum(ServicePricingMode) pricingMode?: ServicePricingMode;
  @IsOptional() @IsNumber({maxDecimalPlaces:4}) @Min(0) @Max(99999999) markupValue?: number;
  @IsOptional() @IsNumber({maxDecimalPlaces:4}) @Min(0) @Max(99999999) minimumSafeMargin?: number;
}
export class BulkServiceStatusDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(500) @IsString({each:true}) ids!:string[];
  @IsBoolean() enabled!:boolean;
}
export class BulkServicePricingDto {
  @IsOptional() @IsArray() @ArrayMaxSize(1000) @IsISO8601({}, {each:true}) versions?: string[];
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(1000) @IsString({each:true}) ids!:string[];
  @IsEnum(ServicePricingMode) pricingMode!:ServicePricingMode;
  @IsNumber({maxDecimalPlaces:4}) @Min(0) @Max(99999999) markupValue!:number;
  @IsNumber({maxDecimalPlaces:4}) @Min(0) @Max(99999999) minimumSafeMargin!:number;
}
