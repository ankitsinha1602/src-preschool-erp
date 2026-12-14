'use client';

import React, { useEffect, useState } from 'react';
import { MapPin, Phone, Plus, Search, UserCheck } from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { EnquiryStage } from '@/types/saas';
import { formatDate, todayISO } from '@/lib/format';

const STAGES: { value: EnquiryStage; label: string }[] = [
  { value: 'new', label: 'New Lead' },
  { value: 'visited', label: 'Visited' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'enrolled', label: 'Enrolled' },
  { value: 'closed', label: 'Closed' },
];

export function EnquiriesView() {
  const {
    enquiries,
    batches,
    addEnquiry,
    updateEnquiryStage,
    convertEnquiryToStudent,
  } = useSaaS();

  const [showForm, setShowForm] = useState(false);
  const [filterStage, setFilterStage] = useState<'all' | EnquiryStage>('all');
  const [filterBatch, setFilterBatch] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState('');
  const [childDob, setChildDob] = useState('');
  const [childGender, setChildGender] = useState<'boy' | 'girl' | 'other'>('boy');
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [locality, setLocality] = useState('');
  const [preferredBatch, setPreferredBatch] = useState(batches[0]?.name || 'Prep');
  const [source, setSource] = useState('Walk-in');
  const [priority, setPriority] = useState<'hot' | 'warm' | 'cold'>('warm');
  const [transportNeeded, setTransportNeeded] = useState(false);
  const [daycareNeeded, setDaycareNeeded] = useState(false);
  const [followUpDate, setFollowUpDate] = useState('2026-12-11');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setFollowUpDate(todayISO());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childName.trim() || !parentName.trim()) return;
    await addEnquiry({
      childName: childName.trim(),
      childAge: childAge.trim() || '2.5 yrs',
      ...(childDob ? { childDob } : {}),
      childGender,
      parentName: parentName.trim(),
      phone: phone.trim(),
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(locality.trim() ? { locality: locality.trim() } : {}),
      preferredBatch,
      source,
      stage: 'new',
      priority,
      transportNeeded,
      daycareNeeded,
      followUpDate,
      notes: notes.trim(),
    });
    setChildName('');
    setChildAge('');
    setChildDob('');
    setParentName('');
    setPhone('');
    setEmail('');
    setLocality('');
    setTransportNeeded(false);
    setDaycareNeeded(false);
    setNotes('');
    setShowForm(false);
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = enquiries.filter((e) => {
    const matchStage = filterStage === 'all' || e.stage === filterStage;
    const matchBatch = filterBatch === 'all' || e.preferredBatch === filterBatch;
    const matchSearch =
      !q ||
      e.childName.toLowerCase().includes(q) ||
      e.parentName.toLowerCase().includes(q) ||
      e.phone.toLowerCase().includes(q);
    return matchStage && matchBatch && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Admissions & Enquiries CRM
          </h2>
          <p className="text-xs text-slate-500">
            Capture detailed walk-in & website leads, track priority, and
            convert to enrolled students.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
        >
          <Plus className="h-4 w-4" />
          New Enquiry
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            Detailed Walk-in / Lead Form
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Child Full Name *
              </label>
              <input
                required
                placeholder="e.g. Aarav Sharma"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Child Age
              </label>
              <input
                placeholder="e.g. 2.5 yrs"
                value={childAge}
                onChange={(e) => setChildAge(e.target.value)}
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
                  value={childDob}
                  onChange={(e) => setChildDob(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200/90 px-2 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Gender
                </label>
                <select
                  value={childGender}
                  onChange={(e) =>
                    setChildGender(e.target.value as 'boy' | 'girl' | 'other')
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
                Parent / Guardian Name *
              </label>
              <input
                required
                placeholder="Father / Mother Name"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Primary Phone *
              </label>
              <input
                required
                placeholder="+91 98..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Locality / Area
              </label>
              <input
                placeholder="e.g. Kothrud, Pune"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Preferred Class / Batch
              </label>
              <select
                value={preferredBatch}
                onChange={(e) => setPreferredBatch(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Lead Source
                </label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200/90 px-2 py-2 text-xs"
                >
                  <option value="Walk-in">Walk-in</option>
                  <option value="Instagram">Instagram</option>
                  <option value="Google">Google</option>
                  <option value="Parent Referral">Referral</option>
                  <option value="School Website">Website</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as 'hot' | 'warm' | 'cold')
                  }
                  className="w-full rounded-2xl border border-slate-200/90 px-2 py-2 text-xs"
                >
                  <option value="hot">Hot</option>
                  <option value="warm">Warm</option>
                  <option value="cold">Cold</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Next Follow-Up Date
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-end gap-4 pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={transportNeeded}
                  onChange={(e) => setTransportNeeded(e.target.checked)}
                />
                Needs School Van / Transport
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={daycareNeeded}
                  onChange={(e) => setDaycareNeeded(e.target.checked)}
                />
                Interested in Full-Day Daycare
              </label>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Counseling / Visit Notes
              </label>
              <textarea
                rows={2}
                placeholder="Parent questions, sibling info, preferred start month..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-2xl border border-slate-200/90 px-4 py-2 text-xs font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
            >
              Save Enquiry
            </button>
          </div>
        </form>
      )}

      {/* Search & Batch Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            placeholder="Search child, parent, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-2xl border border-slate-200/90 bg-white pl-8 pr-3 py-2 text-xs"
          />
        </div>
        <select
          value={filterBatch}
          onChange={(e) => setFilterBatch(e.target.value)}
          className="rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="all">All Classes</option>
          {batches.map((b) => (
            <option key={b.id} value={b.name}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {/* Stage Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterStage('all')}
          className={`rounded-full px-3 py-1 text-xs font-medium border ${
            filterStage === 'all'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-200'
          }`}
        >
          All ({enquiries.length})
        </button>
        {STAGES.map((st) => (
          <button
            key={st.value}
            onClick={() => setFilterStage(st.value)}
            className={`rounded-full px-3 py-1 text-xs font-medium border ${
              filterStage === st.value
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {st.label} ({enquiries.filter((e) => e.stage === st.value).length})
          </button>
        ))}
      </div>

      {/* Enquiries List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((enq) => {
          const matchedBatch =
            batches.find((b) => b.name === enq.preferredBatch) || batches[0];
          return (
            <div
              key={enq.id}
              className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {enq.childName}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({enq.childAge})
                      </span>
                    </h3>
                    {enq.priority && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          enq.priority === 'hot'
                            ? 'bg-rose-100 text-rose-700'
                            : enq.priority === 'warm'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {enq.priority}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">
                    Parent: {enq.parentName} • {enq.preferredBatch} • {enq.source}
                  </p>
                </div>
                <select
                  value={enq.stage}
                  onChange={(e) =>
                    updateEnquiryStage(enq.id, e.target.value as EnquiryStage)
                  }
                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium"
                >
                  {STAGES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              {(enq.locality || enq.transportNeeded || enq.daycareNeeded) && (
                <div className="flex flex-wrap gap-2 text-[11px] text-slate-600">
                  {enq.locality && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5">
                      <MapPin className="h-3 w-3" />
                      {enq.locality}
                    </span>
                  )}
                  {enq.transportNeeded && (
                    <span className="rounded-lg bg-sky-50 text-sky-700 px-2 py-0.5 font-medium">
                      Transport Needed
                    </span>
                  )}
                  {enq.daycareNeeded && (
                    <span className="rounded-lg bg-violet-50 text-violet-700 px-2 py-0.5 font-medium">
                      Daycare
                    </span>
                  )}
                </div>
              )}

              {enq.notes && (
                <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5">
                  {enq.notes}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" />
                    {enq.phone}
                  </span>
                  <span>Follow-up: {formatDate(enq.followUpDate)}</span>
                </div>

                {enq.stage !== 'enrolled' && matchedBatch && (
                  <button
                    onClick={() => convertEnquiryToStudent(enq, matchedBatch.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Enroll Student
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
