'use client';

import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Check, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatINR } from '@/lib/format';
import { FeeLineItem } from '@/types/saas';

interface FeeProfileImportModalProps {
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

interface GroupedProfile {
  title: string;
  className: string;
  profileType: 'new_admission' | 're_admission';
  session: string;
  category: 'Standard' | 'Daycare' | 'Residential';
  items: FeeLineItem[];
  totalAmount: number;
}

function parseBillingType(raw: unknown): 'one_time' | 'monthly' | 'quarterly' {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('one') || s.includes('adm') || s.includes('join')) return 'one_time';
  if (s.includes('quart') || s.includes('qtr') || s.includes('3')) return 'quarterly';
  return 'monthly';
}

export function FeeProfileImportModal({
  onClose,
  onSuccess,
}: FeeProfileImportModalProps) {
  const { batches, feePlans, activeSession, addFeePlan } = useSaaS();

  const [profiles, setProfiles] = useState<GroupedProfile[]>([]);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  const handleDownloadSample = () => {
    const sample = [
      {
        'Profile Name': 'Nursery (New Admission)',
        Class: 'Nursery',
        'Profile Type': 'New Admission',
        Session: activeSession || '2026-2027',
        Category: 'Standard',
        'Item Name': 'Admission & Registration Fee',
        Frequency: 'One-Time',
        Amount: 3000,
      },
      {
        'Profile Name': 'Nursery (New Admission)',
        Class: 'Nursery',
        'Profile Type': 'New Admission',
        Session: activeSession || '2026-2027',
        Category: 'Standard',
        'Item Name': 'Monthly Tuition Fee',
        Frequency: 'Monthly',
        Amount: 2500,
      },
      {
        'Profile Name': 'Nursery (New Admission)',
        Class: 'Nursery',
        'Profile Type': 'New Admission',
        Session: activeSession || '2026-2027',
        Category: 'Standard',
        'Item Name': 'Activity & Craft Kit',
        Frequency: 'Quarterly',
        Amount: 1500,
      },
      {
        'Profile Name': 'Nursery (Re-Admission)',
        Class: 'Nursery',
        'Profile Type': 'Re-Admission',
        Session: activeSession || '2026-2027',
        Category: 'Standard',
        'Item Name': 'Annual Re-Registration Fee',
        Frequency: 'One-Time',
        Amount: 1500,
      },
      {
        'Profile Name': 'Nursery (Re-Admission)',
        Class: 'Nursery',
        'Profile Type': 'Re-Admission',
        Session: activeSession || '2026-2027',
        Category: 'Standard',
        'Item Name': 'Monthly Tuition Fee',
        Frequency: 'Monthly',
        Amount: 2500,
      },
      {
        'Profile Name': 'Nursery (Re-Admission)',
        Class: 'Nursery',
        'Profile Type': 'Re-Admission',
        Session: activeSession || '2026-2027',
        Category: 'Standard',
        'Item Name': 'Activity & Craft Kit',
        Frequency: 'Quarterly',
        Amount: 1500,
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Fee Profiles');
    XLSX.writeFile(wb, 'SRC_Preschool_Fee_Profiles_Template.xlsx');
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);

      const map = new Map<string, GroupedProfile>();
      for (const r of raw) {
        const title = String(r['Profile Name'] || r['Fee Profile'] || r['Title'] || '').trim();
        const itemLabel = String(r['Item Name'] || r['Fee Type'] || r['Particulars'] || '').trim();
        const amount = Number(r['Amount'] || 0);
        if (!title || !itemLabel) continue;

        const key = title.toLowerCase();
        const billingType = parseBillingType(r['Frequency'] || r['Billing Type']);
        const typeRaw = String(r['Profile Type'] || '').toLowerCase();
        const profileType: 'new_admission' | 're_admission' =
          typeRaw.includes('re') ? 're_admission' : 'new_admission';
        const catRaw = String(r['Category'] || 'Standard').toLowerCase();
        const category: 'Standard' | 'Daycare' | 'Residential' =
          catRaw.includes('day')
            ? 'Daycare'
            : catRaw.includes('res')
            ? 'Residential'
            : 'Standard';

        const existing = map.get(key);
        if (existing) {
          existing.items.push({ label: itemLabel, amount, billingType });
          existing.totalAmount += amount;
        } else {
          map.set(key, {
            title,
            className: String(r['Class'] || r['Batch'] || '').trim(),
            profileType,
            session: String(r['Session'] || activeSession || '2026-2027').trim(),
            category,
            items: [{ label: itemLabel, amount, billingType }],
            totalAmount: amount,
          });
        }
      }

      const list = Array.from(map.values());
      if (list.length === 0) {
        setError(
          'No valid Fee Profiles found. Ensure "Profile Name", "Item Name", "Frequency", and "Amount" columns are filled.'
        );
        return;
      }
      setProfiles(list);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not parse Excel/CSV file.');
    }
  };

  const handleImport = async () => {
    if (profiles.length === 0) return;
    setImporting(true);
    setError('');
    try {
      for (let i = 0; i < profiles.length; i++) {
        const p = profiles[i];
        setProgress(`Importing ${i + 1} of ${profiles.length}: ${p.title}...`);
        const matchedBatch = p.className
          ? batches.find((b) => b.name.toLowerCase() === p.className.toLowerCase())
          : undefined;
        await addFeePlan({
          title: p.title,
          amount: p.totalAmount,
          frequency: 'monthly',
          session: p.session,
          profileType: p.profileType,
          category: p.category,
          batchId: matchedBatch?.id,
          description: `Imported via Bulk Fee Profile Excel (${p.items.length} line items)`,
          items: p.items,
        });
      }
      onSuccess(`Successfully imported ${profiles.length} Fee Profile(s)!`);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
      setProgress('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-white border border-amber-100 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-[#fff7e6] to-[#eefaf6]">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-[#008f84]" />
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Bulk Import Fee Profiles (Excel / CSV)
              </h3>
              <p className="text-[11px] text-slate-500">
                Rows with the same Profile Name are grouped into one package with One-Time, Monthly &amp; Quarterly items
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <Download className="h-4 w-4 text-[#ff9b24]" /> Download Sample Excel (.xlsx)
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#ff9b24] px-4 py-2 text-xs font-bold text-white">
                <Upload className="h-4 w-4" /> Upload Excel / CSV
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFile}
                  className="hidden"
                />
              </label>
            </div>
            <span className="text-[11px] text-slate-500 font-semibold">
              Existing profiles: {feePlans.length}
            </span>
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          {profiles.length > 0 && (
            <div className="rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Profile Name</th>
                    <th className="px-3 py-2.5">Class / Type</th>
                    <th className="px-3 py-2.5">Line Items (One-Time / Monthly / Quarterly)</th>
                    <th className="px-3 py-2.5 text-right">Package Sum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {profiles.map((p, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2.5 font-bold text-slate-900">
                        {p.title}
                        <div className="text-[10px] font-normal text-slate-400">
                          Session {p.session} • {p.category}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="font-semibold text-[#008f84]">
                          {p.className || 'General'}
                        </span>
                        <div className="text-[10px] text-slate-500">
                          {p.profileType === 're_admission'
                            ? 'Re-Admission'
                            : 'New Admission'}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 space-y-1">
                        {p.items.map((it, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-3">
                            <span>
                              {it.label}{' '}
                              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                {it.billingType === 'one_time'
                                  ? 'One-Time'
                                  : it.billingType === 'quarterly'
                                  ? 'Quarterly'
                                  : 'Monthly'}
                              </span>
                            </span>
                            <span className="font-semibold">{formatINR(it.amount)}</span>
                          </div>
                        ))}
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-slate-900">
                        {formatINR(p.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50">
          <span className="text-xs font-semibold text-slate-500">
            {progress || `${profiles.length} fee profile(s) ready to import`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={importing || profiles.length === 0}
              onClick={handleImport}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00bbae] px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {importing ? 'Importing...' : `Import ${profiles.length} Fee Profiles`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
