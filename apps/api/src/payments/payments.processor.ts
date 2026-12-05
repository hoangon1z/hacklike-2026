import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { OnModuleInit } from '@nestjs/common';
import { Job, Queue } from 'bullmq';
import { CryptoDepositsService } from './crypto-deposits.service';

@Processor('payments',{concurrency:1})
export class PaymentsProcessor extends WorkerHost implements OnModuleInit{
 constructor(private readonly crypto:CryptoDepositsService,@InjectQueue('payments') private readonly queue:Queue){super()}
 async onModuleInit(){
   for(const job of await this.queue.getRepeatableJobs())if(['binance-reconcile','bep20-reconcile'].includes(job.name))await this.queue.removeRepeatableByKey(job.key);
   await this.queue.add('crypto-qr-reconcile',{}, {jobId:'crypto-qr-reconcile-scheduled',repeat:{every:30_000},removeOnComplete:100,removeOnFail:100});
 }
 async process(job:Job){if(job.name==='crypto-qr-reconcile')return this.crypto.reconcile()}
}
