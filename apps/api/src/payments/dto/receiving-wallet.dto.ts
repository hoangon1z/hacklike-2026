import { IsBoolean, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { CryptoNetwork } from '../crypto-networks';
export class AddReceivingWalletDto{
 @IsIn(['BSC','TRX','ETH','POLYGON']) network!:CryptoNetwork;
 @IsString() @MinLength(1) @MaxLength(80) label!:string;
 @IsString() @MaxLength(64) address!:string;
}
export class UpdateReceivingWalletDto{
 @IsOptional() @IsBoolean() enabled?:boolean;
 @IsOptional() @IsString() @MinLength(1) @MaxLength(80) label?:string;
}
