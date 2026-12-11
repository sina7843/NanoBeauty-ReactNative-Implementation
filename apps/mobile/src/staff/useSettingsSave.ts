import { settingsResultSchema } from '@nano/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { useIsOnline } from '../lib/network';
import { settingsQueryKey, useSettings } from '../settings/useSettings';
import { ApiError } from '../api/client';
import { problemOf, type ConflictInfo, type SaveProblem } from './api';

/**
 * STF-17/31/32 saves. Reads the live settings (refetched on open so the version is current), sends the version it
 * was based on, and on success refetches so every screen applies the new rules without an app update.
 */
export function useSettingsSave(path: string) {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const settings = useSettings();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<SaveProblem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictInfo>({});
  /** The form field a 400 is about ("gift.customRangeCAD.1"), so the screen marks it (NG-ST-5). */
  const [field, setField] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  /** The server's error code (STF-46 NO_PAYMENT_METHOD has its own Banner copy). */
  const [code, setCode] = useState<string | null>(null);
  const online = useIsOnline();
  /** ST-10: the version the form was built from, pinned at the first edit so a background refetch can't win without a 409. */
  const pinned = useRef<number | null>(null);
  const current = settings.data?.data.version;
  const { refetch } = settings;
  useEffect(() => {
    refetch();
  }, [refetch]);
  return {
    settings: settings.data?.data ?? null,
    busy,
    // N-SEL-6: offline is read only from the start, not only after a failed save.
    problem: online === false ? ('offline' as const) : problem,
    readOnly: online === false,
    notice,
    warning,
    message,
    field,
    code,
    conflict,
    /** Call from every edit handler. */
    pin: () => {
      if (pinned.current === null && current !== undefined) pinned.current = current;
    },
    reload: async () => {
      pinned.current = null;
      setProblem(null);
      setCode(null);
      await refetch();
    },
    save: async (body: Record<string, unknown>) => {
      if (!settings.data) return false;
      setBusy(true);
      setNotice(null);
      setWarning(null);
      try {
        const res = await session.authed(path, { method: 'PUT', body: { version: pinned.current ?? settings.data.data.version, ...body } });
        const out = settingsResultSchema.parse(res.body);
        setNotice(out.notice);
        setWarning(out.warning ?? null);
        setProblem(null);
        setMessage(null);
        setField(null);
        setCode(null);
        pinned.current = null;
        await queryClient.invalidateQueries({ queryKey: settingsQueryKey });
        return true;
      } catch (e) {
        const p = problemOf(e);
        setProblem(p.kind);
        setMessage(p.message);
        setField(e instanceof ApiError ? (e.info.field ?? null) : null);
        setCode(e instanceof ApiError ? e.code : null);
        setConflict(p.conflict ?? {});
        return false;
      } finally {
        setBusy(false);
      }
    },
  };
}
