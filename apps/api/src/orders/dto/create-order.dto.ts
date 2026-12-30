import {
  ArrayMaxSize, ArrayMinSize, ArrayUnique, IsBoolean, IsArray, IsNumber, IsInt,
  IsISO8601,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  MaxLength,
} from "class-validator";
export class OrderSettingsDto {
  @IsString() serviceId!: string;
  @IsInt() @Min(1) quantity!: number;
  @IsOptional() @IsString() @MaxLength(100000) comments?: string;
  @IsOptional() @IsISO8601() scheduledAt?: string;
}

export class CreateOrderDto extends OrderSettingsDto {
  @IsOptional() @IsNumber() @Min(0) expectedRate?: number;
  @IsUrl({ require_protocol: true }) link!: string;
}

export class CreateOrderBatchDto extends OrderSettingsDto {
  @IsOptional() @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @ArrayUnique()
  @IsString({ each: true })
  serviceIds?: string[];
  @IsOptional() @IsBoolean() splitQuantity?: boolean;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ArrayUnique()
  @MaxLength(4096, { each: true })
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true }, { each: true })
  links!: string[];
  @IsNumber() @Min(0) expectedRate!: number;
  @IsOptional() @IsObject() expectedRates?: Record<string, number>;
}
