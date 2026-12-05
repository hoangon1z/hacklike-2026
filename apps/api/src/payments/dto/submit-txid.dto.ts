import { IsString, Matches } from 'class-validator';
export class SubmitTxIdDto{
 @IsString() @Matches(/^(0x)?[a-f0-9]{64}$/i) txId!:string;
}
