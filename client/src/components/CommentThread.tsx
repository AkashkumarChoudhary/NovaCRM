import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { useComments, useAddComment, useDeleteComment } from '@/features/comments/hooks';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useAuthStore } from '@/store/authStore';

export function CommentThread({ entityType, entityId }: { entityType: string; entityId: string }) {
  const { user } = useAuthStore();
  const { data, isLoading } = useComments(entityType, entityId);
  const add = useAddComment(entityType, entityId);
  const del = useDeleteComment(entityType, entityId);
  const [body, setBody] = useState('');

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Comments</h3>
      {isLoading ? <Spinner /> : (
        <ul className="space-y-3">
          {data?.map((c) => (
            <li key={c.id} className="flex gap-2">
              <Avatar name={c.user?.fullName ?? '?'} src={c.user?.avatarUrl} size={28} />
              <div className="flex-1">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{c.user?.fullName}</span>
                  <span>{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</span>
                  {(user?.role === 'ADMIN' || user?.id === c.userId) && (
                    <button onClick={() => del.mutate(c.id)} className="text-red-400 hover:text-red-600">delete</button>
                  )}
                </div>
                <p className="text-sm text-slate-800">{c.body}</p>
              </div>
            </li>
          ))}
          {data?.length === 0 && <li className="text-sm text-slate-400">No comments yet.</li>}
        </ul>
      )}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (body.trim()) { add.mutate(body); setBody(''); } }}>
        <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add a comment…"
          className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm shadow-sm transition-colors placeholder:text-slate-400 focus:border-brand-500" />
        <Button type="submit" size="sm" loading={add.isPending}>Post</Button>
      </form>
    </div>
  );
}
