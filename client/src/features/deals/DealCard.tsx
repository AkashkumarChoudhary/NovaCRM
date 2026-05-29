import { Draggable } from '@hello-pangea/dnd';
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
          className={`mb-2 cursor-pointer rounded-md border bg-white p-3 shadow-sm transition ${snapshot.isDragging ? 'shadow-lg ring-2 ring-brand-300' : ''}`}
        >
          <div className="text-sm font-medium text-slate-800">{deal.title}</div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>{deal.currency} {Number(deal.value).toLocaleString()}</span>
            <span>{deal.probability}%</span>
          </div>
          {deal.company?.name && <div className="mt-1 text-xs text-slate-400">{deal.company.name}</div>}
        </div>
      )}
    </Draggable>
  );
}
