import { DEPOSIT_PROMOTION_KEYS, depositPromotion, VIETNAM_TIMEZONE } from './wallets/deposit-promotion';
import { Controller, Get, Header } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from './prisma/prisma.service';
import { Public } from './auth/public.decorator';
import { sepayDepositAccounts, sepayConfigured } from './payments/sepay-config';
import { CryptoDepositsService } from './payments/crypto-deposits.service';
import { SITE_THEME_KEYS, siteThemeConfig } from './shared/site-theme';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService,private readonly config:ConfigService,private readonly crypto:CryptoDepositsService) {}
  @Public()
  @Get()
  async health() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { success: true, data: { status: 'ok', timestamp: new Date().toISOString() } };
  }
  @Public()
  @Get('capabilities')
  @Header('Cache-Control','no-store')
  async capabilities(){
    const settings=await this.prisma.systemSetting.findMany({where:{key:{in:[...Object.values(DEPOSIT_PROMOTION_KEYS),...Object.values(SITE_THEME_KEYS),'USDT_RATE','SUPPORT_TELEGRAM','SUPPORT_FANPAGE','BANKING_ENABLED','USDT_BEP20_ENABLED','USDT_BEP20_ADDRESS']}}});
    const values=Object.fromEntries(settings.map(x=>[x.key,x.value]));
    const bankingCredentials=sepayConfigured(this.config);
    const rate=Number(values.USDT_RATE??0);
    const networks=Number.isFinite(rate)&&rate>0&&values.USDT_BEP20_ENABLED===true?await this.crypto.networks():[];
    return {success:true,data:{timezone:VIETNAM_TIMEZONE,depositPromotion:depositPromotion(values),siteTheme:siteThemeConfig(values),banking:bankingCredentials&&values.BANKING_ENABLED===true,bankAccounts:bankingCredentials?sepayDepositAccounts(this.config).map(({id,bankName,accountNumber})=>({id,bankName,last4:accountNumber.slice(-4)})):[],usdt:networks.length>0,usdtTrc20:networks.some(n=>n.network==='TRX'),usdtBep20:networks.some(n=>n.network==='BSC'),cryptoNetworks:networks,usdtRate:values.USDT_RATE??null,telegram:values.SUPPORT_TELEGRAM??null,fanpage:values.SUPPORT_FANPAGE??null}};
  }
}
