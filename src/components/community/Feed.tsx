'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Hand, MessageCircle, MoreHorizontal } from 'lucide-react';
import type { FeedPost, Comment } from '@/lib/community/service';
import { postAction, likeAction, commentAction, loadCommentsAction, reportContentAction, blockAction } from '@/lib/actions/community-social';
import { ActionButton, ReportButton } from './ui';

const initialOf = (name: string) => (name.trim()[0] ?? 'P').toUpperCase();

function when(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.round(ms / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }).format(new Date(iso));
}

function Composer({ placeholder, send, max, compact }: { placeholder: string; send: (t: string) => Promise<{ success: boolean; error?: string; message?: string }>; max: number; compact?: boolean }) {
  const [text, setText] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await send(text); setNote(r.success ? (r.message ?? null) : (r.error ?? 'Not posted.')); if (r.success) setText(''); }); }}>
      <textarea
        maxLength={max}
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        style={{ width: '100%', minHeight: compact ? 44 : 52, resize: 'vertical', padding: compact ? '10px 12px' : '12px 14px', borderRadius: compact ? 12 : 16, border: '1px solid rgba(255,255,255,0.16)', background: '#0A1024', color: '#fff', font: 'inherit', boxSizing: 'border-box' }}
      />
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
        <button type="submit" className="feed-post-btn" disabled={pending || !text.trim()}>{pending ? 'Checking…' : compact ? 'Reply' : 'Post'}</button>
      </div>
      {note && <p role="status" style={{ fontSize: 13, margin: '8px 0 0', color: 'rgba(255,255,255,0.72)' }}>{note}</p>}
    </form>
  );
}

function Replies({ postId, count }: { postId: string; count: number }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<Comment[] | null>(null);
  const [pending, start] = useTransition();
  const toggle = () => {
    if (open) { setOpen(false); return; }
    setOpen(true);
    if (list === null) start(async () => setList(await loadCommentsAction(postId)));
  };
  return (
    <div style={{ flex: 1 }}>
      <button type="button" className="feed-action" aria-expanded={open} disabled={pending} onClick={toggle} style={{ width: '100%' }}>
        <MessageCircle size={18} strokeWidth={1.8} aria-hidden />
        Replies{count > 0 ? ` (${count})` : ''}
      </button>
      {open && (
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {list === null && <p className="inbox-empty">Loading replies…</p>}
          {list?.map((c) => (
            <p key={c.id} style={{ margin: 0, fontSize: 14, lineHeight: 1.45 }}>
              <Link href={`/community/people/${c.author.id}`} style={{ color: '#fff', fontWeight: 700 }}>{c.author.name}</Link>
              {': '}{c.body}
              {!c.mine && <> <ReportButton run={(reason) => reportContentAction('comment', c.id, reason)} /></>}
            </p>
          ))}
          {list && <Composer compact placeholder="Reply" max={300} send={async (t) => { const r = await commentAction(postId, t); if (r.success) setList(await loadCommentsAction(postId)); return r; }} />}
        </div>
      )}
    </div>
  );
}

function PostActions({ post }: { post: FeedPost }) {
  const [pending, start] = useTransition();
  return (
    <div className="feed-actions">
      <button type="button" className="feed-action" aria-pressed={post.liked} disabled={pending} onClick={() => start(async () => { await likeAction(post.id); })}>
        <Hand size={18} strokeWidth={1.8} aria-hidden />
        {post.liked ? 'Applauded' : 'Applaud'} ({post.likes})
      </button>
      <Replies postId={post.id} count={post.comments} />
    </div>
  );
}

export function Feed({ posts, scope, canFilter, viewerName }: { posts: FeedPost[]; scope: string; canFilter: { miles: boolean; league: boolean; county: boolean }; viewerName: string }) {
  const scopes = [['club', 'My club', true], ['miles', 'Near me', canFilter.miles], ['league', 'My league', canFilter.league], ['county', 'My county', canFilter.county], ['all', 'Everyone', true]] as const;
  const [menu, setMenu] = useState<string | null>(null);
  return (
    <div className="feed-layout">
      <div className="feed-main">
        <div>
          <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 40, letterSpacing: '-0.01em', lineHeight: 1.05, textTransform: 'uppercase', color: '#fff' }}>Feed</h1>
          <p style={{ margin: '4px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.72)' }}>Community</p>
        </div>
        <div className="feed-scope">
          {scopes.filter((s) => s[2]).map(([key, label]) => (
            <Link key={key} href={`/community/feed?scope=${key}`} aria-current={scope === key ? 'page' : undefined} style={{ padding: '8px 14px', minHeight: 40, display: 'inline-flex', alignItems: 'center', borderRadius: 999, border: '1px solid rgba(255,255,255,0.18)', background: scope === key ? '#C6FF1A' : 'transparent', color: scope === key ? '#0A1024' : '#fff', textDecoration: 'none', fontSize: 13, fontWeight: 700 }}>{label}</Link>
          ))}
        </div>
        <section className="feed-card" aria-label="Share a post">
          <div className="feed-composer">
            <span className="feed-avatar" aria-hidden>{initialOf(viewerName)}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Composer placeholder="Share something about your cricket..." max={500} send={postAction} />
            </div>
          </div>
        </section>
        {posts.length === 0 && <p className="inbox-empty">Nothing here yet.</p>}
        {posts.map((p) => (
          <article key={p.id} className="feed-card">
            <div className="feed-head">
              <span className="feed-avatar" aria-hidden>{initialOf(p.author.name)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Link href={`/community/people/${p.author.id}`} style={{ color: '#fff', fontWeight: 800, textDecoration: 'none' }}>{p.author.name}</Link>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>{[p.author.club, when(p.createdAt)].filter(Boolean).join(' · ')}</div>
              </div>
              {!p.mine && !p.held && (
                <div style={{ position: 'relative' }}>
                  <button type="button" aria-label="Post options" aria-expanded={menu === p.id} onClick={() => setMenu(menu === p.id ? null : p.id)} style={{ width: 40, height: 40, border: 0, borderRadius: 10, background: 'transparent', color: 'rgba(255,255,255,0.72)', cursor: 'pointer' }}>
                    <MoreHorizontal size={18} strokeWidth={1.8} aria-hidden />
                  </button>
                  {menu === p.id && (
                    <div style={{ position: 'absolute', right: 0, top: 42, zIndex: 5, minWidth: 180, padding: 8, borderRadius: 12, background: '#0A1024', border: '1px solid rgba(255,255,255,0.12)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <ReportButton run={(reason) => reportContentAction('post', p.id, reason)} />
                      <ActionButton quiet label="Block" confirm="Block this person?" run={() => blockAction(p.author.id)} />
                    </div>
                  )}
                </div>
              )}
            </div>
            <p className="feed-body">{p.body}</p>
            {p.held && <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)', margin: '8px 0 0' }}>Only you can see this while SHIFTUP checks it.</p>}
            {!p.held && <PostActions post={p} />}
          </article>
        ))}
      </div>
      <aside className="feed-rail">
        <section className="feed-card">
          <h2 style={{ margin: '0 0 8px', fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 22, textTransform: 'uppercase' }}>Your feed</h2>
          <p className="inbox-empty">Posts from your club, nearby players, your league or your county. Everyone is the open senior feed.</p>
        </section>
      </aside>
    </div>
  );
}
