import { freshCatalog, lockCatalog, priceHistory, safeRate } from '../services/pricing';
import { Body, Controller, Get, Param, Patch, Put, Post } from "@nestjs/common";
import { ProviderHealthService } from '../provider/provider-health.service';
import { sepayConfigured } from '../payments/sepay-config';
import { Roles } from "../auth/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { ServicesService } from "../services/services.service";
import {
  BulkServicePricingDto,
  BulkServiceStatusDto,
  UpdateServiceDto,
} from "./dto/update-service.dto";
import { Prisma, UserRole } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { UpdateSettingsDto } from "./dto/update-settings.dto";
import { DomainError } from "../shared/domain-error";
import { AdminOrderAction, OrderActionDto } from "./dto/order-action.dto";
import { WalletsService } from "../wallets/wallets.service";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { AdjustWalletDto, UpdateUserDto } from "./dto/update-user.dto";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthUser } from "../auth/auth.types";
import { randomUUID } from "node:crypto";
import { ManagementService } from './management.service';
import { EditManagedUserDto, WalletAdjustmentDto, ManagedOrderActionDto } from './dto/management.dto';
import { SITE_THEME_KEYS, siteThemeConfig } from "../shared/site-theme";

const SETTING_KEYS = {
  depositPromotionEnabled:'DEPOSIT_PROMOTION_ENABLED',
  depositPromotionDays:'DEPOSIT_PROMOTION_DAYS',
  depositPromotionPercent:'DEPOSIT_PROMOTION_PERCENT',
  supportTelegram: "SUPPORT_TELEGRAM",
  supportFanpage: "SUPPORT_FANPAGE",
  usdtRate: "USDT_RATE",
  providerRateMultiplier: "PROVIDER_RATE_MULTIPLIER",
  defaultMarkupPercent: "DEFAULT_MARKUP_PERCENT",
  minimumSafeMarginPercent: "MINIMUM_SAFE_MARGIN_PERCENT",
  bankingEnabled: "BANKING_ENABLED",
  usdtBep20Enabled: "USDT_BEP20_ENABLED",
  preventLossSales: "PREVENT_LOSS_SALES",
  ...SITE_THEME_KEYS,
} as const;

