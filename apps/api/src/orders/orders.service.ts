import { freshCatalog, safeRate } from "../services/pricing";
import { ConflictException, Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Prisma, OrderStatus } from "@prisma/client";
import { Queue } from "bullmq";
import { createHash, randomUUID } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { WalletsService } from "../wallets/wallets.service";
import { CreateOrderDto, CreateOrderBatchDto, OrderSettingsDto } from "./dto/create-order.dto";
import { DomainError } from "../shared/domain-error";
import { userVisibleOrderWhere } from "../shared/user-history-retention";

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallets: WalletsService,
    @InjectQueue("orders") private readonly queue: Queue,
  ) {}
  async create(userId: string, idempotencyKey: string, dto: CreateOrderDto) {
    if (!userId)
      throw new DomainError("UNAUTHORIZED", "auth.login_required", 401);
    if (!idempotencyKey || idempotencyKey.length < 12)
      throw new ConflictException("Idempotency-Key is required");
    const existing = await this.prisma.order.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      if (existing.userId !== userId || existing.batchId) throw new ConflictException();
      return existing;
    }
    const order = await this.prisma.$transaction(async tx => {
      const quote = await this.quote(tx, dto);
      if (dto.expectedRate !== undefined && (dto.expectedRate === null || !quote.service.sellingRate.eq(dto.expectedRate)))
        throw new DomainError("SERVICE_PRICE_UPDATED", "service.price_updated", 409);
      return this.insertOrder(tx, userId, dto.link, dto.quantity, idempotencyKey, quote);
    });
    await this.queue.add("submit", { orderId: order.id }, { jobId: `submit-${order.id}`, attempts: 1, removeOnComplete: 1000 });
    return order;
  }

  async createBatch(userId: string, key: string, dto: CreateOrderBatchDto) {
    if (!/^[a-f0-9-]{36}$/i.test(key)) throw new ConflictException('Invalid batch key');
    const serviceIds = dto.serviceIds?.length ? dto.serviceIds : [dto.serviceId];
    if (serviceIds.length * dto.links.length > 150) {
      throw new DomainError('BATCH_TOO_LARGE', 'order.batch_too_large', 422);
    }
    if (dto.splitQuantity && (dto.quantity < serviceIds.length || !Number.isSafeInteger(dto.quantity))) {
      throw new DomainError("ORDER_QUANTITY_OUT_OF_RANGE", "order.quantity_out_of_range", 422);
    }
    const id = 'LOT-' + createHash('sha256').update(userId + '/' + key).digest('hex').slice(0, 24);
    const requestHash = createHash('sha256').update(JSON.stringify([
      serviceIds, dto.links, dto.quantity, dto.comments ?? '', dto.scheduledAt ?? '', dto.expectedRate, dto.expectedRates ?? null,
      // Preserve existing hashes for retries of batches submitted before splitting.
      ...(dto.splitQuantity ? ['split'] : []),
    ])).digest('hex');
    const fields = {
      publicId: true, link: true, quantity: true, chargeAmount: true, status: true,
      service: { select: { displayName: true } },
    } as const;
    return this.prisma.$transaction(async tx => {
      // Serialize concurrent purchases and retries on the same wallet before reading the batch.
      await tx.$queryRaw`SELECT id FROM "Wallet" WHERE "userId" = ${userId} FOR UPDATE`;
      const previous = await tx.orderBatch.findUnique({ where: { id } });
      if (previous) {
        if (previous.requestHash !== requestHash) throw new ConflictException('Batch contents changed');
      } else {
        const quotes = [];
        for (const [index, sid] of serviceIds.entries()) {
          const quantity = dto.splitQuantity
            ? Math.floor(dto.quantity / serviceIds.length) + Number(index < dto.quantity % serviceIds.length)
            : dto.quantity;
          const quote = await this.quote(tx, { ...dto, serviceId: sid, quantity });
          const expectedRate = dto.expectedRates?.[sid] ?? dto.expectedRate;
          if (typeof expectedRate !== 'number' || !Number.isFinite(expectedRate) || !quote.service.sellingRate.eq(expectedRate))
            throw new DomainError("SERVICE_PRICE_UPDATED", "service.price_updated", 409);
          quotes.push({ quote, quantity });
        }
        const totalCharge = quotes.reduce(
          (sum, { quote }) => sum.add(quote.charge.mul(dto.links.length)),
          new Prisma.Decimal(0),
        );
        const wallet = await tx.wallet.findUniqueOrThrow({ where: { userId } });
        if (wallet.balance.sub(wallet.reserved).lt(totalCharge))
          throw new DomainError("INSUFFICIENT_BALANCE", "wallet.insufficient_balance", 409);
        await tx.orderBatch.create({ data: { id, requestHash } });
        for (const link of dto.links) {
          for (const { quote, quantity } of quotes) {
            await this.insertOrder(tx, userId, link, quantity, randomUUID(), quote, id);
          }
        }
      }
      // Each committed order has its own durable ORDER_CREATED outbox event.
      const orders = await tx.order.findMany({ where: { batchId: id, userId }, select: fields, orderBy: { id: 'asc' } });
      return { batchId: id, orders };
    }, { timeout: 30000, maxWait: 10000 });
  }

  private async quote(tx: Prisma.TransactionClient, dto: OrderSettingsDto) {
    const scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : null;
    if (scheduledAt && scheduledAt.getTime() < Date.now() + 30_000)
      throw new DomainError(
        "INVALID_SCHEDULE_TIME",
        "order.schedule_too_soon",
        422,
      );
    if (scheduledAt && scheduledAt.getTime() > Date.now() + 90 * 86400_000)
      throw new DomainError(
        "INVALID_SCHEDULE_TIME",
        "order.schedule_too_far",
        422,
      );
      const service = await tx.service.findFirst({
        where: {
          id: dto.serviceId,
          adminEnabled: true,
          providerEnabled: true,
          systemEnabled: true, category:{enabled:true},
        },
      });
      if (!service)
        throw new DomainError(
          "SERVICE_UNAVAILABLE",
          "service.not_available",
          409,
        );
      const lossProtection = await tx.systemSetting.findUnique({
        where: { key: "PREVENT_LOSS_SALES" },
      });
      const commentLines = (dto.comments ?? "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      const customComments = service.providerType === "Custom Comments";
      if (customComments && (!commentLines.length || commentLines.length !== dto.quantity))
        throw new DomainError("INVALID_COMMENTS", "order.invalid_comments", 422);
      if (!customComments && commentLines.length)
        throw new DomainError("INVALID_COMMENTS", "order.invalid_comments", 422);
      if (
        !await freshCatalog(tx) || !safeRate(service.providerRate,service.sellingRate,
          lossProtection?.value === false ? new Prisma.Decimal(0) : service.minimumSafeMargin)
      )
        throw new DomainError(
          "SERVICE_PRICE_UPDATED",
          "service.price_updated",
          409,
          { sellingRate: service.sellingRate.toNumber() },
        );
      if (dto.quantity < service.min || dto.quantity > service.max)
        throw new DomainError(
          "ORDER_QUANTITY_OUT_OF_RANGE",
          "order.quantity_out_of_range",
          422,
          { min: service.min, max: service.max },
        );
      const charge = service.sellingRate
        .mul(dto.quantity)
        .div(1000)
        .toDecimalPlaces(2, Prisma.Decimal.ROUND_UP);
      const cost = service.providerRate
        .mul(dto.quantity)
        .div(1000)
        .toDecimalPlaces(2, Prisma.Decimal.ROUND_UP);
      return { service, charge, cost, scheduledAt, comments: customComments ? commentLines.join("\n") : null };
  }

  private async insertOrder(
    tx: Prisma.TransactionClient, userId: string, link: string, quantity: number, idempotencyKey: string,
    quote: Awaited<ReturnType<OrdersService['quote']>>, batchId?: string,
  ) {
      const { service, charge, cost, scheduledAt, comments } = quote;
      const publicId = `SVN-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 5).toUpperCase()}`;
      const created = await tx.order.create({
        data: {
          publicId,
          userId,
          serviceId: service.id,
          idempotencyKey,
          link, quantity, comments, batchId,
          providerRateSnapshot: service.providerRate,
          sellingRateSnapshot: service.sellingRate,
          costAmount: cost,
          chargeAmount: charge,
          status: scheduledAt ? "SCHEDULED" : "FUNDS_RESERVED",
          scheduledAt,
        },
      });
      await this.wallets.reserve(
        tx,
        userId,
        charge,
        created.id,
        `reserve:${created.id}`,
      );
      await tx.orderStatusHistory.create({
        data: {
          orderId: created.id,
          fromStatus: "CREATED",
          toStatus: scheduledAt ? "SCHEDULED" : "FUNDS_RESERVED",
        },
      });
      await tx.outboxEvent.create({
        data: {
          aggregateType: "ORDER",
          aggregateId: created.id,
          eventType: "ORDER_CREATED",
          payload: { orderId: created.id },
        },
      });
      return created;
  }
  get(userId: string, publicId: string) {
    return this.prisma.order.findFirstOrThrow({
      where: { publicId, userId, AND: [userVisibleOrderWhere()] },
      include: {
        service: {select:{displayName:true,category:{select:{name:true}}}},
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    });
  }
  async list(
    userId: string,
    group?: string,
    query?: { search?: string; status?: string; page?: number; limit?: number },
  ) {
    const statusFilter =
      query?.status && query.status !== "ALL" && Object.values(OrderStatus).includes(query.status as OrderStatus)
        ? (query.status as OrderStatus)
        : undefined;

    const trimmedSearch = query?.search?.trim();

    const where: Prisma.OrderWhereInput = {
      userId,
      AND: [userVisibleOrderWhere()],
      ...(group ? { service: { category: { name: group } } } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(trimmedSearch
        ? {
            OR: [
              { batchId: { equals: trimmedSearch } },
              { publicId: { contains: trimmedSearch, mode: "insensitive" } },
              { link: { contains: trimmedSearch, mode: "insensitive" } },
              { comments: { contains: trimmedSearch, mode: "insensitive" } },
              { service: { displayName: { contains: trimmedSearch, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    if (query?.page !== undefined || query?.limit !== undefined) {
      const page = Math.max(1, Number(query?.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(query?.limit) || 10));
      const [items, total] = await this.prisma.$transaction([
        this.prisma.order.findMany({
          where,
          include: {
            service: {
              select: {
                displayName: true,

                category: { select: { name: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
        this.prisma.order.count({ where }),
      ]);
      return { items, total, page, pageSize: limit };
    }

    return this.prisma.order.findMany({
      where,
      include: {
        service: {
          select: {
            displayName: true,

            category: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }
  async cancelScheduled(userId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${id} AND "userId" = ${userId} FOR UPDATE`;
      const order = await tx.order.findFirst({
        where: { id, userId, status: "SCHEDULED" },
      });
      if (!order)
        throw new DomainError(
          "SCHEDULE_CANCEL_NOT_ALLOWED",
          "order.schedule_cancel_not_allowed",
          409,
        );
      await this.wallets.release(
        tx,
        userId,
        order.chargeAmount,
        order.id,
        "Hủy lịch chạy đơn",
      );
      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: "CANCELED",
          publicMessage: "Lịch chạy đã hủy và số dư giữ đã được hoàn lại.",
          nextRetryAt: null,
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: "SCHEDULED",
          toStatus: "CANCELED",
          reasonCode: "CUSTOMER_CANCELED_SCHEDULE",
        },
      });
      return updated;
    });
  }
}
