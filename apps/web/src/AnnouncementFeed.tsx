import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ReactionIcon } from './components/smm/ReactionIcon';
import { MessageCircle, Send, ThumbsUp } from 'lucide-react';
import { api, type SessionUser } from './api';
import { AnnouncementContent } from './AnnouncementContent';
import './announcement-feed.css';

type Author = Pick<SessionUser, 'displayName' | 'avatar'>;
export type FeedPost = {
  id: string; title: string; content: string; kind: string; createdAt: string;
  author: Author; liked: boolean; likeCount: number; commentCount: number;
};
type Comment = { id: string; body: string; createdAt: string; user: Author };
const date = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });

function Portrait({ person, base }: { person: Author; base: string }) {
  const initials = person.displayName.trim().split(/\s+/).slice(-2).map(word => word[0]).join('').toUpperCase();
  return <span className="feed-portrait" aria-hidden="true">{person.avatar
    ? <img src={base + '/' + encodeURIComponent(person.avatar.version)} alt="" loading="lazy" />
    : initials}</span>;
}

function FeedCard({ post, viewer }: { post: FeedPost; viewer: Author }) {
  const endpoint = '/account/feed/' + encodeURIComponent(post.id);
  const avatarBase = '/api' + endpoint + '/author-avatar';
  const [reaction, setReaction] = useState({ liked: post.liked, likeCount: post.likeCount });
  const [count, setCount] = useState(post.commentCount);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Comment[]>([]);
  const [more, setMore] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [reading, setReading] = useState(false);
  const [liking, setLiking] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const requestId = useRef('');
  useEffect(() => setReaction({ liked: post.liked, likeCount: post.likeCount }), [post.liked, post.likeCount]);
  useEffect(() => setCount(post.commentCount), [post.commentCount]);

  async function like() {
    setLiking(true); setError('');
    try {
      setReaction(await api<typeof reaction>(endpoint + '/like', { method: 'PUT', body: JSON.stringify({ liked: !reaction.liked }) }));
    } catch { setError('Chưa lưu được lượt thích. Vui lòng thử lại.'); }
    finally { setLiking(false); }
  }
  async function read(older = false) {
    setReading(true); setError('');
    try {
      const cursor = older ? items.at(-1)?.id : '';
      const page = await api<{ items: Comment[]; more: boolean }>(endpoint + '/comments' + (cursor ? '?before=' + encodeURIComponent(cursor) : ''));
      setItems(previous => older ? [...previous, ...page.items.filter(row => !previous.some(existing => existing.id === row.id))] : page.items);
      setMore(page.more); setLoaded(true);
    } catch { setError('Chưa tải được bình luận. Vui lòng thử lại.'); }
    finally { setReading(false); }
  }
  function toggle() {
    setOpen(!open);
    if (!open && !reading && !sending) void read();
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim() || sending || reading) return;
    setSending(true); setError('');
    try {
      requestId.current ||= crypto.randomUUID();
      const result = await api<{ item: Comment; commentCount: number }>(endpoint + '/comments', {
        method: 'POST', body: JSON.stringify({ body: draft.trim(), requestId: requestId.current }),
      });
      setItems(previous => [result.item, ...previous.filter(item => item.id !== result.item.id)]);
      setCount(result.commentCount); setDraft(''); requestId.current = '';
    } catch { setError('Chưa gửi được bình luận. Bạn có thể gửi lại.'); }
    finally { setSending(false); }
  }

  const category = post.kind === 'PROMOTION' ? 'Khuyến mãi' : post.kind === 'NOTICE' ? 'Thông báo' : 'Cập nhật';
  return <article className="feed-card" data-kind={post.kind}>
    <div className="feed-byline">
      <Portrait person={post.author} base={avatarBase} />
      <div>
        <strong>{post.author.displayName}</strong>
        <div className="feed-meta">
          <time dateTime={post.createdAt}>{date.format(new Date(post.createdAt))}</time>
          <span>·</span>
          <span>{category}</span>
        </div>
      </div>
    </div>
    <h2 className="feed-title">{post.title}</h2>
    <AnnouncementContent content={post.content} />
    {(reaction.likeCount > 0 || count > 0) && (
      <div className="feed-counts">
        {reaction.likeCount > 0 && (
          <span><ReactionIcon code="like" size={19} />{reaction.likeCount.toLocaleString('vi-VN')}<span className="feed-sr"> lượt thích</span></span>
        )}
        {count > 0 && <button type="button" onClick={toggle} aria-expanded={open}>{count.toLocaleString('vi-VN')} bình luận</button>}
      </div>
    )}
    <div className="feed-actions">
      <button type="button" onClick={like} disabled={liking} aria-pressed={reaction.liked}>
        <ThumbsUp size={19} fill={reaction.liked ? 'currentColor' : 'none'} aria-hidden="true" />
        {reaction.liked ? 'Đã thích' : 'Thích'}
      </button>
      <button type="button" onClick={toggle} aria-controls={open ? 'thread-' + post.id : undefined} aria-expanded={open}>
        <MessageCircle size={19} aria-hidden="true" />
        Bình luận
      </button>
    </div>
    {open && <div className="feed-thread" id={'thread-' + post.id}>
      <form onSubmit={submit}><Portrait person={viewer} base="/api/account/avatar" />
        <label><span className="feed-sr">Viết bình luận</span><textarea rows={2} maxLength={1000} placeholder="Viết bình luận…" value={draft} disabled={sending}
          onChange={event => { setDraft(event.target.value); requestId.current = ''; }} /></label>
        <button aria-label="Gửi bình luận" disabled={sending || reading || !draft.trim()}><Send size={18} /></button>
      </form>
      {reading && <small role="status">Đang tải bình luận…</small>}
      {items.map(item => <div className="feed-comment" key={item.id}><Portrait person={item.user} base={avatarBase} />
        <div><strong>{item.user.displayName}</strong><p>{item.body}</p><time dateTime={item.createdAt}>{date.format(new Date(item.createdAt))}</time></div></div>)}
      {(more || !loaded) && !reading && <button className="feed-more" disabled={sending} onClick={() => read(loaded)}>{loaded ? 'Xem bình luận trước' : 'Tải bình luận'}</button>}
    </div>}
    {error && <p role="alert" className="feed-error">{error}</p>}
  </article>;
}

export function AnnouncementFeed({ posts, viewer }: { posts: FeedPost[]; viewer: Author }) {
  if (!posts.length) return null;
  return <section className="announcement-feed" aria-label="Bài đăng">
    {posts.map(post => <FeedCard key={post.id} post={post} viewer={viewer} />)}
  </section>;
}
