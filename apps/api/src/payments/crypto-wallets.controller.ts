import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { CryptoDepositsService } from './crypto-deposits.service';
import { AddReceivingWalletDto, UpdateReceivingWalletDto } from './dto/receiving-wallet.dto';
@Roles(UserRole.ADMIN,UserRole.SUPER_ADMIN)
@Controller('admin/crypto-wallets')
export class CryptoWalletsController{
 constructor(private readonly crypto:CryptoDepositsService){}
 @Get() async list(){return {success:true,data:await this.crypto.listWallets()};}
 @Post() async add(@Body() dto:AddReceivingWalletDto){const r=await this.crypto.addWallet(dto);return {success:true,data:{...r,scannedBlock:r.scannedBlock?.toString()??null}};}
 @Patch(':id') async update(@Param('id') id:string,@Body() dto:UpdateReceivingWalletDto){return {success:true,data:await this.crypto.updateWallet(id,dto)};}
}
