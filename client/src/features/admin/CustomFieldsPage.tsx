import { useEffect, useState } from 'react';
import { useCustomFields, useSaveCustomFields } from './hooks';
import type { CustomFieldDef, CustomFieldsConfig } from './api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { useToastStore } from '@/store/toastStore';

type Entity = keyof CustomFieldsConfig;
const ENTITIES: Entity[] = ['contact', 'company', 'deal'];

export function CustomFieldsPage() {
  const { data, isLoading } = useCustomFields();
  const save = useSaveCustomFields();
  const push = useToastStore((s) => s.push);
  const [config, setConfig] = useState<CustomFieldsConfig>({ contact: [], company: [], deal: [] });

  useEffect(() => { if (data) setConfig(data); }, [data]);

  const addField = (e: Entity) =>
    setConfig((c) => ({ ...c, [e]: [...c[e], { key: '', label: '', type: 'text' } as CustomFieldDef] }));
  const updateField = (e: Entity, i: number, patch: Partial<CustomFieldDef>) =>
    setConfig((c) => ({ ...c, [e]: c[e].map((f, idx) => (idx === i ? { ...f, ...patch } : f)) }));
  const removeField = (e: Entity, i: number) =>
    setConfig((c) => ({ ...c, [e]: c[e].filter((_, idx) => idx !== i) }));

  if (isLoading) return <Spinner />;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Custom fields</h2>
        <Button loading={save.isPending} onClick={async () => { await save.mutateAsync(config); push('Custom fields saved', 'success'); }}>Save</Button>
      </div>
      {ENTITIES.map((e) => (
        <div key={e} className="rounded-lg border bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-medium capitalize">{e}</h3>
            <Button size="sm" variant="secondary" onClick={() => addField(e)}>+ Add field</Button>
          </div>
          <div className="space-y-2">
            {config[e].map((f, i) => (
              <div key={i} className="flex flex-wrap items-end gap-2">
                <Input label="Key" value={f.key} onChange={(ev) => updateField(e, i, { key: ev.target.value })} />
                <Input label="Label" value={f.label} onChange={(ev) => updateField(e, i, { label: ev.target.value })} />
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-slate-700">Type</label>
                  <select value={f.type} onChange={(ev) => updateField(e, i, { type: ev.target.value as CustomFieldDef['type'] })}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm">
                    {['text', 'number', 'date', 'select'].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                {f.type === 'select' && (
                  <Input label="Options (comma-separated)" value={(f.options ?? []).join(', ')}
                    onChange={(ev) => updateField(e, i, { options: ev.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} />
                )}
                <Button size="sm" variant="danger" onClick={() => removeField(e, i)}>✕</Button>
              </div>
            ))}
            {config[e].length === 0 && <p className="text-sm text-slate-400">No custom fields.</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
