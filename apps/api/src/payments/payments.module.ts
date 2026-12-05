import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { WalletsModule } from '../wallets/wallets.module';
import { PaymentsController } from './payments.controller';
import { PaymentsProcessor } from './payments.processor';
import { PaymentsService } from './payments.service';
import { CryptoDepositsService } from './crypto-deposits.service';
import { CryptoWalletsController } from './crypto-wallets.controller';
@Module({imports:[WalletsModule,BullModule.registerQueue({name:'payments'})],controllers:[PaymentsController,CryptoWalletsController],providers:[PaymentsService,CryptoDepositsService,PaymentsProcessor],exports:[CryptoDepositsService]})
export class PaymentsModule{}
