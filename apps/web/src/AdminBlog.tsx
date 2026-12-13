import {useEffect, useState} from 'react';
import {api} from './api';

const blank = {slug:'', title:'', description:'', body:'', published:false};
type Article = typeof blank;

export function AdminBlog() {
  const [articles,setArticles] = useState<Article[]>([]);
  const [post,setPost] = useState(blank);
  const [editing,setEditing] = useState(false);
  const [busy,setBusy] = useState(true);
  const [message,setMessage] = useState('');
  useEffect(()=>{
    api<Article[]>('/admin/blog').then(rows=>{setArticles(rows);setBusy(false)})
      .catch(()=>setMessage('Không tải được danh sách. Vui lòng tải lại trang.'));
  },[]);
  function select(article:Article) {
    setEditing(Boolean(article.slug));
    setPost(article);
    setMessage('');
  }
  async function save() {
    if (!editing && articles.some(item=>item.slug===post.slug)) {
      setMessage('Địa chỉ đã có bài viết. Chọn bài trong danh sách để chỉnh sửa.');
      return;
    }
    setBusy(true);
    try {
      const saved = await api<Article>('/admin/blog',{method:'PUT',body:JSON.stringify(post)});
      setArticles(items=>[saved,...items.filter(item=>item.slug!==saved.slug)]);
      select(saved);
      setMessage(saved.published?'Đã xuất bản và cập nhật sitemap.':'Đã lưu bản nháp. Bài viết không hiển thị công khai.');
    } catch {setMessage('Không lưu được bài viết. Kiểm tra nội dung và thử lại.')}
    finally {setBusy(false)}
  }
  return <div className="page">
    <h1>Blog & SEO</h1>
    <p>Chỉ bài đã xuất bản mới hiển thị ở <a href="/blog" target="_blank" rel="noopener">blog công khai</a>.</p>
    <form className="card" onSubmit={e=>{e.preventDefault();void save()}}>
      <fieldset disabled={busy} style={{border:0,minWidth:0,display:'grid',gap:16}}>
        <label>Chọn bài viết
          <select value={editing?post.slug:''} onChange={e=>select(articles.find(a=>a.slug===e.target.value)??blank)}>
            <option value="">Viết bài mới</option>
            {articles.map(a=><option key={a.slug} value={a.slug}>{a.published?'':'[Nháp] '}{a.title}</option>)}
          </select>
        </label>
        <label>Đường dẫn /blog/
          <input required readOnly={editing} maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="huong-dan-xem-don"
            value={post.slug} onChange={e=>setPost({...post,slug:e.target.value})}/>
        </label>
        <label>Tiêu đề bài viết và kết quả tìm kiếm
          <input required maxLength={120} value={post.title} onChange={e=>setPost({...post,title:e.target.value})}/>
        </label>
        <label>Mô tả SEO
          <textarea required maxLength={240} rows={3} value={post.description} onChange={e=>setPost({...post,description:e.target.value})}/>
        </label>
        <label>Nội dung văn bản
          <textarea required maxLength={30000} rows={12} value={post.body} onChange={e=>setPost({...post,body:e.target.value})}/>
        </label>
        <label><input type="checkbox" checked={post.published} onChange={e=>setPost({...post,published:e.target.checked})}/> Xuất bản công khai</label>
        <button className="primary" type="submit">{post.published?'Lưu và xuất bản':'Lưu bản nháp'}</button>
      </fieldset>
      <p role="status">{message}</p>
      {editing && articles.find(a=>a.slug===post.slug)?.published && <a href={'/blog/'+post.slug} target="_blank" rel="noopener">Xem bài đã đăng</a>}
    </form>
  </div>;
}
