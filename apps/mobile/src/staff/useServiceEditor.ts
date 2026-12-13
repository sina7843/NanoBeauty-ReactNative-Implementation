import { publishResultSchema, staffServiceSchema, type ServiceDraft, type StaffService } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { useIsOnline } from '../lib/network';
import { mergeDraft } from './mergeDraft';
import { problemOf, useStaffQuery, type ConflictInfo, type SaveProblem } from './api';

/** Unsaved edits survive a failed save on this phone (STF-03 savefailed): staff tooling only, no customer data. */
const localKey = (id: string) => `nano.staff.unsaved.service.${id}`;

const NEW = 'new';
/** "New" on STF-02 opens an empty, unsaved editor; the server draft is created on the first Save draft (NG-ST-other e). */
const blankDraft = (): ServiceDraft => ({
  name: '',
  categoryId: '',
  aliases: [],
  concerns: [],
  description: null,
  price: { kind: 'consultation' },
  durationLabel: null,
  durationMin: null,
  photo: null,
  professionals: [],
  faq: [],
  care: [],
  visibility: 'live',
  facts: null,
  steps: [],
  bookVia: 'fresha',
});
let pendingNew: ServiceDraft | null = null;
export const startNewService = () => void (pendingNew = blankDraft());
const blankService = (): StaffService => ({
  id: NEW,
  state: 'draft',
  version: 0,
  draft: pendingNew ?? blankDraft(),
  live: null,
  highRiskChanges: [],
  missing: [],
  waitingApproval: null,
  updatedAt: null,
  deletable: true,
});

/**
 * One editor for STF-03 and STF-40. Every write sends the version it was based on; a 409 shows the conflict state
 * and nothing is overwritten (no force-save). Offline is read only.
 */
export function useServiceEditor(id: string | undefined) {
  const { session } = useAuth();
  const online = useIsOnline();
  const queryClient = useQueryClient();
  const isNew = id === NEW;
  const query = useStaffQuery(['service', id], `/v1/staff/services/${encodeURIComponent(id ?? '')}`, staffServiceSchema, !!id && !isNew);
  const [form, setForm] = useState<ServiceDraft | null>(() => (isNew ? blankService().draft : null));
  const [base, setBase] = useState<StaffService | null>(() => (isNew ? blankService() : null));
  const [problem, setProblem] = useState<SaveProblem | null>(null);
  /** Who saved the newer version and when (EditConflict); empty when only the cache showed the clash. */
  const [conflict, setConflict] = useState<ConflictInfo>({});
  const [message, setMessage] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const [busy, setBusy] = useState<null | 'save' | 'publish' | 'submit'>(null);

  // First load (or "Load the latest"): take the server copy, unless unsaved edits from a failed save are on the phone.
  useEffect(() => {
    if (!query.data || base) return;
    const server = query.data;
    AsyncStorage.getItem(localKey(server.id))
      .catch(() => null)
      .then((raw) => {
        let local: { version: number; draft: ServiceDraft } | null = null;
        try {
          local = raw ? (JSON.parse(raw) as { version: number; draft: ServiceDraft }) : null;
        } catch {
          local = null;
        }
        setBase(server);
        if (local && local.version === server.version) {
          setForm(local.draft);
          setRestored(true);
        } else setForm(server.draft);
      });
  }, [query.data, base]);

  const apply = useCallback(
    (next: StaffService) => {
      setBase(next);
      setForm(next.draft);
      setProblem(null);
      setMessage(null);
      setRestored(false);
      AsyncStorage.removeItem(localKey(next.id)).catch(() => undefined);
      queryClient.setQueryData(['staff', 'service', next.id], next);
      queryClient.invalidateQueries({ queryKey: ['staff', 'services'] });
      queryClient.invalidateQueries({ queryKey: ['staff', 'summary'] });
    },
    [queryClient],
  );

  async function run<T>(kind: 'save' | 'publish' | 'submit', call: () => Promise<T>): Promise<T | null> {
    if (!base || !form) return null;
    setBusy(kind);
    try {
      return await call();
    } catch (e) {
      const p = problemOf(e);
      setProblem(p.kind);
      setMessage(p.message);
      setConflict(p.conflict ?? {});
      // Keep the edits on the phone; nothing was published.
      if (p.kind !== 'conflict') await AsyncStorage.setItem(localKey(base.id), JSON.stringify({ version: base.version, draft: form })).catch(() => undefined);
      return null;
    } finally {
      setBusy(null);
    }
  }

  const dirty = !!form && !!base && (base.id === NEW || JSON.stringify(form) !== JSON.stringify(base.draft));

  // ST-2: another screen (the FAQ editor) saved a newer version: fold it in instead of sending a stale version later.
  useEffect(() => {
    const server = query.data;
    if (!server || !base || !form || server.version <= base.version) return;
    if (!dirty) {
      // Syncing from the shared query cache (an external store) is what this effect is for.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setBase(server);
      setForm(server.draft);
      return;
    }
    const m = mergeDraft(base.draft as Record<string, unknown>, form as Record<string, unknown>, server.draft as Record<string, unknown>);
    if (m.conflict) {
      setConflict({});
      setProblem('conflict');
    }
    else {
      setBase(server);
      setForm(m.draft as ServiceDraft);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data]);

  /** Saves the draft if it changed; returns the server's version to publish/submit. */
  async function saveIfNeeded(): Promise<StaffService | null> {
    if (!dirty) return base;
    if (base!.id === NEW) {
      const created = staffServiceSchema.parse((await session.authed('/v1/staff/services', { method: 'POST', body: { draft: form } })).body);
      pendingNew = null;
      apply(created);
      router.setParams({ id: created.id });
      return created;
    }
    const res = await session.authed(`/v1/staff/services/${base!.id}/draft`, { method: 'PUT', body: { version: base!.version, draft: form } });
    const next = staffServiceSchema.parse(res.body);
    apply(next);
    return next;
  }

  return {
    query,
    service: base,
    form,
    setForm: (patch: Partial<ServiceDraft>) => setForm((f) => (f ? { ...f, ...patch } : f)),
    dirty,
    problem: online === false ? ('offline' as const) : problem,
    readOnly: online === false,
    message,
    conflict,
    restored,
    busy,
    save: () => run('save', saveIfNeeded),
    submit: () =>
      run('submit', async () => {
        const saved = await saveIfNeeded();
        const res = await session.authed(`/v1/staff/services/${saved!.id}/submit`, { method: 'POST', body: { version: saved!.version } });
        apply(staffServiceSchema.parse(res.body));
        return 'submitted' as const;
      }),
    publish: () =>
      run('publish', async () => {
        const saved = await saveIfNeeded();
        const res = await session.authed(`/v1/staff/services/${saved!.id}/publish`, { method: 'POST', body: { version: saved!.version } });
        const out = publishResultSchema.parse(res.body);
        apply(out.service);
        return out.outcome;
      }),
    /** Conflict: drop local edits and take the server's latest (the person re-applies their change). */
    loadLatest: async () => {
      if (id) await AsyncStorage.removeItem(localKey(id)).catch(() => undefined);
      await query.refetch();
      // Reset after the fresh copy is in the cache, so the load effect takes it (not the stale one).
      setBase(null);
      setForm(null);
      setProblem(null);
    },
  };
}
