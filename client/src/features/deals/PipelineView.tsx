import { useEffect, useState } from 'react';
import { DragDropContext, Droppable, DropResult } from '@hello-pangea/dnd';
import { Plus, Kanban } from 'lucide-react';
import { useStages } from '@/features/stages/hooks';
import { useDeals, useMoveStage, useCreateDeal, BOARD_DEAL_FILTERS } from './hooks';
import { useOpenFromQuery } from '@/hooks/useOpenFromQuery';
import { DealCard } from './DealCard';
import { DealForm } from './DealForm';
import { DealDetail } from './DealDetail';
import { Drawer } from '@/components/ui/Drawer';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToastStore } from '@/store/toastStore';
import { cn } from '@/lib/cn';

export function PipelineView() {
  const { data: stages, isLoading: stagesLoading, isError: stagesError, refetch: refetchStages } = useStages();
  const { data: deals, isLoading: dealsLoading, isError: dealsError, refetch: refetchDeals } = useDeals(BOARD_DEAL_FILTERS);
  const move = useMoveStage();
  const create = useCreateDeal();
  const push = useToastStore((s) => s.push);
  const [createFor, setCreateFor] = useState<string | null>(null);
  const [openDeal, setOpenDeal] = useState<string | null>(null);
  const [pendingCreate, setPendingCreate] = useState(false);
  useOpenFromQuery('new', () => setPendingCreate(true));

  useEffect(() => {
    if (pendingCreate && stages && stages.length > 0) {
      setCreateFor(stages[0].id);
      setPendingCreate(false);
    }
  }, [pendingCreate, stages]);

  if (stagesLoading || dealsLoading) {
    return (
      <div className="space-y-4">
        <PageHeader title="Pipeline" description="Drag deals between stages as they progress." />
        <div className="flex gap-4">{Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} className="w-72" />)}</div>
      </div>
    );
  }
  if (stagesError || dealsError) return <ErrorState onRetry={() => { refetchStages(); refetchDeals(); }} />;

  const onDragEnd = (result: DropResult) => {
    const { destination, draggableId } = result;
    if (!destination) return;
    move.mutate({ id: draggableId, stageId: destination.droppableId });
  };

  const dealsByStage = (stageId: string) => deals?.data.filter((d) => d.pipelineStageId === stageId) ?? [];
  const stageValue = (stageId: string) =>
    dealsByStage(stageId).reduce((sum, d) => sum + Number(d.value), 0);
  const boardEmpty = (deals?.data.length ?? 0) === 0;

  return (
    <div className="space-y-4">
      <PageHeader title="Pipeline" description="Drag deals between stages as they progress."
        actions={<Button icon={<Plus />} onClick={() => setCreateFor(stages?.[0]?.id ?? null)}>New deal</Button>} />

      {boardEmpty && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-card">
          <EmptyState icon={Kanban} title="No deals yet"
            description="Deals move through your pipeline from lead to won. Create your first one."
            action={<Button icon={<Plus />} onClick={() => setCreateFor(stages?.[0]?.id ?? null)}>New deal</Button>} />
        </div>
      )}

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages?.map((stage) => {
            const stageDeals = dealsByStage(stage.id);
            return (
              <Droppable droppableId={stage.id} key={stage.id}>
                {(provided, snapshot) => (
                  <div ref={provided.innerRef} {...provided.droppableProps}
                    className={cn('flex w-72 flex-shrink-0 flex-col rounded-xl bg-slate-100/80 p-3 transition-colors',
                      snapshot.isDraggingOver && 'bg-brand-50 ring-2 ring-inset ring-brand-200')}>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: stage.color ?? '#94a3b8' }} />
                        {stage.name}
                        <span className="rounded-full bg-white px-1.5 py-0.5 text-xs font-medium text-slate-500 shadow-sm">{stageDeals.length}</span>
                      </span>
                      <button onClick={() => setCreateFor(stage.id)} aria-label={`New deal in ${stage.name}`}
                        className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white hover:text-brand-600">
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mb-2 text-xs font-medium text-slate-400">
                      ${stageValue(stage.id).toLocaleString(undefined, { maximumFractionDigits: 0 })} total
                    </div>
                    {stageDeals.map((deal, i) => (
                      <DealCard key={deal.id} deal={deal} index={i} onClick={() => setOpenDeal(deal.id)} />
                    ))}
                    {provided.placeholder}
                    {stageDeals.length === 0 && !snapshot.isDraggingOver && (
                      <div className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">
                        Drop deals here
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            );
          })}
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
