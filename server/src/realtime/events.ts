import { getIO } from './io';

/** Broadcast a deal change to everyone (clients reconcile their cache). */
export function emitDealUpdated(deal: unknown) {
  getIO()?.emit('deal:updated', deal);
}

/** Targeted notification to the assignee's personal room. */
export function emitTaskAssigned(assignedToId: string, task: unknown) {
  getIO()?.to(`user:${assignedToId}`).emit('task:assigned', task);
}

/** Broadcast a new comment so open threads for the same entity update live. */
export function emitCommentNew(comment: { entityType: string; entityId: string } & Record<string, unknown>) {
  getIO()?.emit('comment:new', comment);
}
