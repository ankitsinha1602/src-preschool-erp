'use client';

import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Check, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatINR } from '@/lib/format';

interface MassImportModalProps {
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

interface ParsedRow {
  admissionNo: string;
  name: string;
  dob: string;
  gender: 'boy' | 'girl' | 'other';
  className: string;
  admissionDate: string;
  feeProfileName: string;
  admissionFee: number;
  monthlyFee: number;
  paidTillDate: number;
  fatherName: string;
  fatherMobile: string;
  motherName: string;
  parentEmail: string;
  address: string;
  transport: boolean;
  daycare: boolean;
}

function normalizeExcelDate(val: unknown, fallback: string): string {
  if (typeof val === 'number' && val > 20000) {
    const d = new Date(Math.round((val - 25569) * 86400 * 1000));
    return d.toISOString().slice(0, 10);
  }
  const str = String(val || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parts = str.split(/[\/\-]/);
  if (parts.length === 3 && parts[2].length === 4) {
    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }
  return fallback;
}

export function MassImportModal({ onClose, onSuccess }: MassImportModalProps) {
  const {
    activeSession,
    batches,
    feePlans,
    addBatch,
    addFeePlan,
    addStudent,
  } = useSaaS();

  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [autoParentLogin, setAutoParentLogin] = useState(true);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  const handleDownloadSample = () => {
    const sample = [
      {
        'Admission No': 'KN-101',
        'Student Name': 'Rohan Mehta',
        'DOB (YYYY-MM-DD)': '2022-05-14',
        Gender: 'boy',
        Class: 'Nursery',
        'Admission Date (YYYY-MM-DD)': '2026-07-01',
        'Fee Profile': feePlans[0]?.title || 'Nursery',
        'Fee Paid Till Date': 10500,
        'Father Name': 'Suresh Mehta',
        'Father Mobile': '9876501122',
        'Mother Name': 'Pooja Mehta',
        'Parent Email': 'suresh.mehta@example.com',
        Address: 'Keshri Nagar, Patna',
        Transport: 'No',
        Daycare: 'No',
      },
      {
        'Admission No': 'KN-102',
        'Student Name': 'Diya Kulkarni',
        'DOB (YYYY-MM-DD)': '2021-11-22',
        Gender: 'girl',
        Class: 'Junior KG (KG-1)',
        'Admission Date (YYYY-MM-DD)': '2026-04-05',
        'Fee Profile': feePlans[1]?.title || feePlans[0]?.title || 'Junior KG (KG-1)',
        'Fee Paid Till Date': 15500,
        'Father Name': 'Amol Kulkarni',
        'Father Mobile': '9822011223',
        'Mother Name': 'Sneha Kulkarni',
        'Parent Email': '',
        Address: 'Boring Road, Patna',
        Transport: 'Yes',
        Daycare: 'No',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    if (feePlans.length > 0) {
      const profilesSheet = XLSX.utils.json_to_sheet(
        feePlans.map((p) => ({
          'Fee Profile Name (Copy Exact)': p.title,
          Session: p.session || activeSession,
          Type: p.profileType === 're_admission' ? 'Re-Admission' : 'New Admission',
          Amount: p.amount,
        }))
      );
      XLSX.utils.book_append_sheet(wb, profilesSheet, 'Available Fee Profiles');
    }
    XLSX.writeFile(wb, 'SRC_Preschool_Mass_Admission_Template.xlsx');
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
      const today = new Date().toISOString().slice(0, 10);

      const parsed: ParsedRow[] = raw
        .map((r) => {
          const gRaw = String(r['Gender'] || 'other').toLowerCase();
          const gender: ParsedRow['gender'] =
            gRaw.startsWith('b') || gRaw.startsWith('m')
              ? 'boy'
              : gRaw.startsWith('g') || gRaw.startsWith('f')
              ? 'girl'
              : 'other';
          return {
            admissionNo: String(r['Admission No'] || '').trim(),
            name: String(r['Student Name'] || r['Name'] || '').trim(),
            dob: normalizeExcelDate(r['DOB (YYYY-MM-DD)'] || r['DOB'], '2022-06-01'),
            gender,
            className: String(r['Class'] || r['Batch'] || 'Nursery').trim(),
            admissionDate: normalizeExcelDate(
              r['Admission Date (YYYY-MM-DD)'] || r['Admission Date'],
              today
            ),
            feeProfileName: String(
              r['Fee Profile'] || r['Fee Plan'] || r['Class'] || 'Nursery'
            ).trim(),
            admissionFee: Number(r['Admission Fee'] || 0),
            monthlyFee: Number(r['Monthly Fee'] || 2500),
            paidTillDate: Number(r['Fee Paid Till Date'] || 0),
            fatherName: String(r['Father Name'] || r['Parent Name'] || '').trim(),
            fatherMobile: String(r['Father Mobile'] || r['Mobile'] || '').trim(),
            motherName: String(r['Mother Name'] || '').trim(),
            parentEmail: String(r['Parent Email'] || '').trim(),
            address: String(r['Address'] || '').trim(),
            transport: String(r['Transport'] || '').toLowerCase().startsWith('y'),
            daycare: String(r['Daycare'] || '').toLowerCase().startsWith('y'),
          };
        })
        .filter((r) => r.name && r.fatherMobile);

      if (parsed.length === 0) {
        setError(
          'No valid student rows found. Ensure "Student Name" and "Father Mobile" columns are filled.'
        );
        return;
      }
      setRows(parsed);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not parse Excel/CSV file.');
    }
  };

  const handleImport = async () => {
    if (rows.length === 0) return;
    setImporting(true);
    setError('');
    try {
      const localBatches = [...batches];
      const localPlans = [...feePlans];

      // 1. Ensure Class Batch & Fee Profile exist for every unique (class, feeProfile) in Excel
      const classPlanMap = new Map<string, { batchId: string; planId: string }>();
      for (const r of rows) {
        const classKey = r.className.toLowerCase();
        const profileKey = r.feeProfileName.toLowerCase();
        const mapKey = `${classKey}__${profileKey}`;
        if (classPlanMap.has(mapKey)) continue;

        let batch = localBatches.find((b) => b.name.toLowerCase() === classKey);
        if (!batch) {
          await addBatch({
            name: r.className,
            ageGroup: '2–6 yrs',
            teacherName: 'Class Teacher',
            capacity: 25,
          });
          batch = batches.find((b) => b.name.toLowerCase() === classKey) || batches[0];
        }

        let plan =
          localPlans.find((p) => p.title.trim().toLowerCase() === profileKey) ||
          localPlans.find(
            (p) =>
              p.title.toLowerCase().includes(profileKey) ||
              (p.title.toLowerCase().includes(classKey) &&
                p.profileType !== 're_admission')
          );
        if (!plan) {
          plan = await addFeePlan({
            title: r.feeProfileName || `${r.className} (${activeSession})`,
            amount: r.admissionFee + r.monthlyFee,
            frequency: 'monthly',
            session: activeSession,
            profileType: 'new_admission',
            category: 'Standard',
            batchId: batch?.id,
            description: `Auto-created during Mass Import for ${r.className}`,
            items: [
              ...(r.admissionFee > 0
                ? [
                    {
                      label: 'Admission & Kit Fee',
                      amount: r.admissionFee,
                      billingType: 'one_time' as const,
                    },
                  ]
                : []),
              {
                label: 'Monthly Tuition Fee',
                amount: r.monthlyFee,
                billingType: 'monthly' as const,
              },
            ],
          });
          localPlans.push(plan);
        }

        classPlanMap.set(mapKey, {
          batchId: batch?.id || batches[0]?.id || '',
          planId: plan.id,
        });
      }

      // 2. Import each student with Admission Date ledger start & Fee Paid Till Date
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        setProgress(`Importing ${i + 1} of ${rows.length}: ${r.name}...`);
        const mapped = classPlanMap.get(
          `${r.className.toLowerCase()}__${r.feeProfileName.toLowerCase()}`
        );
        await addStudent({
          admissionNo: r.admissionNo || undefined,
          name: r.name,
          dob: r.dob,
          gender: r.gender,
          batchId: mapped?.batchId || batches[0]?.id || '',
          parentName: r.fatherName || r.motherName || 'Parent',
          parentPhone: r.fatherMobile,
          parentEmail: r.parentEmail || undefined,
          fatherName: r.fatherName || undefined,
          fatherMobile: r.fatherMobile,
          motherName: r.motherName || undefined,
          address: r.address || undefined,
          transportOpted: r.transport,
          daycareOpted: r.daycare,
          feePlanId: mapped?.planId,
          session: activeSession,
          authorizedPickups: [],
          autoCreateParentAccount: autoParentLogin,
          admissionDate: r.admissionDate,
          paidTillDate: r.paidTillDate,
        });
      }

      onSuccess(
        `Successfully imported ${rows.length} student(s) with Class Fee Profiles, Admission Date ledgers, and opening paid balances!`
      );
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
      setProgress('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto">
        <div className="bg-[#fff3dc] border-b border-amber-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-[#00bbae]" /> Mass Student Admission Import (Excel / CSV)
            </h3>
            <p className="text-xs text-slate-600">
              Auto-creates Class Fee Profiles, starts each ledger from Admission Date, and applies Fee Paid Till Date.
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
            <div className="flex flex-wrap items-center gap-3">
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

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={autoParentLogin}
                onChange={(e) => setAutoParentLogin(e.target.checked)}
              />
              Auto-create Parent Logins (Email/Mobile + DOB)
            </label>
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          {rows.length > 0 && (
            <div className="rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Student</th>
                    <th className="px-3 py-2.5">Class</th>
                    <th className="px-3 py-2.5">Adm. Date (Ledger Start)</th>
                    <th className="px-3 py-2.5">Fee Profile</th>
                    <th className="px-3 py-2.5">Paid Till Date</th>
                    <th className="px-3 py-2.5">Parent Mobile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r, i) => {
                    const matchedPlan = feePlans.find(
                      (p) =>
                        p.title.trim().toLowerCase() ===
                        r.feeProfileName.toLowerCase()
                    );
                    return (
                    <tr key={i}>
                      <td className="px-3 py-2 font-bold text-slate-900">
                        {r.name}{' '}
                        <span className="text-[10px] text-slate-400">
                          {r.admissionNo || 'Auto'}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-semibold text-[#008f84]">
                        {r.className}
                      </td>
                      <td className="px-3 py-2">{r.admissionDate}</td>
                      <td className="px-3 py-2">
                        <span className="font-semibold text-slate-800">
                          {r.feeProfileName}
                        </span>{' '}
                        {matchedPlan ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Matched ✓
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                            New Profile
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-bold text-emerald-700">
                        {formatINR(r.paidTillDate)}
                      </td>
                      <td className="px-3 py-2">{r.fatherMobile}</td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 flex items-center justify-between">
          <span className="text-xs font-bold text-[#008f84]">{progress}</span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              onClick={handleImport}
              disabled={importing || rows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00bbae] px-6 py-2 text-xs font-extrabold text-white disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {importing ? 'Importing...' : `Import ${rows.length} Student(s)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
