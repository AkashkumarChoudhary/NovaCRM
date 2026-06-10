import { useCustomFields } from '@/features/admin/hooks';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

type Entity = 'contact' | 'company' | 'deal';

export function CustomFieldsInputs({ entity, values, onChange }: {
  entity: Entity;
  values: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}) {
  const { data } = useCustomFields();
  const defs = data?.[entity] ?? [];
  if (defs.length === 0) return null;
  return (
    <div className="space-y-3 border-t pt-3">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Custom fields</h4>
      {defs.map((f) => (
        <div key={f.key}>
          {f.type === 'select' ? (
            <Select label={f.label} value={String(values[f.key] ?? '')} onChange={(e) => onChange({ ...values, [f.key]: e.target.value })}>
              <option value="">—</option>
              {(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
            </Select>
          ) : (
            <Input label={f.label} type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
              value={String(values[f.key] ?? '')}
              onChange={(e) => onChange({ ...values, [f.key]: f.type === 'number' ? (e.target.value === '' ? undefined : Number(e.target.value)) : e.target.value })} />
          )}
        </div>
      ))}
    </div>
  );
}
