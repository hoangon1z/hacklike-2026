import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, CheckCircle2, ExternalLink, FileText, Layers, Link2, ListChecks, MessageCircle, ThumbsUp, X } from 'lucide-react';
import './style.css';

type Post = { id: string; url: string; title: string; detail: string; image?: string; sample?: boolean };
const catalog = [
  { id:'10432027001', name:'Nhà Gỗ Studio', titles:['Một buổi tối ở căn nhà gỗ','Bộ quà tặng mùa đông','Góc nhỏ bên cây thông'], pictures:['winter-night','gifts','snowman'] },
  { id:'10432027002', name:'Tiệm Quà Tháng Mười Hai', titles:['Mở hộp bộ quà Giáng sinh','Lịch nhận quà tại tiệm','Một góc tiệm lên đèn'], pictures:['gifts','snowman','winter-night'] },
];
const pages = catalog.map(page => ({...page, posts:page.titles.map((title,i):Post=>({
  id:page.id+'-'+i,url:'https://www.facebook.com/'+page.id+'/posts/'+(10001+i),title,detail:page.name+' · '+(9-i)+'/12',
  image:'./'+page.pictures[i]+'.webp',sample:true
}))}));
const money=(n:number)=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(n);
const servers={like:[{name:'Server 1',rate:25},{name:'Server 2',rate:35}],comment:[{name:'Server 1',rate:150},{name:'Server 2',rate:200}]};
function parseLink(raw:string): Post {
  const url=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw);
  if(!['facebook.com','www.facebook.com','m.facebook.com','fb.watch'].includes(url.hostname)||url.username||url.password||url.port||!['https:','http:'].includes(url.protocol))throw Error('Hãy nhập liên kết bài viết Facebook.');
  const known=pages.flatMap(p=>p.posts).find(p=>new URL(p.url).pathname===url.pathname);
  if(known)return known;
  if(url.hostname!=='fb.watch' && !/\/(posts|videos|reel|permalink|share)\/.+/.test(url.pathname) && !url.searchParams.get('story_fbid') && !url.searchParams.get('fbid') && !url.searchParams.get('v'))throw Error('Đây chưa phải link bài viết. Mở bài trên Facebook → Chia sẻ → Sao chép liên kết.');
  url.hash=''; url.protocol='https:';url.searchParams.delete('fbclid');
  if(url.hostname==='m.facebook.com'||url.hostname==='facebook.com')url.hostname='www.facebook.com';
  return {id:url.href,url:url.href,title:'Bài viết từ liên kết',detail:'Chưa có dữ liệu xem trước. Mở Facebook để kiểm tra.'};
}
function App(){
 const [tab,tabTo]=useState<'page'|'link'>('page'),[pageId,setPageId]=useState(''),[page,setPage]=useState<typeof pages[number]|null>(null);
 const [links,setLinks]=useState(''),[posts,setPosts]=useState<Post[]>([]),[selected,select]=useState<Post[]>([]);
 const [error,err]=useState(''),[service,setService]=useState<'like'|'comment'>('like'),[server,serverTo]=useState(0),[qty,quantity]=useState('100'),[comments,setComments]=useState(''),[receipt,showReceipt]=useState(false);
 const visible=tab==='page'?page?.posts??[]:posts;
 const n=Number(qty),valid=Number.isInteger(n)&&n>=1&&n<=10000,price=servers[service][server].rate,total=valid?selected.length*n*price:0;
 const ready=valid&&selected.length>0&&(service==='like'||!!comments.trim());
 function add(incoming:Post[]){select(old=>[...new Map([...old,...incoming].map(p=>[p.id,p])).values()])}
 function toggle(p:Post){selected.some(s=>s.id===p.id)?select(old=>old.filter(s=>s.id!==p.id)):add([p])}
 function findPage(value:string){const found=pages.find(p=>p.id===value.trim()||p.name.toLocaleLowerCase()===value.trim().toLocaleLowerCase()||['https://www.facebook.com/'+p.id,'https://facebook.com/'+p.id].includes(value.trim().replace(/\/$/,'')));setPage(found??null);err(found?'':'Demo có hai Fanpage mẫu. Chọn một trang bên dưới để thử.')}
 function preview(text:string){const rows=text.trim().split(/\s+/).filter(Boolean);if(!rows.length){err('Dán ít nhất một link để xem trước.');return}const incoming:Post[]=[],errors:string[]=[];rows.forEach((row,i)=>{try{incoming.push(parseLink(row))}catch(e){errors.push('Link '+(i+1)+': '+(e instanceof TypeError?'Địa chỉ không hợp lệ.':(e as Error).message))}});setPosts([...new Map(incoming.map(p=>[p.id,p])).values()]);err(errors.join(' '))}
 return <><header><div className="bar"><b>HACKLIKE43</b><span>Demo trải nghiệm</span></div></header><main>
 <div className="intro"><div className="symbol"><Layers/></div><div><h1>Đặt dịch vụ Facebook</h1><p>Chọn bài viết, cấu hình dịch vụ và kiểm tra tổng tiền trước khi đặt.</p></div></div>
 {receipt?<section className="done"><CheckCircle2 size={42}/><h2>Đã tạo đơn thử nghiệm</h2><p>{selected.length} bài · {n} {service==='like'?'lượt thích':'bình luận'}/bài · {servers[service][server].name}</p><strong>{money(total)}</strong><p>Đơn mô phỏng, không trừ tiền và không gửi tới nhà cung cấp.</p><button onClick={()=>{showReceipt(false);select([])}}>Thử đơn khác <ArrowRight size={16}/></button></section>:
 <div className="layout"><div className="left"><section><h2>Chọn bài viết</h2><div className="tabs">{(['page','link'] as const).map(t=><button key={t} aria-pressed={t===tab} onClick={()=>{tabTo(t);err('')}}>{t==='page'?<Layers size={16}/>:<Link2 size={16}/>}{t==='page'?'Từ Fanpage':'Dán liên kết'}</button>)}</div>
 {tab==='page'?<><label htmlFor="page">ID hoặc link Fanpage</label><form onSubmit={e=>{e.preventDefault();findPage(pageId)}}><input id="page" value={pageId} placeholder="Nhập ID Fanpage" onChange={e=>setPageId(e.target.value)}/><button>Tải bài viết</button></form><p className="hint">Thử với Fanpage mẫu</p><div className="chips">{pages.map(p=><button key={p.id} onClick={()=>{setPageId(p.id);findPage(p.id)}}>{p.name}</button>)}</div></>:
 <><label htmlFor="links">Link bài viết Facebook</label><textarea id="links" value={links} rows={3} placeholder="Dán một hoặc nhiều link, mỗi link một dòng" onChange={e=>setLinks(e.target.value)}/><div className="chips"><button className="primary" onClick={()=>preview(links)}>Xem trước</button><button onClick={()=>{const text=pages[0].posts.slice(0,2).map(p=>p.url).join('\n');setLinks(text);preview(text)}}>Dùng 2 link mẫu</button></div></>}
 {error&&<p role="alert">{error}</p>}
 {visible.length>0&&<><div className="list-head"><b>{tab==='page'?page?.name:'Bài từ liên kết'}</b><button className="text" onClick={()=>add(visible)}>Chọn tất cả</button></div>{visible.map(p=><div className="row" key={p.id}><label><input type="checkbox" checked={selected.some(s=>s.id===p.id)} onChange={()=>toggle(p)}/>{p.image?<img src={p.image} alt=""/>:<FileText/>}<span><b>{p.title}</b><small>{p.detail}</small></span></label>{!p.sample&&<a href={p.url} target="_blank" rel="noreferrer" aria-label="Mở bài trên Facebook"><ExternalLink size={17}/></a>}</div>)}</>}</section>
 <section><h2>Cấu hình dịch vụ</h2><div className="tabs">{(['like','comment'] as const).map(k=><button key={k} aria-pressed={k===service} onClick={()=>{setService(k);serverTo(0)}}>{k==='like'?<ThumbsUp size={16}/>:<MessageCircle size={16}/>}{k==='like'?'Tăng lượt thích':'Tăng bình luận'}</button>)}</div><div className="fields"><label>Server<select value={server} onChange={e=>serverTo(Number(e.target.value))}>{servers[service].map((s,i)=><option key={s.name} value={i}>{s.name} · {money(s.rate)}/lượt</option>)}</select></label><label>Số lượng mỗi bài<input type="number" min="1" max="10000" value={qty} onChange={e=>quantity(e.target.value)}/></label></div>{!valid&&<p role="alert">Nhập số nguyên từ 1 đến 10.000.</p>}{service==='comment'&&<label>Nội dung bình luận mẫu<textarea value={comments} onChange={e=>setComments(e.target.value)} placeholder="Mỗi dòng một nội dung"/></label>}</section></div>
 <aside><section><h2><ListChecks size={20}/> Xác nhận đơn</h2>{selected.length===0?<p className="empty">Bài viết bạn chọn sẽ xuất hiện ở đây.</p>:<ul>{selected.map(p=><li key={p.id}><span>{p.sample?p.title:p.url}</span><button className="remove" aria-label={'Bỏ '+p.title} onClick={()=>toggle(p)}><X size={16}/></button></li>)}</ul>}
 <dl><div><dt>Bài đã chọn</dt><dd>{selected.length}</dd></div><div><dt>Số lượng mỗi bài</dt><dd>{valid?n:'—'}</dd></div><div><dt>Tổng {service==='like'?'lượt thích':'bình luận'}</dt><dd>{valid?n*selected.length:'—'}</dd></div><div className="total"><dt>Tổng tiền mẫu</dt><dd>{money(total)}</dd></div></dl><button className="buy" disabled={!ready} onClick={()=>{showReceipt(true);window.scrollTo(0,0)}}>Đặt thử <ArrowRight size={17}/></button><small>Demo dùng dữ liệu mẫu. Không đăng nhập Facebook, trừ tiền hay tạo đơn thật.</small></section></aside></div>}</main></>
}
createRoot(document.getElementById('root')!).render(<App/>);
