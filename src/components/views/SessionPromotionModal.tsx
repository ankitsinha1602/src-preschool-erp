'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, GraduationCap, X } from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatINR } from '@/lib/format';
import { computeLedgerWithCarryForward } from '@/lib/permissions';

interface SessionPromotionModalProps {
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

type PromoAction =
  | 'promote'
  | 'retain'
  | 'alumni_grad'
  | 'alumni_tc'
  | 'alumni_only';

export function SessionPromotionModal({
  onClose,
  onSuccess,
}: SessionPromotionModalProps) {
  const {
    activeSession,
    batches,
    students,
    feePlans,
    studentLedger,
    promoteOrReadmitStudents,
  } = useSaaS();

  const nextDefaultSession =
    activeSession === '2025-2026'
      ? '2026-2027'
      : activeSession === '2026-2027'
      ? '2027-2028'
      : '2028-2029';

  const [targetSession, setTargetSession] = useState(nextDefaultSession);
  const [carryForwardDues, setCarryForwardDues] = useState(true);
  const [saving, setSaving] = useState(false);

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'active'),
    [students]
  );

  const reAdmissionPlans = feePlans.filter((p) => p.profileType === 're_admission');
  const defaultRePlanId =
    reAdmissionPlans[0]?.id || feePlans[0]?.id || '';

  const getNextBatchId = (currentBatchId: string) => {
    const idx = batches.findIndex((b) => b.id === currentBatchId);
    if (idx >= 0 && idx < batches.length - 1) return batches[idx + 1].id;
    return '';
  };

  const [rowState, setRowState] = useState<
    Record<
      string,
      {
        selected: boolean;
        action: PromoAction;
        targetBatchId: string;
        feePlanId: string;
      }
    >
  >(() => {
    const init: Record<
      string,
      {
        selected: boolean;
        action: PromoAction;
        targetBatchId: string;
        feePlanId: string;
      }
    > = {};
    activeStudents.forEach((s) => {
      const nextB = getNextBatchId(s.batchId);
      init[s.id] = {
        selected: true,
        action: nextB ? 'promote' : 'alumni_grad',
        targetBatchId: nextB || s.batchId,
        feePlanId: defaultRePlanId,
      };
    });
    return init;
  });

  const getOldDues = (studentId: string) => {
    const rows = computeLedgerWithCarryForward(
      studentLedger.filter((l) => l.studentId === studentId)
    );
    return rows.length > 0 ? rows[rows.length - 1].remainingBalance : 0;
  };

  const handleConfirm = async () => {
    const chosen = activeStudents.filter((s) => rowState[s.id]?.selected);
    if (chosen.length === 0) return;
    setSaving(true);
    try {
      const count = await promoteOrReadmitStudents({
        targetSession,
        items: chosen.map((s) => {
          const st = rowState[s.id];
          if (st.action.startsWith('alumni')) {
            return {
              studentId: s.id,
              action: 'alumni' as const,
              issueCertType:
                st.action === 'alumni_grad'
                  ? ('graduation' as const)
                  : st.action === 'alumni_tc'
                  ? ('transfer' as const)
                  : undefined,
            };
          }
          return {
            studentId: s.id,
            action: st.action === 'retain' ? ('retain' as const) : ('promote' as const),
            targetBatchId: st.targetBatchId,
            feePlanId: st.feePlanId,
            carryForwardDues,
          };
        }),
      });
      onSuccess(
        `Processed ${count} student(s) for Session ${targetSession} (Re-Admission ledgers & Alumni certificates updated).`
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto">
        <div className="bg-[#fff3dc] border-b border-amber-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-[#ff9b24]" /> Session Change, Promotion &amp; Re-Admission
            </h3>
            <p className="text-xs text-slate-600">
              Move students from {activeSession} to {targetSession}, assign Re-Admission Fee Profiles, carry forward dues, or mark Alumni.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-white p-2 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[68vh] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <span>From: {activeSession}</span>
              <ArrowRight className="h-4 w-4 text-[#ff9b24]" />
              <span>Target Session:</span>
              <select
                value={targetSession}
                onChange={(e) => setTargetSession(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-extrabold text-slate-900"
              >
                <option value="2026-2027">2026-2027</option>
                <option value="2027-2028">2027-2028</option>
                <option value="2028-2029">2028-2029</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={carryForwardDues}
                onChange={(e) => setCarryForwardDues(e.target.checked)}
              />
              Auto-carry unpaid {activeSession} dues into April {targetSession}
            </label>
          </div>

          <div className="rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Select</th>
                  <th className="px-3 py-2.5">Student &amp; Current Class</th>
                  <th className="px-3 py-2.5">Old Dues</th>
                  <th className="px-3 py-2.5">Action</th>
                  <th className="px-3 py-2.5">Next Class</th>
                  <th className="px-3 py-2.5">Re-Admission Fee Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeStudents.map((s) => {
                  const st = rowState[s.id];
                  const curBatch = batches.find((b) => b.id === s.batchId)?.name || s.batchId;
                  const oldDue = getOldDues(s.id);
                  const isAlumni = st?.action.startsWith('alumni');
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={Boolean(st?.selected)}
                          onChange={(e) =>
                            setRowState((prev) => ({
                              ...prev,
                              [s.id]: { ...prev[s.id], selected: e.target.checked },
                            }))
                          }
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-slate-900">{s.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {s.admissionNo} • {curBatch}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-bold text-amber-700">
                        {oldDue > 0 ? formatINR(oldDue) : '₹0'}
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          value={st?.action || 'promote'}
                          onChange={(e) =>
                            setRowState((prev) => ({
                              ...prev,
                              [s.id]: {
                                ...prev[s.id],
                                action: e.target.value as PromoAction,
                              },
                            }))
                          }
                          className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold"
                        >
                          <option value="promote">Promote &amp; Re-Admit</option>
                          <option value="retain">Retain (Same Class)</option>
                          <option value="alumni_grad">Mark Alumni + Graduation Cert</option>
                          <option value="alumni_tc">Mark Alumni + Transfer Cert</option>
                          <option value="alumni_only">Mark Alumni (No Cert)</option>
                        </select>
                      </td>
                      <td className="px-3 py-2.5">
                        {isAlumni ? (
                          <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[10px] font-bold text-purple-700">
                            ALUMNI
                          </span>
                        ) : (
                          <select
                            disabled={st?.action === 'retain'}
                            value={st?.targetBatchId || s.batchId}
                            onChange={(e) =>
                              setRowState((prev) => ({
                                ...prev,
                                [s.id]: { ...prev[s.id], targetBatchId: e.target.value },
                              }))
                            }
                            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
                          >
                            {batches.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {isAlumni ? (
                          <span className="text-[11px] text-slate-400">—</span>
                        ) : (
                          <select
                            value={st?.feePlanId || ''}
                            onChange={(e) =>
                              setRowState((prev) => ({
                                ...prev,
                                [s.id]: { ...prev[s.id], feePlanId: e.target.value },
                              }))
                            }
                            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs max-w-[200px]"
                          >
                            {feePlans.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00bbae] px-6 py-2 text-xs font-extrabold text-white disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            {saving ? 'Processing...' : `Confirm Promotion to ${targetSession}`}
          </button>
        </div>
      </div>
    </div>
  );
}
