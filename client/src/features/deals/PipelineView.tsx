import { useState } from 'react';
import { DragDropContext, Droppable, DropResult } from '@hello-pangea/dnd';
import { useStages } from '@/features/stages/hooks';
import { useDeals, useMoveStage, useCreateDeal, BOARD_DEAL_FILTERS } from './hooks';
import { DealCard } from './DealCard';
import { DealForm } from './DealForm';
import { DealDetail } from './DealDetail';
import { Drawer } from '@/components/ui/Drawer';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToastStore } from '@/store/toastStore';

export function PipelineView() {
  const { data: stages, isLoading: stagesLoading, isError: stagesError } = useStages();
  const { data: deals, isLoading: dealsLoading, isError: dealsError } = useDeals(BOARD_DEAL_FILTERS); // full board
  const move = useMoveStage();
  const create = useCreateDeal();
  const push = useToastStore((s) => s.push);
  const [createFor, setCreateFor] = useState<string | null>(null);
  const [openDeal, setOpenDeal] = useState<string | null>(null);

  if (stagesLoading || dealsLoading) return <Spinner />;
  if (stagesError || dealsError) return <ErrorState />;

  const onDragEnd = (result: DropResult) => {
    const { destination, draggableId } = result;
    if (!destination) return;
    move.mutate({ id: draggableId, stageId: destination.droppableId });
  };

  const dealsByStage = (stageId: string) => deals?.data.filter((d) => d.pipelineStageId === stageId) ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Pipeline</h1>
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages?.map((stage) => (
            <Droppable droppableId={stage.id} key={stage.id}>
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps}
                  className="w-72 flex-shrink-0 rounded-lg bg-slate-100 p-3">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: stage.color ?? '#94a3b8' }} />
                      {stage.name}
                    </span>
                    <button onClick={() => setCreateFor(stage.id)} className="text-slate-400 hover:text-brand-600">+</button>
                  </div>
                  {dealsByStage(stage.id).map((deal, i) => (
                    <DealCard key={deal.id} deal={deal} index={i} onClick={() => setOpenDeal(deal.id)} />
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          ))}
        </div>
      </DragDropContext>

      <Drawer open={!!createFor} onClose={() => setCreateFor(null)} title="New deal" width="max-w-md">
        <DealForm defaultStageId={createFor ?? undefined} submitting={create.isPending} onSubmit={async (input) => {
          await create.mutateAsync(input); push('Deal created', 'success'); setCreateFor(null);
        }} />
      </Drawer>

      {openDeal && <DealDetail id={openDeal} onClose={() => setOpenDeal(null)} />}
    </div>
  );
}
