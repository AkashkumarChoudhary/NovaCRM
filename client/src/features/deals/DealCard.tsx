import { Draggable } from '@hello-pangea/dnd';
import { Avatar } from '@/components/ui/Avatar';
import type { Deal } from '@/types';

export function DealCard({ deal, index, onClick }: { deal: Deal; index: number; onClick: () => void }) {
  return (
    <Draggable draggableId={deal.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={onClick}
          className={`mb-2 cursor-pointer rounded-lg border border-slate-200 bg-white p-3 shadow-card transition hover:border-brand-300 ${snapshot.isDragging ? 'rotate-1 shadow-pop ring-2 ring-brand-300' : ''}`}
        >
          <div className="text-sm font-medium text-slate-900">{deal.title}</div>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">{deal.currency} {Number(deal.value).toLocaleString()}</span>
            <span className="text-slate-400">{deal.probability}%</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="truncate text-xs text-slate-400">{deal.company?.name ?? ''}</span>
            {deal.owner?.fullName && <Avatar name={deal.owner.fullName} size={20} />}
          </div>
        </div>
      )}
    </Draggable>
  );
}
