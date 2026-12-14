'use client';

import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck,
  CreditCard,
  Eye,
  NotebookPen,
  Plus,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatDate, formatINR, getAdmissionNo } from '@/lib/format';
import { Student } from '@/types/saas';
import { AdmissionWizardModal } from './AdmissionWizardModal';
import { SessionPromotionModal } from './SessionPromotionModal';
import { MassImportModal } from './MassImportModal';
import { FileSpreadsheet, Pencil, RefreshCw, Trash2 } from 'lucide-react';

export function StudentsView() {
  const {
    currentUser,
    batches,
    students,
    feePlans,
    attendance,
    dailyLogs,
    invoices,
    milestones,
    addBatch,
    updateBatch,
    deleteBatch,
    addStudent,
  } = useSaaS();
  const isParent = currentUser.role === 'parent';

  const [selectedBatch, setSelectedBatch] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showBatchForm, setShowBatchForm] = useState(false);
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [wizardMsg, setWizardMsg] = useState('');
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [editBatchName, setEditBatchName] = useState('');
  const [editBatchTeacher, setEditBatchTeacher] = useState('');
  const [editBatchAge, setEditBatchAge] = useState('');
  const [editBatchCap, setEditBatchCap] = useState('30');
  const [ledgerStudent, setLedgerStudent] = useState<Student | null>(null);

  // Batch form
  const [batchName, setBatchName] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [capacity, setCapacity] = useState('20');
  const [room, setRoom] = useState('');
  const [timings, setTimings] = useState('9:00 AM – 12:30 PM');

  // Detailed Student form
  const [admissionNo, setAdmissionNo] = useState('');
  const [stuName, setStuName] = useState('');
  const [stuDob, setStuDob] = useState('2023-06-01');
  const [stuGender, setStuGender] = useState<'boy' | 'girl' | 'other'>('boy');
  const [bloodGroup, setBloodGroup] = useState('');
  const [stuBatch, setStuBatch] = useState(batches[0]?.id || '');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [address, setAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [transportOpted, setTransportOpted] = useState(false);
  const [daycareOpted, setDaycareOpted] = useState(false);
  const [pickupName, setPickupName] = useState('');
  const [pickupRelation, setPickupRelation] = useState('Mother');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [feePlanId, setFeePlanId] = useState(feePlans[0]?.id || '');

  const q = searchQuery.trim().toLowerCase();
  const baseStudents = isParent
    ? students.filter(
        (s) =>
          currentUser.linkedStudentIds?.includes(s.id) ||
          s.parentUid === currentUser.uid
      )
    : students;

  const visibleStudents = baseStudents.filter((s) => {
    const matchBatch = selectedBatch === 'all' || s.batchId === selectedBatch;
    const matchSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      (s.admissionNo || '').toLowerCase().includes(q) ||
      s.parentName.toLowerCase().includes(q) ||
      s.parentPhone.toLowerCase().includes(q);
    return matchBatch && matchSearch;
  });

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName.trim()) return;
    await addBatch({
      name: batchName.trim(),
      ageGroup: ageGroup.trim() || '2 – 4 yrs',
      teacherName: teacherName.trim() || 'Assigned Teacher',
      capacity: Number(capacity) || 20,
      ...(room.trim() ? { room: room.trim() } : {}),
      ...(timings.trim() ? { timings: timings.trim() } : {}),
    });
    setBatchName('');
    setAgeGroup('');
    setTeacherName('');
    setRoom('');
    setShowBatchForm(false);
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stuName.trim() || !parentName.trim()) return;
    await addStudent({
      ...(admissionNo.trim() ? { admissionNo: admissionNo.trim() } : {}),
      name: stuName.trim(),
      dob: stuDob,
      gender: stuGender,
      ...(bloodGroup.trim() ? { bloodGroup: bloodGroup.trim() } : {}),
      batchId: stuBatch || batches[0]?.id || '',
      parentName: parentName.trim(),
      parentPhone: parentPhone.trim(),
      ...(parentEmail.trim() ? { parentEmail: parentEmail.trim() } : {}),
      ...(address.trim() ? { address: address.trim() } : {}),
      ...(emergencyContact.trim()
        ? { emergencyContact: emergencyContact.trim() }
        : {}),
      transportOpted,
      daycareOpted,
      ...(feePlanId ? { feePlanId } : {}),
      authorizedPickups: [
        {
          name: pickupName.trim() || parentName.trim(),
          relation: pickupRelation,
          phone: parentPhone.trim(),
        },
      ],
      ...(medicalNotes.trim() ? { medicalNotes: medicalNotes.trim() } : {}),
    });
    setAdmissionNo('');
    setStuName('');
    setBloodGroup('');
    setParentName('');
    setParentPhone('');
    setParentEmail('');
    setAddress('');
    setEmergencyContact('');
    setPickupName('');
    setMedicalNotes('');
    setTransportOpted(false);
    setDaycareOpted(false);
    setShowStudentForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {isParent
              ? 'My Child Profile & 360° Ledger'
              : 'Batches, Students & 360° Ledger'}
          </h2>
          <p className="text-xs text-slate-500">
            {isParent
              ? 'View class details, authorized pickups, fees, and attendance.'
              : 'Manage classes, student profiles with unique Admission IDs, and click any student for their 360° Ledger.'}
          </p>
        </div>
        {!isParent && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Import Excel
            </button>
            <button
              onClick={() => setShowPromotionModal(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <RefreshCw className="h-4 w-4" />
              Promote / Re-Admit
            </button>
            <button
              onClick={() => setShowBatchForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" />
              Add Batch
            </button>
            <button
              onClick={() => setShowStudentForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
            >
              <Plus className="h-4 w-4" />
              Enroll Student
            </button>
          </div>
        )}
      </div>
      {showPromotionModal && (
        <SessionPromotionModal
          onClose={() => setShowPromotionModal(false)}
          onSuccess={(msg) => {
            setShowPromotionModal(false);
            setWizardMsg(msg);
          }}
        />
      )}
      {showImportModal && (
        <MassImportModal
          onClose={() => setShowImportModal(false)}
          onSuccess={(msg) => {
            setShowImportModal(false);
            setWizardMsg(msg);
          }}
        />
      )}

      {wizardMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 flex items-center justify-between">
          <span>{wizardMsg}</span>
          <button onClick={() => setWizardMsg('')} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {showStudentForm && !isParent && (
        <AdmissionWizardModal
          onClose={() => setShowStudentForm(false)}
          onSuccess={(msg) => setWizardMsg(msg)}
        />
      )}

      {/* Detailed Batch Cards Overview */}
      {!isParent && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {batches.map((b) => {
            const count = students.filter((s) => s.batchId === b.id).length;
            const pct = Math.min(
              100,
              Math.round((count / Math.max(1, b.capacity)) * 100)
            );
            const active = selectedBatch === b.id;
            return (
              <div
                key={b.id}
                role="button"
                tabIndex={0}
                onClick={() =>
                  setSelectedBatch(active ? 'all' : b.id)
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedBatch(active ? 'all' : b.id);
                  }
                }}
                className={`cursor-pointer text-left rounded-2xl border p-3.5 transition-colors ${
                  active
                    ? 'bg-amber-50 border-amber-400'
                    : 'bg-white border-slate-200 hover:border-amber-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-bold text-slate-900 truncate">
                    {b.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[11px] font-semibold text-amber-700 mr-1">
                      {count}/{b.capacity}
                    </span>
                    <button
                      type="button"
                      title="Edit class name & details"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingBatchId(b.id);
                        setEditBatchName(b.name);
                        setEditBatchTeacher(b.teacherName);
                        setEditBatchAge(b.ageGroup);
                        setEditBatchCap(String(b.capacity));
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {count === 0 && (
                      <button
                        type="button"
                        title="Delete empty class"
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            await deleteBatch(b.id);
                            if (selectedBatch === b.id) setSelectedBatch('all');
                            setWizardMsg(`Deleted empty class "${b.name}".`);
                          } catch (err) {
                            setWizardMsg(
                              err instanceof Error ? err.message : 'Could not delete class.'
                            );
                          }
                        }}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {b.ageGroup} • {b.teacherName}
                </p>
                {(b.room || b.timings) && (
                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                    {b.room ? `${b.room} • ` : ''}
                    {b.timings || ''}
                  </p>
                )}
                <div className="mt-2 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editingBatchId && !isParent && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!editBatchName.trim()) return;
            await updateBatch(editingBatchId, {
              name: editBatchName.trim(),
              teacherName: editBatchTeacher.trim() || 'Class Teacher',
              ageGroup: editBatchAge.trim() || '2–6 yrs',
              capacity: Math.max(1, Number(editBatchCap) || 30),
            });
            setWizardMsg(`Updated class "${editBatchName.trim()}".`);
            setEditingBatchId(null);
          }}
          className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Class Name *
            </label>
            <input
              required
              value={editBatchName}
              onChange={(e) => setEditBatchName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Class Teacher
            </label>
            <input
              value={editBatchTeacher}
              onChange={(e) => setEditBatchTeacher(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Age / Capacity
            </label>
            <div className="flex gap-1.5">
              <input
                value={editBatchAge}
                onChange={(e) => setEditBatchAge(e.target.value)}
                placeholder="3–4 yrs"
                className="w-24 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs"
              />
              <input
                type="number"
                min={1}
                value={editBatchCap}
                onChange={(e) => setEditBatchCap(e.target.value)}
                className="w-16 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={() => setEditingBatchId(null)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#ff9b24] px-4 py-2 text-xs font-bold text-white"
            >
              Save
            </button>
          </div>
        </form>
      )}

      {showBatchForm && !isParent && (
        <form
          onSubmit={handleCreateBatch}
          className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            New Class / Batch
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Class Name *
              </label>
              <input
                required
                placeholder="e.g. Prep / Nursery / UKG"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Age Group
              </label>
              <input
                placeholder="e.g. 2.5 – 3.5 yrs"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Class Teacher
              </label>
              <input
                placeholder="Teacher Name"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Room / Floor
              </label>
              <input
                placeholder="e.g. Ground Floor - Room 2"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Class Timings
              </label>
              <input
                placeholder="9:00 AM – 12:30 PM"
                value={timings}
                onChange={(e) => setTimings(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Seat Capacity
              </label>
              <input
                type="number"
                placeholder="20"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBatchForm(false)}
              className="rounded-2xl border border-slate-200/90 px-4 py-2 text-xs font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white"
            >
              Save Batch
            </button>
          </div>
        </form>
      )}

      {false && showStudentForm && !isParent && (
        <form
          onSubmit={handleCreateStudent}
          className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            Detailed Student Enrollment
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Admission No. (auto if blank)
              </label>
              <input
                placeholder="e.g. KN-011"
                value={admissionNo}
                onChange={(e) => setAdmissionNo(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Child Full Name *
              </label>
              <input
                required
                placeholder="Child Full Name"
                value={stuName}
                onChange={(e) => setStuName(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={stuDob}
                  onChange={(e) => setStuDob(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200/90 px-2 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Gender
                </label>
                <select
                  value={stuGender}
                  onChange={(e) =>
                    setStuGender(e.target.value as 'boy' | 'girl' | 'other')
                  }
                  className="w-full rounded-2xl border border-slate-200/90 px-2 py-2 text-xs"
                >
                  <option value="boy">Boy</option>
                  <option value="girl">Girl</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Assign Class / Batch *
              </label>
              <select
                value={stuBatch || batches[0]?.id || ''}
                onChange={(e) => setStuBatch(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Blood Group
              </label>
              <input
                placeholder="e.g. O+"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Parent / Guardian Name *
              </label>
              <input
                required
                placeholder="Parent Name"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Parent Phone *
              </label>
              <input
                required
                placeholder="+91 98..."
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Parent Email
              </label>
              <input
                type="email"
                placeholder="parent@email.com"
                value={parentEmail}
                onChange={(e) => setParentEmail(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Emergency Contact
              </label>
              <input
                placeholder="Alternate Phone"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Home Address
              </label>
              <input
                placeholder="Flat / Society / Locality"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Authorized Pickup Person
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Name"
                  value={pickupName}
                  onChange={(e) => setPickupName(e.target.value)}
                  className="rounded-2xl border border-slate-200/90 px-2 py-2 text-xs"
                />
                <input
                  placeholder="Relation"
                  value={pickupRelation}
                  onChange={(e) => setPickupRelation(e.target.value)}
                  className="rounded-2xl border border-slate-200/90 px-2 py-2 text-xs"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Medical / Allergy Notes
              </label>
              <input
                placeholder="Allergies, dietary notes, etc."
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Assign Fee Plan at Admission (auto-creates fee schedule)
              </label>
              <select
                value={feePlanId}
                onChange={(e) => setFeePlanId(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              >
                <option value="">No Fee Plan (Assign later)</option>
                {feePlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} — {formatINR(p.amount)} ({p.frequency})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-4 pb-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={transportOpted}
                  onChange={(e) => setTransportOpted(e.target.checked)}
                />
                Transport
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={daycareOpted}
                  onChange={(e) => setDaycareOpted(e.target.checked)}
                />
                Daycare
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowStudentForm(false)}
              className="rounded-2xl border border-slate-200/90 px-4 py-2 text-xs font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white"
            >
              Enroll Student
            </button>
          </div>
        </form>
      )}

      {/* Search & Batch Filter */}
      {!isParent && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              placeholder="Search student by name, Admission No., parent, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-slate-200/90 bg-white pl-8 pr-3 py-2 text-xs"
            />
          </div>
          <button
            onClick={() => setSelectedBatch('all')}
            className={`rounded-xl px-3 py-2 text-xs font-medium border ${
              selectedBatch === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            All Batches ({students.length})
          </button>
        </div>
      )}

      {/* Student Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleStudents.map((stu, idx) => {
          const batch = batches.find((b) => b.id === stu.batchId);
          const adm = getAdmissionNo(stu, idx);
          return (
            <div
              key={stu.id}
              className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700 font-bold text-sm">
                    {stu.name.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {stu.name}
                      </h3>
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                        {adm}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {batch?.name || 'Unassigned'} • DOB: {stu.dob}
                      {stu.bloodGroup ? ` • Blood: ${stu.bloodGroup}` : ''}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setLedgerStudent(stu)}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  360° Ledger
                </button>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  <span className="font-medium text-slate-800">Parents:</span>{' '}
                  {stu.parentName} ({stu.parentPhone})
                </p>
                {stu.medicalNotes && (
                  <p>
                    <span className="font-medium text-rose-700">Medical:</span>{' '}
                    {stu.medicalNotes}
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-[#f8faff] p-3 border border-slate-100">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Authorized Pickup
                </div>
                <div className="flex flex-wrap gap-2">
                  {stu.authorizedPickups.map((p, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2 py-1 text-xs text-slate-700"
                    >
                      <Users className="h-3 w-3 text-slate-400" />
                      {p.name} ({p.relation})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Student 360° Ledger Modal */}
      {ledgerStudent && (
        <Student360Modal
          student={ledgerStudent}
          batchName={
            batches.find((b) => b.id === ledgerStudent.batchId)?.name || 'General'
          }
          invoices={invoices.filter((i) => i.studentId === ledgerStudent.id)}
          logs={dailyLogs.filter((l) => l.studentId === ledgerStudent.id)}
          milestones={milestones.filter((m) => m.studentId === ledgerStudent.id)}
          attendanceRecords={attendance
            .filter((a) => a.records[ledgerStudent.id])
            .map((a) => ({ date: a.date, ...a.records[ledgerStudent.id] }))}
          onClose={() => setLedgerStudent(null)}
        />
      )}
    </div>
  );
}

function Student360Modal({
  student,
  batchName,
  invoices,
  logs,
  milestones,
  attendanceRecords,
  onClose,
}: {
  student: Student;
  batchName: string;
  invoices: ReturnType<typeof useSaaS>['invoices'];
  logs: ReturnType<typeof useSaaS>['dailyLogs'];
  milestones: ReturnType<typeof useSaaS>['milestones'];
  attendanceRecords: Array<{
    date: string;
    status: string;
    checkInTime?: string;
    checkOutTime?: string;
    pickedUpBy?: string;
  }>;
  onClose: () => void;
}) {
  const paidTotal = invoices
    .filter((i) => i.status === 'paid')
    .reduce((s, i) => s + i.amount, 0);
  const pendingTotal = invoices
    .filter((i) => i.status !== 'paid')
    .reduce((s, i) => s + i.amount, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 space-y-5 shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 font-bold text-lg">
              {student.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">
                  {student.name}
                </h3>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {getAdmissionNo(student)}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {batchName} • DOB: {student.dob} • Enrolled:{' '}
                {formatDate(student.enrolledAt)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Profile Details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 rounded-xl p-4">
          <div>
            <span className="text-slate-500 block">Parents & Phone</span>
            <span className="font-semibold text-slate-900">
              {student.parentName} ({student.parentPhone})
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Medical / Blood Group</span>
            <span className="font-semibold text-slate-900">
              {student.bloodGroup || '—'} •{' '}
              {student.medicalNotes || 'No allergies'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Address & Services</span>
            <span className="font-semibold text-slate-900">
              {student.address || '—'}
              {student.transportOpted ? ' • Van' : ''}
              {student.daycareOpted ? ' • Daycare' : ''}
            </span>
          </div>
        </div>

        {/* Fee Ledger */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <CreditCard className="h-3.5 w-3.5 text-amber-600" />
              Fee Ledger (Paid: {formatINR(paidTotal)} • Due:{' '}
              {formatINR(pendingTotal)})
            </h4>
          </div>
          <div className="space-y-1.5">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs"
              >
                <span>
                  <span className="font-semibold text-slate-800">
                    {inv.planTitle}
                  </span>{' '}
                  • Due {formatDate(inv.dueDate)}
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-semibold">{formatINR(inv.amount)}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      inv.status === 'paid'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {inv.status}
                  </span>
                </span>
              </div>
            ))}
            {invoices.length === 0 && (
              <p className="text-xs text-slate-400">No invoices recorded.</p>
            )}
          </div>
        </div>

        {/* Attendance + Diary + Progress */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h4 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <CalendarCheck className="h-3.5 w-3.5 text-emerald-600" />
              Attendance Log ({attendanceRecords.length})
            </h4>
            <div className="space-y-1.5">
              {attendanceRecords.slice(0, 5).map((r, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-2xl bg-[#f8faff] px-3 py-2 text-xs"
                >
                  <span>{formatDate(r.date)}</span>
                  <span className="font-semibold capitalize">{r.status}</span>
                </div>
              ))}
              {attendanceRecords.length === 0 && (
                <p className="text-xs text-slate-400">No attendance logged.</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <BookOpen className="h-3.5 w-3.5 text-sky-600" />
              Diary ({logs.length}) & Reports ({milestones.length})
            </h4>
            <div className="space-y-1.5">
              {logs.slice(0, 3).map((l) => (
                <div
                  key={l.id}
                  className="rounded-2xl bg-[#f8faff] px-3 py-2 text-xs"
                >
                  <p className="font-semibold text-slate-800">
                    <NotebookPen className="inline h-3 w-3 mr-1 text-amber-500" />
                    {formatDate(l.date)} • {l.mood}
                  </p>
                  <p className="text-slate-600">{l.activities}</p>
                </div>
              ))}
              {milestones.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-amber-50/70 px-3 py-2 text-xs"
                >
                  <p className="font-semibold text-amber-900">
                    <Award className="inline h-3 w-3 mr-1 text-amber-600" />
                    {m.term}: {m.teacherRemarks}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
