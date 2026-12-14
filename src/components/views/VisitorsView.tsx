'use client';

import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  KeyRound,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { uploadSchoolImage } from '@/lib/image-upload';
import { PickupPass, VisitorPass } from '@/types/saas';

const PURPOSE_CHIPS = [
  'Parent Teacher Meeting',
  'Fee Submission',
  'Meet Principal',
  'Meet Class Teacher',
  'Admissions Inquiry',
  'Document Collection',
  'Vendor Delivery',
  'Maintenance Work',
  'Official Inspection',
  'Student Pickup',
];

export function VisitorsView() {
  const {
    activeSchool,
    users,
    students,
    batches,
    pickupPasses,
    visitors,
    verifyPickupPass,
    addVisitorPass,
    checkOutVisitor,
    hasPermission,
  } = useSaaS();

  const canAdd = hasPermission('visitors', 'add');
  const canEdit = hasPermission('visitors', 'edit');

  // 4-Digit Gate Pickup PIN Verifier
  const [pinInput, setPinInput] = useState('');
  const [pinResult, setPinResult] = useState<{
    status: 'valid' | 'invalid';
    pass?: PickupPass;
    message: string;
  } | null>(null);

  // Visitor Check-In Modal
  const [showModal, setShowModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [phone, setPhone] = useState('');
  const [visitorName, setVisitorName] = useState('');
  const [visitorType, setVisitorType] =
    useState<VisitorPass['visitorType']>('Parent / Guardian');
  const [accompanyingCount, setAccompanyingCount] = useState('0');
  const [addressOrCompany, setAddressOrCompany] = useState('');
  const [email, setEmail] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [idProofType, setIdProofType] =
    useState<VisitorPass['idProofType']>('Aadhaar Card');
  const [idProofNumber, setIdProofNumber] = useState('');
  const [idDocUrl, setIdDocUrl] = useState('');
  const [meetTargetType, setMeetTargetType] =
    useState<VisitorPass['meetTargetType']>('staff');
  const [meetTargetId, setMeetTargetId] = useState('');
  const [purpose, setPurpose] = useState('');
  const [gateName, setGateName] = useState('Main Gate (Gate 1)');
  const [vehicleType, setVehicleType] =
    useState<VisitorPass['vehicleType']>('No Vehicle (Walk-in)');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [belongings, setBelongings] = useState('');
  const [guardRemarks, setGuardRemarks] = useState('');
  const [visError, setVisError] = useState('');
  const [visSaving, setVisSaving] = useState(false);

  const staffList = users.filter((u) => u.role !== 'parent');

  const handleLookupPhone = () => {
    const clean = phone.replace(/\D/g, '');
    if (!clean) return;
    const prev = visitors.find((v) => v.phone.replace(/\D/g, '') === clean);
    if (prev) {
      setVisitorName(prev.visitorName);
      setVisitorType(prev.visitorType);
      setAddressOrCompany(prev.addressOrCompany || '');
      setEmail(prev.email || '');
      setIdProofType(prev.idProofType);
      setIdProofNumber(prev.idProofNumber || '');
      if (prev.photoUrl) setPhotoUrl(prev.photoUrl);
    }
  };

  const handleCheckPin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pinInput.trim();
    if (clean.length !== 4) {
      setPinResult({
        status: 'invalid',
        message: 'INCORRECT PIN — Enter a 4-digit numeric PIN.',
      });
      return;
    }
    const match = pickupPasses.find((p) => p.pin === clean && !p.used);
    if (!match) {
      setPinResult({
        status: 'invalid',
        message: `INCORRECT OR EXPIRED PIN (${clean}) — Do NOT release child.`,
      });
      return;
    }
    setPinResult({
      status: 'valid',
      pass: match,
      message: `CORRECT PIN ✓ — Authorized for ${match.studentName}`,
    });
  };

  const handleReleaseChild = async () => {
    if (!pinResult?.pass) return;
    await verifyPickupPass(pinResult.pass.id);
    setPinInput('');
    setPinResult({
      status: 'valid',
      message: `Child ${pinResult.pass.studentName} safely released to ${pinResult.pass.authorizedPerson}!`,
    });
  };

  const handleUpload = async (
    kind: 'photo' | 'id',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const url = await uploadSchoolImage(activeSchool.id, file, 'visitors');
      if (kind === 'photo') setPhotoUrl(url);
      else setIdDocUrl(url);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    setVisError('');
    if (!phone.trim() || !visitorName.trim() || !purpose.trim()) {
      setVisError('Please fill Phone, Visitor Name, and Purpose.');
      return;
    }

    let targetName = 'School Office';
    if (meetTargetType === 'staff') {
      targetName =
        staffList.find((s) => s.uid === meetTargetId)?.name ||
        staffList[0]?.name ||
        'Staff Member';
    } else if (meetTargetType === 'student') {
      const stu = students.find((s) => s.id === meetTargetId) || students[0];
      const b = batches.find((bt) => bt.id === stu?.batchId);
      targetName = stu ? `${stu.name} (${b?.name || ''})` : 'Student';
    }

    try {
      setVisSaving(true);
      await addVisitorPass({
        phone: phone.trim(),
        visitorName: visitorName.trim(),
        visitorType,
        accompanyingCount: Number(accompanyingCount || 0),
        addressOrCompany: addressOrCompany.trim() || undefined,
        email: email.trim() || undefined,
        photoUrl: photoUrl || undefined,
        idProofType,
        idProofNumber: idProofNumber.trim() || undefined,
        idDocUrl: idDocUrl || undefined,
        meetTargetType,
        meetTargetId: meetTargetId || undefined,
        meetTargetName: targetName,
        purpose: purpose.trim(),
        gateName,
        vehicleType,
        vehicleNumber: vehicleNumber.trim() || undefined,
        belongings: belongings.trim() || undefined,
        guardRemarks: guardRemarks.trim() || undefined,
      });

      setShowModal(false);
      setPhone('');
      setVisitorName('');
      setPurpose('');
      setPhotoUrl('');
      setIdDocUrl('');
    } catch (err: unknown) {
      setVisError(
        err instanceof Error ? err.message : 'Failed to save visitor gate pass.'
      );
    } finally {
      setVisSaving(false);
    }
  };

  const insideCount = visitors.filter((v) => v.status === 'inside').length;
  const activePins = pickupPasses.filter((p) => !p.used);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Gatekeeper Desk &amp; Visitor Gate Pass
          </h2>
          <p className="text-sm text-slate-500">
            Verify 4-digit parent alternate Pickup PINs and log walk-in visitors &amp; vendors.
          </p>
        </div>
        {canAdd && (
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#e5891b]"
          >
            <Plus className="h-4 w-4" /> New Visitor Check-In
          </button>
        )}
      </div>

      {/* 4-Digit Pickup PIN Verifier + Summary */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-3xl border border-teal-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#00bbae]" /> Alternate Pickup 4-Digit PIN Verification
            </h3>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
              {activePins.length} Active PIN(s) Today
            </span>
          </div>

          <form onSubmit={handleCheckPin} className="flex flex-wrap gap-2">
            <input
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Enter 4-Digit PIN from Parent App"
              maxLength={4}
              className="flex-1 min-w-[200px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-lg font-extrabold tracking-[0.35em] text-slate-900"
            />
            <button
              type="submit"
              className="rounded-2xl bg-[#00bbae] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#009e93]"
            >
              Verify PIN
            </button>
          </form>

          {pinResult && (
            <div
              className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                pinResult.status === 'valid'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-rose-300 bg-rose-50 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-3">
                {pinResult.status === 'valid' ? (
                  <CheckCircle2 className="h-7 w-7 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="h-7 w-7 text-rose-600 shrink-0" />
                )}
                <div>
                  <div className="text-sm font-extrabold">{pinResult.message}</div>
                  {pinResult.pass && (
                    <div className="text-xs mt-0.5">
                      Authorized Person: <strong>{pinResult.pass.authorizedPerson}</strong> • Valid:{' '}
                      {pinResult.pass.validDate}
                    </div>
                  )}
                </div>
              </div>
              {pinResult.pass && (
                <button
                  onClick={handleReleaseChild}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  Confirm &amp; Release Child
                </button>
              )}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-amber-200 bg-[#fff3dc] p-5 flex flex-col justify-between">
          <div>
            <span className="text-xs font-extrabold uppercase text-amber-800">
              Gate Live Status
            </span>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white p-3">
                <div className="text-[11px] font-bold text-slate-500">Visitors Inside</div>
                <div className="text-2xl font-black text-[#ff9b24]">{insideCount}</div>
              </div>
              <div className="rounded-2xl bg-white p-3">
                <div className="text-[11px] font-bold text-slate-500">Total Today</div>
                <div className="text-2xl font-black text-slate-900">{visitors.length}</div>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-amber-900/80 mt-3">
            Every verified Pickup PIN automatically sends a Safe Release notification to the parent.
          </p>
        </div>
      </div>

      {/* Visitor Log Table */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#ff9b24]" /> Visitor &amp; Gate Log ({visitors.length})
        </h3>
        {visitors.length === 0 ? (
          <p className="text-sm text-slate-400">
            No visitors checked in yet. Click &ldquo;New Visitor Check-In&rdquo; above.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {visitors.map((v) => (
              <div
                key={v.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  {v.photoUrl ? (
                    <img
                      src={v.photoUrl}
                      alt={v.visitorName}
                      className="h-11 w-11 rounded-2xl object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="h-11 w-11 rounded-2xl bg-amber-50 flex items-center justify-center font-extrabold text-[#ff9b24]">
                      {v.visitorName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="font-extrabold text-slate-900 text-sm">
                      {v.visitorName}{' '}
                      <span className="text-[11px] font-bold text-[#008f84]">
                        ({v.visitorType})
                      </span>
                    </div>
                    <div className="text-slate-500">
                      {v.phone} • Meeting: <strong>{v.meetTargetName}</strong> • {v.purpose}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {v.gateName} • In: {v.checkInTime}
                      {v.checkOutTime ? ` • Out: ${v.checkOutTime}` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {v.status === 'inside' ? (
                    canEdit ? (
                      <button
                        onClick={() => checkOutVisitor(v.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-50 border border-rose-200 px-3 py-1.5 font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Check Out
                      </button>
                    ) : (
                      <span className="rounded-full bg-amber-50 px-3 py-1 font-bold text-amber-700">
                        INSIDE
                      </span>
                    )
                  ) : (
                    <span className="rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-600">
                      CHECKED OUT
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Visitor Check-In Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-6 overflow-y-auto">
          <form
            onSubmit={handleSaveVisitor}
            className="w-full max-w-3xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto"
          >
            <div className="bg-[#fff3dc] border-b border-amber-200 px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-[#ff9b24]" /> Visitor Gate Pass Check-In
              </h3>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
              <div className="flex flex-wrap gap-4 items-start">
                <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/40 text-xs font-bold text-amber-700 overflow-hidden shrink-0">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt="Visitor"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      <Camera className="h-5 w-5 mb-1" />
                      <span>{uploading ? '...' : 'Add Photo'}</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUpload('photo', e)}
                    className="hidden"
                  />
                </label>

                <div className="flex-1 grid gap-3 sm:grid-cols-2">
                  <div className="flex gap-1.5">
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile number *"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      required
                    />
                    <button
                      type="button"
                      onClick={handleLookupPhone}
                      title="Lookup returning visitor"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 text-slate-600 hover:bg-slate-100"
                    >
                      <Search className="h-4 w-4" />
                    </button>
                  </div>
                  <input
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="Visitor Full Name *"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    required
                  />
                  <select
                    value={visitorType}
                    onChange={(e) =>
                      setVisitorType(e.target.value as VisitorPass['visitorType'])
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="Parent / Guardian">Parent / Guardian</option>
                    <option value="Vendor">Vendor</option>
                    <option value="Guest">Guest</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Official">Official</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={accompanyingCount}
                    onChange={(e) => setAccompanyingCount(e.target.value)}
                    placeholder="Accompanying Persons (0)"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={addressOrCompany}
                  onChange={(e) => setAddressOrCompany(e.target.value)}
                  placeholder="Address / Company / City"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address (Optional)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              {/* Identity Verification */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="text-xs font-extrabold uppercase text-slate-600">
                  Identity Verification
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    value={idProofType}
                    onChange={(e) =>
                      setIdProofType(e.target.value as VisitorPass['idProofType'])
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    <option value="Aadhaar Card">Aadhaar Card</option>
                    <option value="Driving License">Driving License</option>
                    <option value="PAN Card">PAN Card</option>
                    <option value="Voter ID">Voter ID</option>
                    <option value="Other">Other</option>
                  </select>
                  <input
                    value={idProofNumber}
                    onChange={(e) => setIdProofNumber(e.target.value)}
                    placeholder="ID Proof Number"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <label className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 text-center">
                    {idDocUrl ? 'ID Uploaded ✓' : 'Upload ID Card'}
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => handleUpload('id', e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Whom to Meet & Purpose */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold uppercase text-slate-600">
                  Whom to Meet &amp; Purpose
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { k: 'staff', l: 'Staff / Teacher' },
                      { k: 'student', l: 'Student / Ward' },
                      { k: 'office', l: 'Office / Department' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.k}
                      type="button"
                      onClick={() => setMeetTargetType(t.k)}
                      className={`rounded-xl px-4 py-2 text-xs font-bold border ${
                        meetTargetType === t.k
                          ? 'bg-[#7c4d24] text-white border-[#7c4d24]'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>

                {meetTargetType === 'staff' && (
                  <select
                    value={meetTargetId}
                    onChange={(e) => setMeetTargetId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="">Choose staff member to meet</option>
                    {staffList.map((s) => (
                      <option key={s.uid} value={s.uid}>
                        {s.name} ({s.role})
                      </option>
                    ))}
                  </select>
                )}
                {meetTargetType === 'student' && (
                  <select
                    value={meetTargetId}
                    onChange={(e) => setMeetTargetId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="">Choose student to meet</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.admissionNo})
                      </option>
                    ))}
                  </select>
                )}

                <input
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Purpose of Visit * (e.g. Fee Payment, Parent Meeting, Delivery)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
                <div className="flex flex-wrap gap-1.5">
                  {PURPOSE_CHIPS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setPurpose(c)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-amber-50 hover:border-amber-200"
                    >
                      + {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* Gate & Vehicle */}
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  value={gateName}
                  onChange={(e) => setGateName(e.target.value)}
                  placeholder="Gate Name"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <select
                  value={vehicleType}
                  onChange={(e) =>
                    setVehicleType(e.target.value as VisitorPass['vehicleType'])
                  }
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="No Vehicle (Walk-in)">No Vehicle (Walk-in)</option>
                  <option value="Two-Wheeler">Two-Wheeler</option>
                  <option value="Car / Four-Wheeler">Car / Four-Wheeler</option>
                  <option value="Commercial">Commercial</option>
                </select>
                <input
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  placeholder="Vehicle Reg. Number"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={belongings}
                  onChange={(e) => setBelongings(e.target.value)}
                  placeholder="Belongings / Items Declared"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  value={guardRemarks}
                  onChange={(e) => setGuardRemarks(e.target.value)}
                  placeholder="Guard Remarks / Internal Notes"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 flex flex-wrap items-center justify-between gap-2">
              {visError ? (
                <span className="text-xs font-bold text-rose-600">{visError}</span>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={visSaving}
                  className="rounded-xl bg-[#00bbae] px-6 py-2 text-xs font-extrabold text-white disabled:opacity-50"
                >
                  {visSaving ? 'Saving...' : 'Issue Gate Pass & Check In'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
