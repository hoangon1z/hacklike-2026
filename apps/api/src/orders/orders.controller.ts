import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { CreateOrderDto, CreateOrderBatchDto } from "./dto/create-order.dto";
import { OrdersService } from "./orders.service";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthUser } from "../auth/auth.types";
function customerOrder<T>(result:T) {
  return JSON.parse(JSON.stringify(result,(key,value)=>
    ['providerRateSnapshot','costAmount','submissionToken','providerOrderId','idempotencyKey'].includes(key)?undefined:value));
}
@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Post() async create(
    @Body() dto: CreateOrderDto,
    @Headers("idempotency-key") key: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      success: true,
      data: customerOrder(await this.orders.create(user.sub, key ?? "", dto)),
    };
  }
  @Post('batch') async createBatch(
    @Body() dto: CreateOrderBatchDto,
    @Headers('idempotency-key') key: string | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    return { success: true, data: customerOrder(await this.orders.createBatch(user.sub, key ?? '', dto)) };
  }
  @Get() async list(
    @CurrentUser() user: AuthUser,
    @Query("group") group?: string,
    @Query("search") search?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return {
      success: true,
      data: customerOrder(await this.orders.list(user.sub, group, {
        search,
        status,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
      })),
    };
  }
  @Get(":id") async get(
    @Param("id") id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return { success: true, data: customerOrder(await this.orders.get(user.sub, id)) };
  }
  @Patch(":id/cancel-schedule") async cancelSchedule(
    @Param("id") id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      success: true,
      data: customerOrder(await this.orders.cancelScheduled(user.sub, id)),
    };
  }
}
