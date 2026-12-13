import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
const sharp: typeof import('sharp').default = require('sharp');
import { BadRequestException, Header, NotFoundException, StreamableFile, UploadedFile, UseInterceptors, Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { IsUUID, IsBoolean, IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import { compare, hash } from 'bcryptjs';
import { UserRole } from '@prisma/client';
import { PrismaService } from './prisma/prisma.service';
import { CurrentUser } from './auth/current-user.decorator';
import { AuthUser } from './auth/auth.types';
import { Roles } from './auth/roles.decorator';
import { DomainError } from './shared/domain-error';
import { getUserHistoryCutoffDate, userVisibleOrderWhere } from './shared/user-history-retention';
import { AllowPasswordChange } from './auth/password-change.decorator';

const feedAuthor = { id: true, displayName: true, avatar: { select: { version: true } } } as const;
const commentFields = { id: true, body: true, createdAt: true, user: { select: feedAuthor } } as const;
class FeedLikeDto {
  @IsBoolean() liked!: boolean;
}
class FeedCommentDto {
  @IsString() @MinLength(1) @MaxLength(1000) body!: string;
  @IsUUID() requestId!: string;
}

class ProfileDto {
  @IsString() @MinLength(1) @MaxLength(80) displayName!: string;
}
class PasswordDto {
  @IsString() @MaxLength(128) currentPassword!: string;
  @IsString() @MinLength(12) @MaxLength(128) newPassword!: string;
}
class AnnouncementDto {
  @IsString() @MinLength(1) @MaxLength(160) title!: string;
  @IsString() @MinLength(1) @MaxLength(20000) content!: string;
  @IsIn(['NEWS', 'PROMOTION', 'NOTICE']) kind!: string;
  @IsBoolean() published!: boolean;
}

@Controller('account')
export class AccountController {
  constructor(private readonly db: PrismaService) {}
  @Get('dashboard') async dashboard(@CurrentUser() user: AuthUser) {
    const offset = 7 * 3600000;
    const localDay = new Date(Date.now() + offset); localDay.setUTCHours(0,0,0,0); localDay.setUTCDate(localDay.getUTCDate()-29);
    const from = new Date(localDay.getTime() - offset);
    const walletWhere = { wallet: { userId: user.sub } };
    const [deposits, captures, refunds, count, recent, chartRows, posts, legacy] = await Promise.all([
      this.db.walletTransaction.aggregate({where:{...walletWhere,type:'DEPOSIT'},_sum:{amount:true}}),
      this.db.walletTransaction.aggregate({where:{...walletWhere,type:'ORDER_CAPTURE'},_sum:{amount:true},_count:true}),
      this.db.walletTransaction.aggregate({where:{...walletWhere,type:'REFUND'},_sum:{amount:true}}),
      this.db.order.count({where:{userId:user.sub}}),
      this.db.order.count({where:{userId:user.sub,createdAt:{gte:from}}}),
      this.db.walletTransaction.findMany({where:{...walletWhere,type:{in:['ORDER_CAPTURE','REFUND']},createdAt:{gte:from}},select:{amount:true,createdAt:true}}),
      this.db.announcement.findMany({
        where: { published: true }, orderBy: { createdAt: 'desc' }, take: 30,
        include: { author: { select: feedAuthor }, likes: { where: { userId: user.sub }, select: { userId: true } },
          _count: { select: { likes: true, comments: true } } },
      }),
      this.db.legacyUserImport.findUnique({where:{userId:user.sub},select:{historicalDeposited:true}}),
    ]);
    const spending = Math.max(0,-Number(captures._sum.amount??0)-Number(refunds._sum.amount??0));
    const daily = Array.from({length:30},(_,i)=>({date:new Date(localDay.getTime()+i*86400000).toISOString().slice(0,10),amount:0}));
    for(const row of chartRows){const bucket=daily.find(x=>x.date===new Date(row.createdAt.getTime()+offset).toISOString().slice(0,10));if(bucket)bucket.amount-=Number(row.amount);}
    return {success:true,data:{totalDeposited:Number(deposits._sum.amount??0)+Number(legacy?.historicalDeposited??0),historicalDeposited:Number(legacy?.historicalDeposited??0),totalSpent:spending,orderCount:count,newOrders:recent,averageOrder:captures._count?spending/captures._count:0,daily,posts:posts.map(({likes,_count,...post})=>({...post,liked:likes.length>0,likeCount:_count.likes,commentCount:_count.comments}))}};
  }
  private async requirePublished(id: string) {
    if (!await this.db.announcement.findFirst({ where: { id, published: true }, select: { id: true } }))
      throw new NotFoundException();
  }

  @Put('feed/:id/like')
  async like(@CurrentUser() user: AuthUser, @Param('id') postId: string, @Body() dto: FeedLikeDto) {
    await this.requirePublished(postId);
    const key = { postId, userId: user.sub };
    if (dto.liked) await this.db.announcementLike.createMany({ data: [key], skipDuplicates: true });
    else await this.db.announcementLike.deleteMany({ where: key });
    return { success: true, data: { liked: dto.liked, likeCount: await this.db.announcementLike.count({ where: { postId } }) } };
  }

  @Get('feed/:id/comments')
  async comments(@Param('id') postId: string, @Query('before') before?: string) {
    await this.requirePublished(postId);
    const rows = await this.db.announcementComment.findMany({
      where: { postId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...(before ? { cursor: { id: before }, skip: 1 } : {}), take: 21, select: commentFields,
    });
    return { success: true, data: { items: rows.slice(0, 20), more: rows.length > 20 } };
  }

  @Post('feed/:id/comments')
  async addComment(@CurrentUser() user: AuthUser, @Param('id') postId: string, @Body() dto: FeedCommentDto) {
    await this.requirePublished(postId);
    const body = dto.body.trim();
    if (!body) throw new BadRequestException('EMPTY_COMMENT');
    const key = { postId, userId: user.sub, requestId: dto.requestId };
    await this.db.announcementComment.createMany({ data: [{ ...key, body }], skipDuplicates: true });
    const [item, commentCount] = await this.db.$transaction([
      this.db.announcementComment.findUniqueOrThrow({ where: { postId_userId_requestId: key }, select: commentFields }),
      this.db.announcementComment.count({ where: { postId } }),
    ]);
    return { success: true, data: { item, commentCount } };
  }

  @Get('feed/:id/author-avatar/:version')
  @Header('Cache-Control', 'private, no-store')
  async feedAvatar(@Param('id') postId: string, @Param('version') version: string) {
    const avatar = await this.db.userAvatar.findFirst({
      where: { version, user: { OR: [
        { announcements: { some: { id: postId, published: true } } },
        { feedComments: { some: { postId, post: { published: true } } } },
      ] } }, select: { image: true },
    });
    if (!avatar) throw new NotFoundException();
    return new StreamableFile(Buffer.from(avatar.image), { type: 'image/webp' });
  }

  @Post('avatar')
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } }))
  async uploadAvatar(@CurrentUser() user: AuthUser, @UploadedFile() file?: { buffer: Buffer }) {
    if (!file) throw new BadRequestException('INVALID_IMAGE');
    let image: Buffer;
    try {
      const decoder = sharp(file.buffer, { limitInputPixels: 20_000_000 });
      const info = await decoder.metadata();
      if (!['jpeg', 'png', 'webp'].includes(info.format || '') || (info.pages || 1) > 1)
        throw new Error('Unsupported image');
      image = await decoder.rotate().resize(256, 256, { fit: 'cover' }).webp({ quality: 85 }).toBuffer();
    } catch {
      throw new BadRequestException('INVALID_IMAGE');
    }
    const avatar = { version: randomUUID(), image: new Uint8Array(image) };
    const data = await this.db.userAvatar.upsert({
      where: { userId: user.sub }, update: avatar, create: { userId: user.sub, ...avatar },
      select: { version: true },
    });
    return { success: true, data };
  }

  @Get('avatar/:version')
  @Header('Cache-Control', 'private, no-store')
  async avatar(@CurrentUser() user: AuthUser, @Param('version') version: string) {
    const avatar = await this.db.userAvatar.findFirst({
      where: { userId: user.sub, version }, select: { image: true },
    });
    if (!avatar) throw new NotFoundException();
    return new StreamableFile(Buffer.from(avatar.image), { type: 'image/webp' });
  }

  @Patch('profile') async profile(@CurrentUser() user: AuthUser,@Body() dto: ProfileDto) {
    if(!dto.displayName.trim())throw new DomainError('INVALID_PROFILE','profile.invalid',422);
    return {success:true,data:await this.db.user.update({where:{id:user.sub},data:{displayName:dto.displayName.trim()},select:{id:true,email:true,displayName:true}})};
  }
  @AllowPasswordChange()
  @Patch('password') async password(@CurrentUser() user: AuthUser,@Body() dto: PasswordDto) {
    const account=await this.db.user.findUniqueOrThrow({where:{id:user.sub}});
    if(!await compare(dto.currentPassword,account.passwordHash))throw new DomainError('WRONG_PASSWORD','profile.wrong_password',422);
    if(Buffer.byteLength(dto.newPassword,'utf8')>72)throw new DomainError('PASSWORD_TOO_LONG','profile.password_too_long',422);
    if(await compare(dto.newPassword,account.passwordHash))throw new DomainError('PASSWORD_UNCHANGED','profile.password_unchanged',422);
    const passwordHash=await hash(dto.newPassword,12);
    await this.db.$transaction([this.db.user.update({where:{id:user.sub},data:{passwordHash,passwordChangeRequired:false,tokenVersion:{increment:1}}}),this.db.refreshSession.updateMany({where:{userId:user.sub,revokedAt:null},data:{revokedAt:new Date()}})]);
    return {success:true,data:{updated:true}};
  }
  @Get('notifications') async notifications(@CurrentUser() user: AuthUser) {
    const cutoff = getUserHistoryCutoffDate();
    const [history, payments, posts] = await Promise.all([
      this.db.orderStatusHistory.findMany({where:{createdAt:{gte:cutoff},order:{userId:user.sub,AND:[userVisibleOrderWhere()]}},include:{order:{select:{publicId:true,publicMessage:true,service:{select:{category:{select:{name:true}}}}}}},orderBy:{createdAt:'desc'},take:50}),
      this.db.walletTransaction.findMany({where:{createdAt:{gte:cutoff},wallet:{userId:user.sub},type:{in:['DEPOSIT','DEPOSIT_BONUS','REFUND']}},orderBy:{createdAt:'desc'},take:30}),
      this.db.announcement.findMany({where:{published:true},orderBy:{createdAt:'desc'},take:30}),
    ]);
    const events=[...history.map(x=>({id:`order:${x.id}`,title:`Đơn ${x.order.publicId}`,status:x.toStatus,content:'Trạng thái đơn hàng đã được cập nhật.',createdAt:x.createdAt,href:`/orders?group=${encodeURIComponent(x.order.service.category.name)}`})),...payments.map(x=>({id:`wallet:${x.id}`,title:x.type==='DEPOSIT'?'Nạp tiền thành công':x.type==='DEPOSIT_BONUS'?'Đã cộng thưởng nạp đầu tháng':'Hoàn tiền đơn hàng',content:`${Number(x.amount).toLocaleString('vi-VN')} VND đã được cộng vào tài khoản.`,createdAt:x.createdAt,href:'/deposit'})),...posts.map(x=>({id:`post:${x.id}:${x.updatedAt.getTime()}`,title:x.title,content:x.content,createdAt:x.updatedAt,href:'/dashboard'}))].sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime()).slice(0,60);
    const reads=await this.db.notificationRead.findMany({where:{userId:user.sub,eventId:{in:events.map(x=>x.id)}}});
    return {success:true,data:events.map(x=>({...x,read:reads.some(r=>r.eventId===x.id)}))};
  }
  @Post('notifications/read') async read(@CurrentUser() user: AuthUser) {
    const {data}=await this.notifications(user);
    await this.db.notificationRead.createMany({data:data.map(x=>({userId:user.sub,eventId:x.id})),skipDuplicates:true});
    return {success:true,data:{updated:true}};
  }
}

@Roles(UserRole.ADMIN,UserRole.SUPER_ADMIN)
@Controller('admin/announcements')
export class AnnouncementsController {
  constructor(private readonly db: PrismaService) {}
  @Get() async list(){return {success:true,data:await this.db.announcement.findMany({orderBy:{createdAt:'desc'},take:100})};}
  @Post() async create(@CurrentUser() user:AuthUser,@Body() dto:AnnouncementDto){return {success:true,data:await this.db.announcement.create({data:{...dto,authorId:user.sub}})};}
  @Patch(':id') async update(@Param('id') id:string,@Body() dto:AnnouncementDto){return {success:true,data:await this.db.announcement.update({where:{id},data:dto})};}
}