@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller("admin")
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly management: ManagementService,
    private readonly services: ServicesService,
    private readonly config: ConfigService,
    private readonly providerHealth: ProviderHealthService,
    private readonly wallets: WalletsService,
    @InjectQueue("orders") private readonly ordersQueue: Queue,
  ) {}
  private async cryptoConfigured(){return (await this.prisma.cryptoReceivingWallet.count({where:{enabled:true}}))>0;}
  @Get("dashboard") async dashboard() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const [
      users,
      totalOrders,
      todayOrders,
      completed,
      attention,
      serviceCount,
      activeServices,
      provider,
      payments,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.order.count(),
      this.prisma.order.count({ where: { createdAt: { gte: start } } }),
      this.prisma.order.count({ where: { status: "COMPLETED" } }),
      this.prisma.order.count({
        where: {
          status: {
            in: [
              "WAITING_PROVIDER_BALANCE",
              "WAITING_PROVIDER_SYNC",
              "PRICE_CONFLICT",
              "SUBMISSION_UNKNOWN",
              "MANUAL_REVIEW",
            ],
          },
        },
      }),
      this.prisma.service.count(),
      this.prisma.service.count({
        where: {
          adminEnabled: true,
          providerEnabled: true,
          systemEnabled: true, category:{enabled:true},
        },
      }),
      this.prisma.providerState.findUnique({ where: { id: "primary" } }),
      this.prisma.paymentTransaction.count(),
    ]);
    const revenue = await this.prisma.order.aggregate({
      _sum: { chargeAmount: true, costAmount: true },
      where: {
        createdAt: { gte: start },
        status: { in: ["SUBMITTED", "IN_PROGRESS", "COMPLETED", "PARTIAL"] },
      },
    });
    const charge = Number(revenue._sum.chargeAmount ?? 0),
      cost = Number(revenue._sum.costAmount ?? 0);
    const queues = await this.prisma.order.groupBy({
      by: ["status"],
      _count: { _all: true },
      where: {
        status: {
          in: [
            "WAITING_PROVIDER_BALANCE",
            "WAITING_PROVIDER_SYNC",
            "PRICE_CONFLICT",
            "SUBMISSION_UNKNOWN",
            "MANUAL_REVIEW",
          ],
        },
      },
    });
    return {
      success: true,
      data: {
        users,
        totalOrders,
        todayOrders,
        completed,
        attention,
        serviceCount,
        activeServices,
        payments,
        revenue: charge,
        profit: charge - cost,
        provider: provider
          ? {
              balance: provider.balance,
              currency: provider.currency,
              status: provider.status,
              lastCheckedAt: provider.lastCheckedAt,
            }
          : null,
        providerConfigured: Boolean(this.config.get("SMM_PROVIDER_API_KEY")),
        queues,
      },
    };
  }
  @Get("users") async users() {
    return {
      success: true,
      data: await this.prisma.user.findMany({
        select: {
          id: true,
          email: true,
          displayName: true,
          role: true,
          status: true,
          createdAt: true,
          wallet: { select: { balance: true, reserved: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    };
  }
  @Patch("users/:id") async updateUser(@Param("id") id:string,@Body() dto:EditManagedUserDto,@CurrentUser() actor:AuthUser){return {success:true,data:await this.management.editUser(id,dto,actor)};}
  @Patch("users/:id/wallet") async adjustWallet(@Param("id") id:string,@Body() dto:WalletAdjustmentDto,@CurrentUser() actor:AuthUser){return {success:true,data:await this.management.adjustWallet(id,dto,actor)};}
  @Get("services") async servicesList() {
    return {
      success: true,
      data: await this.prisma.service.findMany({
        include: { category: true },
        orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
      }),
    };
  }
  @Get("services-sync/status") async catalogStatus() {
    const rows=await this.prisma.systemSetting.findMany({where:{key:{in:['CATALOG_SUCCESS','CATALOG_FAILURE']}}});
    return {success:true,data:Object.fromEntries(rows.map(r=>[r.key,{time:r.updatedAt,result:r.value}]))};
  }
  @Get("services/:id/history") async history(@Param("id") id:string) {
    return {success:true,data:await this.prisma.servicePriceHistory.findMany({where:{serviceId:id},orderBy:{createdAt:'desc'},take:30})};
  }
  @Patch("services/:id") async updateService(@Param("id") id:string,@Body() dto:UpdateServiceDto) {
    return this.prisma.$transaction(async tx=>{
      await lockCatalog(tx);
      const current=await tx.service.findUniqueOrThrow({where:{id}});
      const {approve,version,...fields}=dto;
      if ((approve && !version) || (version && current.updatedAt.toISOString()!==version))
        throw new DomainError('CATALOG_CHANGED','service.changed',409);
      const margin=new Prisma.Decimal(dto.minimumSafeMargin ?? current.minimumSafeMargin);
      const mode=dto.pricingMode ?? current.pricingMode;
      const markup=new Prisma.Decimal(dto.markupValue ?? current.markupValue);
      const rate=this.services.calculateSellingRate(current.providerRate,mode,markup).toDecimalPlaces(6);
      const safe=safeRate(current.providerRate,rate,margin);
      if ((approve && (!current.providerEnabled || !await freshCatalog(tx))) || (!safe && (approve || dto.adminEnabled)))
        throw new DomainError('UNSAFE_SELLING_PRICE','service.unsafe_selling_price',409);
      if (approve || !rate.eq(current.sellingRate) || !margin.eq(current.minimumSafeMargin) || mode!==current.pricingMode || !markup.eq(current.markupValue))
        await tx.servicePriceHistory.create({data:priceHistory(current,current.providerRate,rate,approve?'ADMIN_APPROVE':'ADMIN_EDIT')});
      const data=await tx.service.update({where:{id},data:{...fields,
        ...(dto.displayName!==undefined?{displayName:dto.displayName.trim()}:{}),
        sellingRate:rate,systemEnabled:safe && (current.systemEnabled || !!approve)}});
      return {success:true,data};
    });
  }
  @Patch("services-status/bulk") async bulkServiceStatus(@Body() dto:BulkServiceStatusDto) {
    return this.prisma.$transaction(async tx=>{
      await lockCatalog(tx);
      const where={id:{in:dto.ids}};
      if (dto.enabled) {
        const rows=await tx.service.findMany({where});
        if(rows.some(s=>!s.providerEnabled || !s.systemEnabled || !safeRate(s.providerRate,s.sellingRate,s.minimumSafeMargin)))
          throw new DomainError('UNSAFE_SELLING_PRICE','service.unsafe_selling_price',409);
      }
      const result=await tx.service.updateMany({where,data:{adminEnabled:dto.enabled}});
      return {success:true,data:{updated:result.count}};
    });
  }
  @Patch("services-pricing/bulk") async bulkServicePricing(@Body() dto:BulkServicePricingDto) {
    return this.prisma.$transaction(async tx=>{
      await lockCatalog(tx);
      const rows=await tx.service.findMany({where:{id:{in:dto.ids}}});
      if(rows.length!==dto.ids.length || rows.some(r=>dto.versions && dto.versions[dto.ids.indexOf(r.id)]!==r.updatedAt.toISOString()))
        throw new DomainError('CATALOG_CHANGED','service.changed',409);
      const markupValue=new Prisma.Decimal(dto.markupValue);
      const minimumSafeMargin=new Prisma.Decimal(dto.minimumSafeMargin);
      let suspended=0;
      const history:Prisma.ServicePriceHistoryCreateManyInput[]=[];
      for(const s of rows) {
        const sellingRate=this.services.calculateSellingRate(s.providerRate,dto.pricingMode,markupValue).toDecimalPlaces(6);
        const systemEnabled=s.systemEnabled && safeRate(s.providerRate,sellingRate,minimumSafeMargin);
        if(!systemEnabled) suspended++;
        if(s.pricingMode===dto.pricingMode && s.markupValue.eq(markupValue) && s.minimumSafeMargin.eq(minimumSafeMargin)
          && s.sellingRate.eq(sellingRate) && s.systemEnabled===systemEnabled) continue;
        history.push(priceHistory(s,s.providerRate,sellingRate,'ADMIN_BULK'));
        await tx.service.update({where:{id:s.id},data:{pricingMode:dto.pricingMode,markupValue,minimumSafeMargin,sellingRate,systemEnabled}});
      }
      if(history.length) await tx.servicePriceHistory.createMany({data:history});
      return {success:true,data:{updated:history.length,suspended}};
    },{timeout:120_000});
  }
  @Get("orders") async orders() {
    return {
      success: true,
      data: await this.prisma.order.findMany({
        include: {
          user: { select: { email: true, displayName: true } },
          service: { select: { displayName: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    };
  }
  @Patch("orders/:id/action") async orderAction(@Param("id") id:string,@Body() dto:ManagedOrderActionDto,@CurrentUser() actor:AuthUser){return {success:true,data:await this.management.orderAction(id,dto,actor)};}
  @Get("payments/unmatched") async unmatchedPayments() {
    return { success: true, data: await this.prisma.paymentTransaction.findMany({ where: { provider: {in:['BINANCE','BSC_RPC','CRYPTO_QR','CRYPTO_TXID']}, depositRequestId: null }, select: { id: true, externalId: true, network: true, txHash: true, amount: true, receivedAt: true }, orderBy: { receivedAt: "desc" }, take: 100 }) };
  }
  @Get("payments") async payments() {
    return {
      success: true,
      data: await this.prisma.depositRequest.findMany({
        include: {
          user: { select: { email: true, displayName: true } },
          paymentTransactions: true,
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    };
  }
  @Get("system") async system() {
    const [provider, users, services, orders, jobs] = await Promise.all([
      this.prisma.providerState.findUnique({ where: { id: "primary" } }),
      this.prisma.user.count(),
      this.prisma.service.count(),
      this.prisma.order.count(),
      this.prisma.outboxEvent.count({ where: { processedAt: null } }),
    ]);
    return {
      success: true,
      data: {
        database: { status: "ACTIVE", users, services, orders },
        provider: {
          configured: this.providerHealth.configured(),
          state: provider,
        },
        payments: {
          sepayConfigured: sepayConfigured(this.config),
          cryptoConfigured: await this.cryptoConfigured(),
        },
        outboxPending: jobs,
      },
    };
  }
  @Post('system/provider/check') async checkProvider() {
    await this.providerHealth.check();
    return this.system();
  }
  @Get("settings") async settings() {
    const rows = await this.prisma.systemSetting.findMany({
      where: { key: { in: Object.values(SETTING_KEYS) } },
    });
    const values = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    const siteTheme = siteThemeConfig(values);
    const provider = await this.prisma.providerState.findUnique({
      where: { id: "primary" },
    });
    return {
      success: true,
      data: {
        supportTelegram: values.SUPPORT_TELEGRAM ?? "",
        supportFanpage: values.SUPPORT_FANPAGE ?? "",
        usdtRate: values.USDT_RATE ?? null,
        providerRateMultiplier: values.PROVIDER_RATE_MULTIPLIER ?? 25000,
        defaultMarkupPercent: values.DEFAULT_MARKUP_PERCENT ?? 20,
        minimumSafeMarginPercent: values.MINIMUM_SAFE_MARGIN_PERCENT ?? 2,
        providerLowBalanceThreshold: Number(
          provider?.lowBalanceThreshold ?? 2000000,
        ),
        bankingEnabled: values.BANKING_ENABLED ?? false,
        usdtBep20Enabled: values.USDT_BEP20_ENABLED ?? false,
        preventLossSales: values.PREVENT_LOSS_SALES ?? true,
        depositPromotionEnabled:values.DEPOSIT_PROMOTION_ENABLED??false,
        depositPromotionDays:values.DEPOSIT_PROMOTION_DAYS??3,
        depositPromotionPercent:values.DEPOSIT_PROMOTION_PERCENT??5,
        themePreset: siteTheme.preset,
        themeYear: siteTheme.year,
        themeGreeting: siteTheme.greeting,
        themeBadgeText: siteTheme.badgeText,
        themeAnimationLevel: siteTheme.animationLevel,
        themeAllowUserSwitch: siteTheme.allowUserSwitch,
        readiness: {
          bankingCredentials: sepayConfigured(this.config),
          usdtWallet: await this.cryptoConfigured(),
        },
      },
    };
  }
  @Put("settings") async updateSettings(@Body() dto: UpdateSettingsDto) {
    const entries = Object.entries(dto).filter(
      ([key, value]) =>
        key !== "providerLowBalanceThreshold" && value !== undefined,
    ) as Array<[keyof typeof SETTING_KEYS, unknown]>;
    await this.prisma.$transaction(async (tx) => {
      if(dto.providerRateMultiplier!==undefined) {
        await lockCatalog(tx);
        const previous=await tx.systemSetting.findUnique({where:{key:'PROVIDER_RATE_MULTIPLIER'}});
        if(Number(previous?.value ?? 25000)!==dto.providerRateMultiplier)
          await tx.systemSetting.deleteMany({where:{key:'CATALOG_SUCCESS'}});
      }
      for (const [field, value] of entries) {
        const isPublic = [
          "supportTelegram",
          "supportFanpage",
          "usdtRate",
          "bankingEnabled",
          "usdtBep20Enabled",
          "themePreset",
          "themeYear",
          "themeGreeting",
          "themeBadgeText",
          "themeAnimationLevel",
          "themeAllowUserSwitch",
        ].includes(field);
        const normalized =
          field === "themeGreeting" || field === "themeBadgeText"
            ? String(value).trim()
            : value;
        await tx.systemSetting.upsert({
          where: { key: SETTING_KEYS[field] },
          create: {
            key: SETTING_KEYS[field],
            value: normalized as Prisma.InputJsonValue,
            isPublic,
          },
          update: { value: normalized as Prisma.InputJsonValue, isPublic },
        });
      }
      if (dto.providerLowBalanceThreshold !== undefined)
        await tx.providerState.upsert({
          where: { id: "primary" },
          create: {
            id: "primary",
            lowBalanceThreshold: dto.providerLowBalanceThreshold,
          },
          update: { lowBalanceThreshold: dto.providerLowBalanceThreshold },
        });
    });
    return this.settings();
  }
}
