import { DepositMethod } from '@prisma/client';
import { IsEnum, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateDepositDto {
  @IsEnum(DepositMethod) method!: DepositMethod;
  @IsOptional() @IsNumber() @Min(50000) @Max(1000000000) amountVnd?: number;
  @IsOptional() @IsNumber({maxDecimalPlaces:6}) @Min(1) @Max(1000000) amountUsdt?:number;
  @IsOptional() @IsString() @MaxLength(64) bankAccountId?: string;
}
