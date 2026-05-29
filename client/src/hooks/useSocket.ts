import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { BOARD_DEAL_FILTERS } from '@/features/deals/hooks';
import type { Deal, Task, Comment } from '@/types';
import type { Paginated } from '@/types';

/** Mount once (in App). Manages the socket lifecycle and pushes events into the query cache. */
export function useSocket() {
  const token = useAuthStore((s) => s.accessToken);
  const userId = useAuthStore((s) => s.user?.id);
  const qc = useQueryClient();
  const push = useToastStore((s) => s.push);

  useEffect(() => {
    if (!token) { disconnectSocket(); return; }
    const socket = connectSocket(token);

    const onDealUpdated = (deal: Deal) => {
      // patch the full-board list cache (key ['deals', BOARD_DEAL_FILTERS]) if present
      const prev = qc.getQueryData<Paginated<Deal>>(['deals', BOARD_DEAL_FILTERS]);
      if (prev) {
        const exists = prev.data.some((d) => d.id === deal.id);
        qc.setQueryData<Paginated<Deal>>(['deals', BOARD_DEAL_FILTERS], {
          ...prev,
          data: exists ? prev.data.map((d) => (d.id === deal.id ? { ...d, ...deal } : d)) : [deal, ...prev.data],
        });
      }
      qc.invalidateQueries({ queryKey: ['deal', deal.id] });
    };

    const onTaskAssigned = (task: Task) => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      // only toast if it's assigned to me (server targets my room, but guard anyway)
      if (task.assignedToId === userId) push(`New task assigned: ${task.title}`, 'info');
    };

    const onCommentNew = (comment: Comment) => {
      qc.invalidateQueries({ queryKey: ['comments', comment.entityType, comment.entityId] });
      if (comment.userId !== userId) push('New comment added', 'info');
    };

    socket.on('deal:updated', onDealUpdated);
    socket.on('task:assigned', onTaskAssigned);
    socket.on('comment:new', onCommentNew);

    return () => {
      socket.off('deal:updated', onDealUpdated);
      socket.off('task:assigned', onTaskAssigned);
      socket.off('comment:new', onCommentNew);
    };
  }, [token, userId, qc, push]);
}
