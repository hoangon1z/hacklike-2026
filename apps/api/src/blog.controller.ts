import { Body, Controller, Get, Header, NotFoundException, Param, Put } from '@nestjs/common';
import { IsBoolean, IsString, Matches, MaxLength } from 'class-validator';
import { UserRole } from '@prisma/client';
import { PrismaService } from './prisma/prisma.service';
import { Roles } from './auth/roles.decorator';
import { Public } from './auth/public.decorator';
import { CurrentUser } from './auth/current-user.decorator';
import type { AuthUser } from './auth/auth.types';

const prefix = 'PUBLIC_BLOG:';
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
class Article {
  @Matches(slugPattern) @MaxLength(100) slug!: string;
  @IsString() @Matches(/\S/) @MaxLength(120) title!: string;
  @IsString() @Matches(/\S/) @MaxLength(240) description!: string;
  @IsString() @Matches(/\S/) @MaxLength(30000) body!: string;
  @IsBoolean() published!: boolean;
}

@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin/blog')
export class BlogAdminController {
  constructor(private readonly db: PrismaService) {}

  @Get()
  async list() {
    const rows = await this.db.systemSetting.findMany({
      where: { key: { startsWith: prefix } }, select: {value:true}, orderBy: {updatedAt:'desc'},
    });
    return {success:true, data:rows.map(row=>row.value)};
  }

  @Put()
  async save(@Body() post: Article, @CurrentUser() user: AuthUser) {
    const key = prefix + post.slug;
    const data = {value:{...post}, updatedBy:user.sub};
    await this.db.systemSetting.upsert({where:{key}, create:{key,...data}, update:data});
    return {success:true, data:post};
  }
}

function escape(text:string) {
  return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}

@Public()
@Controller('public-content')
export class PublicBlogController {
  constructor(private readonly db: PrismaService) {}

  private get origin() {
    const url = process.env.PUBLIC_SITE_URL;
    return url && /^https?:\/\/[a-z0-9.-]+(:\d+)?\/?$/i.test(url) ? new URL(url).origin : '';
  }

  private async published(slug?:string) {
    const rows = await this.db.systemSetting.findMany({
      where:{key:slug ? prefix+slug : {startsWith:prefix}, value:{path:['published'],equals:true}},
      select:{value:true,updatedAt:true},orderBy:{updatedAt:'desc'},
    });
    return rows.map(row=>({...row.value as unknown as Article, modified:row.updatedAt.toISOString()}));
  }

  @Get('blog-sitemap.xml')
  @Header('Content-Type','application/xml; charset=utf-8')
  async sitemap() {
    const urls = this.origin ? (await this.published()).map(post=>
      `<url><loc>${this.origin}/blog/${escape(post.slug)}</loc><lastmod>${post.modified}</lastmod></url>`) : [];
    if (this.origin) urls.unshift(`<url><loc>${this.origin}/blog</loc></url>`);
    return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
  }

  @Get(['blog','blog/:slug'])
  @Header('Content-Type','text/html; charset=utf-8')
  async page(@Param('slug') slug?:string) {
    if (slug && !slugPattern.test(slug)) throw new NotFoundException();
    const posts = await this.published(slug);
    const post = slug ? posts[0] : undefined;
    if (slug && !post) throw new NotFoundException();
    const title = post?.title ?? 'Blog và hướng dẫn';
    const description = post?.description ?? 'Hướng dẫn kiểm tra liên kết, đọc bảng giá và theo dõi đơn hàng trên Hacklike43.';
    const url = this.origin + '/blog' + (slug ? '/'+slug : '');
    const image = this.origin + '/optimized/share.jpg';
    const schema = {
      '@context':'https://schema.org','@type':post?'BlogPosting':'Blog',url,image,description,
      headline:title,name:title,inLanguage:'vi-VN',dateModified:post?.modified,
      author:{'@type':'Organization',name:'Hacklike43',url:this.origin+'/'},
    };
    const content = post ? post.body.split(/\n\s*\n/).map(part=>`<p>${escape(part)}</p>`).join('')
      : posts.map(item=>`<section><h2><a href="/blog/${escape(item.slug)}">${escape(item.title)}</a></h2><p>${escape(item.description)}</p></section>`).join('');
    return `<!doctype html><html lang="vi"><head><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <title>${escape(title)} | Hacklike43</title><meta name="description" content="${escape(description)}">
      <link rel="stylesheet" href="/blog.css"><link rel="icon" href="/favicon.ico">
      ${this.origin ? `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">
      <meta property="og:image" content="${image}"><meta name="twitter:card" content="summary_large_image">
      <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>` : '<meta name="robots" content="noindex">'}
      <meta property="og:type" content="${post?'article':'website'}"><meta property="og:title" content="${escape(title)}">
      <meta property="og:description" content="${escape(description)}"></head>
      <body><main><nav><a href="/">Hacklike43</a> / <a href="/blog">Blog</a></nav>
      <h1>${escape(title)}</h1><p>${escape(description)}</p>${content}
      <footer><h2>Hướng dẫn thực hành</h2>
      <a href="/huong-dan">Đặt dịch vụ và kiểm tra đơn đang chờ</a>
      <a href="/bang-gia">Tính tổng tiền khi đặt nhiều bài</a>
      <a href="/facebook">Chia đều cảm xúc cho bài viết Facebook</a>
      <a href="/lien-he">Liên hệ hỗ trợ</a></footer></main></body></html>`;
  }
}
