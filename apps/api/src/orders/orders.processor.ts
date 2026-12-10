import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { OnModuleInit } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { ProviderService, ProviderStatus, ProviderRequestError, ProviderHistoryOrder } from "../provider/provider.service";
import { WalletsService } from "../wallets/wallets.service";
import { NotificationsService } from "../notifications/notifications.service";
import { providerBalanceVnd } from "../shared/provider-money";

// Keep provider-bound jobs strictly sequential and spaced out. The provider may
// treat bursts of add-order requests as an attack and block the server IP.
@Processor("orders", { concurrency: 1, limiter: { max: 1, duration: 5_000 } })
export class OrderProcessor extends WorkerHost implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly provider: ProviderService,
    private readonly wallets: WalletsService,
    private readonly notifications: NotificationsService,
    @InjectQueue("orders") private readonly queue: Queue,
  ) {
    super();
  }
  async onModuleInit() {
    await this.queue.add(
      "recover",
      {},
      {
        jobId: "orders-recovery",
        repeat: { every: 60_000 },
        removeOnComplete: 20,
        removeOnFail: 100,
      },
    );
  }
  async process(job: Job<{ orderId: string }>) {
    if (job.name === "recover") return this.recoverInterruptedOrders();
    if (job.name === "status-batch") return this.syncStatusBatch((job.data as unknown as { orderIds: string[] }).orderIds);
    if (job.name === "status") return this.syncStatus(job.data.orderId);
    if (job.name !== "submit") return;
    const order = await this.prisma.order.findUnique({
      where: { id: job.data.orderId },
      include: { service: true },
    });
    if (
      order?.status === "SCHEDULED" &&
      order.scheduledAt &&
      order.scheduledAt.getTime() > Date.now()
    ) {
      await this.queue.add(
        "submit",
        { orderId: order.id },
        {
          jobId: `scheduled-${order.id}`,
          delay: order.scheduledAt.getTime() - Date.now(),
          removeOnComplete: true,
        },
      );
      return;
    }
    if (
      !order ||
      order.providerOrderId ||
      ![
        "SCHEDULED",
        "FUNDS_RESERVED",
        "QUEUED",
        "WAITING_PROVIDER_BALANCE",
        "WAITING_PROVIDER_SYNC",
      ].includes(order.status)
    )
      return;
    let balance: { balance: string; currency: string };
    let availableVnd;
    try {
      balance = await this.provider.balance();
      const exchangeRate = await this.prisma.systemSetting.findUnique({where:{key:"PROVIDER_RATE_MULTIPLIER"}});
      availableVnd = providerBalanceVnd(balance.balance,balance.currency,Number(exchangeRate?.value??25000));
    } catch (error) {
      await this.prisma.order.updateMany({
        where: { id: order.id, status: order.status, providerOrderId: null },
        data: {
          status: "WAITING_PROVIDER_SYNC",
          nextRetryAt: new Date(Date.now() + 180_000),
          publicMessage: "Đơn đã được tiếp nhận và đang chờ hệ thống xử lý.",
        },
      });
      await this.queue.add(
        "submit",
        { orderId: order.id },
        {
          jobId: `retry-${order.id}-${Date.now()}`,
          delay: 180_000,
          removeOnComplete: true,
        },
      );
      return;
    }
    await this.notifications.observeProviderBalance(
      balance.balance,
      balance.currency,
      order.costAmount,
      order.publicId,
    );
    if (availableVnd.lt(order.costAmount)) {
      await this.prisma.order.updateMany({
        where: { id: order.id, status: order.status, providerOrderId: null },
        data: {
          status: "WAITING_PROVIDER_BALANCE",
          nextRetryAt: new Date(Date.now() + 180_000),
        },
      });
      await this.queue.add(
        "submit",
        { orderId: order.id },
        {
          jobId: `balance-${order.id}-${Date.now()}`,
          delay: 180_000,
          removeOnComplete: true,
        },
      );
      return;
    }
    if (order.service.providerRate.gt(order.sellingRateSnapshot)) {
      await this.prisma.order.updateMany({
        where: { id: order.id, status: order.status, providerOrderId: null },
        data: {
          status: "PRICE_CONFLICT",
          publicMessage: "Đơn đang được kiểm tra. Bạn không cần tạo lại đơn.",
        },
      });
      return;
    }
    const token = randomUUID();
    // Claim and audit must commit together before any external request.
    const attempt = await this.prisma.$transaction(async tx => {
      const claimed = await tx.order.updateMany({
        where: {
          id: order.id, providerOrderId: null,
          OR: [{ status: { not: "SCHEDULED" } }, { scheduledAt: { lte: new Date() } }],
          status: { in: ["SCHEDULED", "FUNDS_RESERVED", "QUEUED", "WAITING_PROVIDER_BALANCE", "WAITING_PROVIDER_SYNC"] },
        },
        data: { status: "SUBMITTING", submissionToken: token, nextRetryAt: null },
      });
      if (claimed.count !== 1) return null;
      return tx.orderSubmissionAttempt.create({
        data: {
          orderId: order.id,
          attempt: (await tx.orderSubmissionAttempt.count({ where: { orderId: order.id } })) + 1,
          requestStartedAt: new Date(),
        },
      });
    });
    if (!attempt) return;
    let response: { order: string | number };
    try {
      response = await this.provider.addOrder(
        order.service.providerServiceId, order.link, order.quantity,
        order.comments ?? undefined, token,
      );
    } catch (error) {
      await this.recordSubmissionFailure(order.id, token, attempt.id, error);
      return;
    }
    // Do not classify database/wallet errors as provider failures. Save the receipt
    // separately so recovery can finish accounting without another add request.
    await this.acceptSubmission(order.id, token, String(response.order));
  }

  private async acceptSubmission(orderId: string, token: string, providerOrderId: string) {
    const claimed = await this.prisma.order.updateMany({
      where: { id: orderId, submissionToken: token, providerOrderId: null,
        status: { in: ["SUBMITTING", "SUBMISSION_UNKNOWN"] } },
      data: { providerOrderId },
    });
    if (claimed.count !== 1) return false;
    await this.finalizeSubmission(orderId);
    return true;
  }

  private async finalizeSubmission(orderId: string) {
    await this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId} FOR UPDATE`;
      const current = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
      if (!current.providerOrderId || !["SUBMITTING", "SUBMISSION_UNKNOWN"].includes(current.status)) return;
      await this.wallets.capture(tx, current.userId, current.chargeAmount, current.id);
      await tx.order.update({ where: { id: orderId }, data: {
        status: "SUBMITTED", nextRetryAt: null, publicMessage: null,
      } });
      const attempt = await tx.orderSubmissionAttempt.findFirst({where:{orderId},orderBy:{attempt:"desc"}});
      if (attempt) await tx.orderSubmissionAttempt.update({where:{id:attempt.id},data:{
        responseReceivedAt: new Date(), outcome: "ACCEPTED", safeErrorCode: null,
      }});
      await tx.orderStatusHistory.create({data:{orderId,fromStatus:current.status,toStatus:"SUBMITTED"}});
    });
  }

  private async recordSubmissionFailure(orderId: string, token: string, attemptId: string | undefined, error: unknown) {
    const message = error instanceof Error ? error.message : "UNKNOWN";
    const rejected = message.startsWith("PROVIDER_REJECTED:");
    const balance = rejected && /insufficient.*(?:balance|fund)|not enough.*(?:balance|fund)|(?:balance|fund).*(?:insufficient|not enough)|số dư.*không đủ|không đủ.*(?:số dư|tiền)/i.test(message);
    const notSent = message.startsWith("PROVIDER_NOT_SENT:") || [
      "PROVIDER_NOT_CONFIGURED", "PROVIDER_TRANSPORT_NOT_CONFIGURED", "PROVIDER_TRANSPORT_URL_MISMATCH",
    ].includes(message);
    // Retry only explicit, recognizable temporary rejections. A timeout/5xx
    // without a rejection still needs receipt/history reconciliation first.
    const temporary = rejected && !balance && /quá tải|overload|too many requests|rate limit|temporarily unavailable|server busy|order creation failed/i.test(message);
    const duplicate = rejected && /duplicate|already|trùng|active order with this link/i.test(message);
    const rejectionCode = duplicate ? "PROVIDER_DUPLICATE_REJECTED" : /quantity|minimum|maximum|\bmin\b|\bmax\b|số lượng/i.test(message) ? "PROVIDER_INVALID_QUANTITY"
      : /link|url|đường dẫn/i.test(message) ? "PROVIDER_INVALID_LINK"
      : /service|dịch vụ/i.test(message) ? "PROVIDER_INVALID_SERVICE"
      : /comment|bình luận/i.test(message) ? "PROVIDER_INVALID_COMMENTS"
      : "PROVIDER_REJECTED";
    const unknownCode = ["PROVIDER_INVALID_JSON", "PROVIDER_INVALID_RESPONSE", "PROVIDER_INVALID_ORDER_ID"].includes(message) ? message : "AMBIGUOUS_RESPONSE";
    const code = balance ? "PROVIDER_BALANCE" : notSent ? "PROVIDER_NOT_SENT" : rejected ? rejectionCode : unknownCode;
    await this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId} FOR UPDATE`;
      const current = await tx.order.findUniqueOrThrow({where:{id:orderId}});
      if (current.submissionToken !== token || current.providerOrderId || !["SUBMITTING", "SUBMISSION_UNKNOWN", "MANUAL_REVIEW"].includes(current.status)) return;
      if (current.status === "MANUAL_REVIEW") {
        // Also permit reclassification of old temporary rejections, but only
        // when a saved receipt belongs to the latest explicitly rejected attempt.
        const latest = await tx.orderSubmissionAttempt.findFirst({ where: { orderId }, orderBy: { attempt: "desc" } });
        if (!temporary || !attemptId || latest?.id !== attemptId || latest.outcome !== "REJECTED") return;
      }
      const temporaryRetries = temporary ? await tx.auditLog.count({ where: {
        entityType: "ORDER", entityId: orderId, action: "ORDER_AUTO_RETRY_TEMPORARY_REJECTION",
      } }) : 0;
      const retryTemporary = temporary && temporaryRetries < 5;
      const cancelBatchOrder = !!current.batchId && rejected && !balance && !temporary && !notSent;
      if (cancelBatchOrder) {
        await this.wallets.release(tx, current.userId, current.chargeAmount, orderId, "Nguồn từ chối đơn trong lô");
      }
      const status = cancelBatchOrder ? "CANCELED" : balance ? "WAITING_PROVIDER_BALANCE" : notSent || retryTemporary ? "WAITING_PROVIDER_SYNC"
        : rejected ? "MANUAL_REVIEW" : "SUBMISSION_UNKNOWN";
      const safeCode = temporary ? retryTemporary ? "PROVIDER_TEMPORARY_REJECTION" : "PROVIDER_TEMPORARY_RETRY_LIMIT" : code;
      const delay = retryTemporary ? Math.min(180_000 * 2 ** temporaryRetries, 1_800_000) : 180_000;
      const nextRetryAt = rejected && !balance && !retryTemporary ? null : new Date(Date.now() + delay);
      await tx.order.update({where:{id:orderId},data:{
        status, nextRetryAt,
        publicMessage: cancelBatchOrder ? "Nguồn từ chối đơn. Tiền giữ cho riêng đơn này đã được giải phóng." : retryTemporary ? "Nguồn đang tạm quá tải. Hệ thống sẽ tự động gửi lại, bạn không cần tạo đơn mới."
          : duplicate ? "Nguồn từ chối vì link này đang có đơn chưa hoàn thành. Vui lòng chờ đơn trước hoàn thành hoặc liên hệ hỗ trợ để hủy đơn và trả tiền giữ."
          : balance || notSent ? "Đơn đã được tiếp nhận và đang chờ xử lý."
          : "Đơn đang được kiểm tra. Bạn không cần tạo lại đơn.",
      }});
      if (retryTemporary) await tx.auditLog.create({ data: {
        action: "ORDER_AUTO_RETRY_TEMPORARY_REJECTION", entityType: "ORDER", entityId: orderId,
        after: { attemptId: attemptId ?? null, retry: temporaryRetries + 1, nextRetryAt: nextRetryAt!.toISOString() },
      } });
      if (attemptId) await tx.orderSubmissionAttempt.update({where:{id:attemptId},data:{
        responseReceivedAt: new Date(), outcome: balance ? "INSUFFICIENT_BALANCE" : notSent ? "NOT_SENT" : rejected ? "REJECTED" : "UNKNOWN", safeErrorCode:safeCode, providerHttpStatus: error instanceof ProviderRequestError ? error.httpStatus : null,
      }});
      if (current.status !== status) await tx.orderStatusHistory.create({data:{orderId,fromStatus:current.status,toStatus:status,reasonCode:safeCode}});
    });
  }

  private async reconcileSubmissions() {
    // Share a single account history snapshot across this recovery pass.
    let history: Promise<ProviderHistoryOrder[]> | undefined;
    const getHistory = () => history ??= this.provider.history();
    const orders = await this.prisma.order.findMany({
      where: {
        status: { in: ["SUBMITTING", "SUBMISSION_UNKNOWN"] },
        updatedAt: { lte: new Date(Date.now() - 120_000) },
        OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: new Date() } }],
      },
      include: { service: true }, orderBy: { updatedAt: "asc" }, take: 20,
    });
    for (const order of orders) {
      // Rotate failed lookups so a permanently unknown receipt cannot starve others.
      await this.prisma.order.updateMany({where:{id:order.id,status:order.status},data:{nextRetryAt:new Date(Date.now()+300_000)}});
      try {
        if (order.providerOrderId) { await this.finalizeSubmission(order.id); continue; }
        if (!order.submissionToken) continue;
        let response: { order: string | number };
        try {
          response = await this.provider.submissionReceipt(
            order.service.providerServiceId, order.link, order.quantity,
            order.comments ?? undefined, order.submissionToken,
          );
        } catch (error) {
          const message = error instanceof Error ? error.message : "UNKNOWN";
          if (message.startsWith("PROVIDER_REJECTED:") || message.startsWith("PROVIDER_NOT_SENT:")) {
            const attempt = await this.prisma.orderSubmissionAttempt.findFirst({where:{orderId:order.id},orderBy:{attempt:"desc"}});
            await this.recordSubmissionFailure(order.id, order.submissionToken, attempt?.id, error);
          } else {
            // A missing receipt is not a rejection. Account history provides a
            // second recovery path, including for submissions from the old transport.
            try {
              if (await this.reconcileFromHistory(order, await getHistory())) continue;
            } catch {
              // Auth failures, malformed/truncated history, and outages never authorize a resend.
            }
            await this.prisma.order.updateMany({where:{id:order.id,submissionToken:order.submissionToken,
              providerOrderId:null,status:{in:["SUBMITTING","SUBMISSION_UNKNOWN"]}},data:{
              status:"SUBMISSION_UNKNOWN",publicMessage:"Đơn đang được kiểm tra. Bạn không cần tạo lại đơn.",
            }});
          }
          continue;
        }
        await this.acceptSubmission(order.id, order.submissionToken, String(response.order));
      } catch {
        // Leave durable receipt/claim intact; the next recovery pass retries local work.
      }
    }
  }
  private async reconcileFromHistory(
    order: { id: string; submissionToken: string | null; service: { providerServiceId: string };
      link: string; quantity: number; comments: string | null },
    history: ProviderHistoryOrder[],
  ): Promise<boolean> {
    const token = order.submissionToken;
    if (!token || !history.length) return false;
    const attempt = await this.prisma.orderSubmissionAttempt.findFirst({
      where: { orderId: order.id }, orderBy: { attempt: "desc" },
    });
    if (!attempt) return false;
    const startedAt = attempt.requestStartedAt.getTime();
    const exact = history.filter(row => row.service === order.service.providerServiceId
      && row.link === order.link.trim() && row.quantity === order.quantity
      && row.comments === (order.comments ?? "").trim());
    // Existing assignments disambiguate intentionally repeated orders. Any other
    // unassigned matching row is a reason to stop rather than risk submitting twice.
    const assigned = exact.length ? await this.prisma.order.findMany({
      where: { providerOrderId: { in: exact.map(row => row.id) } },
      select: { providerOrderId: true },
    }) : [];
    const assignedIds = new Set(assigned.map(row => row.providerOrderId));
    const unassigned = exact.filter(row => !assignedIds.has(row.id));
    const candidates = unassigned.filter(row => row.createdAt.getTime() >= startedAt - 5_000
      && row.createdAt.getTime() <= startedAt + 120_000);
    if (candidates.length === 1 && unassigned.length === 1) {
      const source = candidates[0];
      // Another unresolved local order with the same payload and nearby send time
      // makes ownership ambiguous even if only one upstream row currently exists.
      const competing = await this.prisma.orderSubmissionAttempt.findFirst({ where: {
        orderId: { not: order.id },
        requestStartedAt: { gte: new Date(startedAt - 120_000), lte: new Date(startedAt + 120_000) },
        order: { providerOrderId: null, status: { in: ["SUBMITTING", "SUBMISSION_UNKNOWN"] },
          service: { providerServiceId: order.service.providerServiceId },
          link: order.link, quantity: order.quantity, comments: order.comments },
      } });
      if (competing) return false;
      const result = await this.provider.status(source.id);
      if (!["Pending", "Processing", "In progress", "Completed", "Partial", "Canceled"].includes(result.status)) return false;
      if (!await this.acceptSubmission(order.id, token, source.id)) return true;
      await this.prisma.auditLog.create({ data: {
        action: "ORDER_AUTO_RECONCILED_HISTORY", entityType: "ORDER", entityId: order.id,
        after: { providerOrderId: source.id, sourceCreatedAt: source.createdAt.toISOString(),
          attemptId: attempt.id, matchedFields: ["service", "link", "quantity", "comments", "submissionTime"] },
      } });
      await this.syncStatus(order.id, result);
      return true;
    }
    if (unassigned.length || Date.now() - startedAt < 15 * 60_000) return false;
    // A snapshot truncated before the attempt, empty/wrong-account history, or a
    // malformed response cannot be used as evidence of absence.
    if (Math.min(...history.map(row => row.createdAt.getTime())) > startedAt) return false;
    const anchor = await this.prisma.order.findFirst({ where: {
      providerOrderId: { in: history.map(row => row.id) },
    }, select: { id: true } });
    if (!anchor) return false;
    return this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${order.id} FOR UPDATE`;
      const current = await tx.order.findUniqueOrThrow({ where: { id: order.id } });
      if (current.submissionToken !== order.submissionToken || current.providerOrderId
        || !["SUBMITTING", "SUBMISSION_UNKNOWN"].includes(current.status)) return false;
      const retries = await tx.auditLog.count({ where: {
        entityType: "ORDER", entityId: order.id, action: "ORDER_AUTO_RETRY_HISTORY_ABSENT",
      } });
      if (retries >= 2) {
        await tx.order.update({ where: { id: order.id }, data: {
          nextRetryAt: new Date(Date.now() + 30 * 60_000),
          publicMessage: "Đơn chưa được nguồn xác nhận sau các lần gửi lại. Hệ thống tiếp tục đối soát; bạn không cần tạo lại đơn.",
        } });
        return true;
      }
      const previous = await tx.auditLog.findFirst({ where: {
        entityType: "ORDER", entityId: order.id, action: "ORDER_HISTORY_ABSENCE_OBSERVED",
        after: { path: ["submissionToken"], equals: token },
      }, orderBy: { createdAt: "asc" } });
      if (!previous) {
        await tx.auditLog.create({ data: {
          action: "ORDER_HISTORY_ABSENCE_OBSERVED", entityType: "ORDER", entityId: order.id,
          after: { submissionToken: order.submissionToken, historyRows: history.length },
        } });
        return false;
      }
      if (Date.now() - previous.createdAt.getTime() < 5 * 60_000) return false;
      // Keep the customer's existing reservation. A new submission token is only
      // created by the normal submit worker after this transaction commits.
      await tx.order.update({ where: { id: order.id }, data: {
        status: "WAITING_PROVIDER_SYNC", nextRetryAt: new Date(),
        publicMessage: "Đã đối soát chưa thấy đơn tại nguồn. Hệ thống đang tự động gửi lại.",
      } });
      await tx.orderStatusHistory.create({ data: {
        orderId: order.id, fromStatus: current.status, toStatus: "WAITING_PROVIDER_SYNC",
        reasonCode: "SOURCE_HISTORY_ABSENT_RETRY",
      } });
      await tx.auditLog.create({ data: {
        action: "ORDER_AUTO_RETRY_HISTORY_ABSENT", entityType: "ORDER", entityId: order.id,
        before: { status: current.status, submissionToken: order.submissionToken },
        after: { status: "WAITING_PROVIDER_SYNC", historyRows: history.length,
          attemptId: attempt.id, retry: retries + 1, firstObservedAt: previous.createdAt.toISOString() },
      } });
      return true;
    });
  }
  private async recoverInterruptedOrders() {
    await this.reconcileSubmissions();
    const now = new Date();
    const staleSubmittingBefore = new Date(Date.now() - 120_000);
    await this.prisma.order.updateMany({
      where: {
        status: "SUBMITTING",
        updatedAt: { lte: staleSubmittingBefore },
        providerOrderId: null,
      },
      data: {
        status: "SUBMISSION_UNKNOWN",
        nextRetryAt: null,
        publicMessage:
          "Nhà cung cấp chưa xác nhận kết quả gửi đơn. Đơn đang được đối soát để tránh gửi trùng; bạn không cần tạo lại đơn.",
      },
    });
    const waiting = await this.prisma.order.findMany({
      where: {
        status: { in: ["WAITING_PROVIDER_BALANCE", "WAITING_PROVIDER_SYNC"] },
        nextRetryAt: { lte: now },
      },
      select: { id: true },
      take: 200,
      orderBy: { nextRetryAt: "asc" },
    });
    const minute = Math.floor(Date.now() / 60_000);
    for (const order of waiting)
      await this.queue.add(
        "submit",
        { orderId: order.id },
        { jobId: `recovery-${order.id}-${minute}`, removeOnComplete: true },
      );
    const scheduled = await this.prisma.order.findMany({
      where: { status: "SCHEDULED", scheduledAt: { lte: now } },
      select: { id: true },
      take: 200,
      orderBy: { scheduledAt: "asc" },
    });
    for (const order of scheduled)
      await this.queue.add(
        "submit",
        { orderId: order.id },
        {
          jobId: `scheduled-recovery-${order.id}-${minute}`,
          removeOnComplete: true,
        },
      );
    const staleStatuses = await this.prisma.order.findMany({
      where: {
        status: { in: ["SUBMITTED", "IN_PROGRESS"] },
        updatedAt: { lte: new Date(Date.now() - 300_000) },
      },
      select: { id: true },
      take: 100,
      orderBy: { updatedAt: "asc" },
    });
    if (staleStatuses.length)
      await this.queue.add(
        "status-batch",
        { orderIds: staleStatuses.map(order => order.id) },
        { jobId: `status-batch-${minute}`, removeOnComplete: true },
      );
    return {
      waiting: waiting.length,
      scheduled: scheduled.length,
      statuses: staleStatuses.length,
    };
  }
  private async syncStatusBatch(orderIds: string[]) {
    const orders = await this.prisma.order.findMany({
      where: {
        id: { in: orderIds },
        providerOrderId: { not: null },
        status: { in: ["SUBMITTED", "IN_PROGRESS"] },
      },
      select: { id: true, providerOrderId: true },
      take: 100,
    });
    if (!orders.length) return;
    const results = await this.provider.statuses(orders.map(order => order.providerOrderId!));
    for (const order of orders) {
      const result = results[order.providerOrderId!];
      if (result && !result.error) await this.syncStatus(order.id, result);
    }
  }
  private async syncStatus(orderId: string, suppliedResult?: ProviderStatus) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (
      !order?.providerOrderId ||
      ["COMPLETED", "PARTIAL", "CANCELED", "REFUNDED"].includes(order.status)
    )
      return;
    try {
      const result = suppliedResult ?? await this.provider.status(order.providerOrderId);
      const map: Record<
        string,
        "SUBMITTED" | "IN_PROGRESS" | "COMPLETED" | "PARTIAL" | "CANCELED"
      > = {
        Pending: "SUBMITTED",
        Processing: "IN_PROGRESS",
        "In progress": "IN_PROGRESS",
        Completed: "COMPLETED",
        Partial: "PARTIAL",
        Canceled: "CANCELED",
      };
      const next = map[result.status] ?? "IN_PROGRESS";
      const remains = Math.max(
        0,
        Math.min(order.quantity, Number(result.remains) || 0),
      );
      await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${order.id} FOR UPDATE`;
        const current = await tx.order.findUniqueOrThrow({where:{id:order.id}});
        if (["COMPLETED", "PARTIAL", "CANCELED", "REFUNDED"].includes(current.status)) return;
        const finalStatus = next === "CANCELED" ? "REFUNDED" : next;
        await tx.order.update({
          where: { id: order.id },
          data: {
            status: finalStatus,
            remains,
            startCount: Number(result.start_count) || null,
          },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: current.status,
            toStatus: finalStatus,
          },
        });
        if (next === "CANCELED")
          await this.wallets.refund(
            tx,
            order.userId,
            order.chargeAmount,
            order.id,
            "Hoàn tiền đơn bị hủy",
          );
        if (next === "PARTIAL" && remains > 0)
          await this.wallets.refund(
            tx,
            order.userId,
            order.chargeAmount
              .mul(remains)
              .div(order.quantity)
              .toDecimalPlaces(2),
            order.id,
            "Hoàn tiền phần chưa thực hiện",
          );
      });
    } catch {}
  }
}
