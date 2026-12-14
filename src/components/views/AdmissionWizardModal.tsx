'use client';

import React, { useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  GraduationCap,
  HeartPulse,
  KeyRound,
  MapPin,
  User,
  X,
} from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatINR } from '@/lib/format';
import { formatDobPassword } from '@/lib/permissions';
import { uploadSchoolImage } from '@/lib/image-upload';

interface AdmissionWizardModalProps {
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

const STEPS = [
  { num: 1, title: 'Child & Parents', icon: User },
  { num: 2, title: 'Address & Pickups', icon: MapPin },
  { num: 3, title: 'Medical & Docs', icon: HeartPulse },
  { num: 4, title: 'Class & Fee Profile', icon: GraduationCap },
  { num: 5, title: 'Payment & Review', icon: CreditCard },
];

export function AdmissionWizardModal({
  onClose,
  onSuccess,
}: AdmissionWizardModalProps) {
  const { activeSchool, batches, students, feePlans, addStudent } = useSaaS();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Step 1: Child & Parents
  const [admissionNo, setAdmissionNo] = useState(
    `KN-${String(students.length + 1).padStart(3, '0')}`
  );
  const [name, setName] = useState('');
  const [dob, setDob] = useState('2022-08-15');
  const [gender, setGender] = useState<'boy' | 'girl' | 'other'>('boy');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [nationality, setNationality] = useState('Indian');
  const [aadhaarNo, setAadhaarNo] = useState('');
  const [apaarId, setApaarId] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [fatherMobile, setFatherMobile] = useState('');
  const [motherName, setMotherName] = useState('');
  const [motherMobile, setMotherMobile] = useState('');
  const [parentEmail, setParentEmail] = useState('');

  // Step 2: Address & Authorized Pickups
  const [address, setAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [pickupName, setPickupName] = useState('');
  const [pickupRelation, setPickupRelation] = useState('Grandparent');
  const [pickupPhone, setPickupPhone] = useState('');

  // Step 3: Medical & Documents
  const [allergies, setAllergies] = useState('');
  const [vaccinationStatus, setVaccinationStatus] = useState('Up to date');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [docUrls, setDocUrls] = useState<{ label: string; url: string }[]>([]);

  // Step 4: Class, Services & Fee Profile
  const [batchId, setBatchId] = useState(batches[0]?.id || '');
  const [previousSchool, setPreviousSchool] = useState('');
  const [transportOpted, setTransportOpted] = useState(false);
  const [daycareOpted, setDaycareOpted] = useState(false);
  const [feePlanId, setFeePlanId] = useState(feePlans[0]?.id || '');

  // Step 5: Parent Auto-Account & Initial Payment
  const [autoCreateParent, setAutoCreateParent] = useState(true);
  const [collectInitial, setCollectInitial] = useState(false);
  const [initialAmount, setInitialAmount] = useState('');
  const [initialMode, setInitialMode] = useState<
    'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Razorpay'
  >('UPI');

  const primaryParentName = fatherName.trim() || motherName.trim() || 'Parent';
  const primaryParentPhone = fatherMobile.trim() || motherMobile.trim();
  const dobPass = formatDobPassword(dob);
  const loginPreview =
    parentEmail.trim() ||
    (primaryParentPhone.replace(/\D/g, '').length === 10
      ? `${primaryParentPhone.replace(/\D/g, '')} (or ${primaryParentPhone.replace(/\D/g, '')}@parent.srcpreschool.in)`
      : 'Enter Email or 10-digit Mobile');

  const selectedPlan = feePlans.find((p) => p.id === feePlanId);
  const selectedBatch = batches.find((b) => b.id === batchId);

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const url = await uploadSchoolImage(activeSchool.id, file, 'students');
      setPhotoUrl(url);
    } finally {
      setUploading(false);
    }
  };

  const handleUploadDoc = async (
    label: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const url = await uploadSchoolImage(activeSchool.id, file, 'documents');
      setDocUrls((prev) => [...prev, { label, url }]);
    } finally {
      setUploading(false);
    }
  };

  const handleConfirm = async () => {
    setErrorMsg('');
    if (!name.trim() || !primaryParentPhone) {
      setErrorMsg('Please enter Child Name and Parent Mobile in Step 1.');
      return;
    }
    try {
      setSaving(true);
      await addStudent({
        admissionNo: admissionNo.trim(),
        name: name.trim(),
        dob,
        gender,
        bloodGroup,
        nationality,
        aadhaarNo: aadhaarNo.trim() || undefined,
        apaarId: apaarId.trim() || undefined,
        photoUrl: photoUrl || undefined,
        batchId: batchId || batches[0]?.id || '',
        parentName: primaryParentName,
        parentPhone: primaryParentPhone,
        parentEmail: parentEmail.trim() || undefined,
        fatherName: fatherName.trim() || undefined,
        fatherMobile: fatherMobile.trim() || undefined,
        motherName: motherName.trim() || undefined,
        motherMobile: motherMobile.trim() || undefined,
        address: address.trim() || undefined,
        emergencyContact: emergencyContact.trim() || primaryParentPhone,
        transportOpted,
        daycareOpted,
        feePlanId: feePlanId || undefined,
        previousSchool: previousSchool.trim() || undefined,
        allergies: allergies.trim() || undefined,
        vaccinationStatus,
        medicalNotes: medicalNotes.trim() || undefined,
        documentUrls: docUrls.length ? docUrls : undefined,
        authorizedPickups: pickupName.trim()
          ? [
              {
                name: pickupName.trim(),
                relation: pickupRelation,
                phone: pickupPhone.trim() || primaryParentPhone,
              },
            ]
          : [],
        autoCreateParentAccount: autoCreateParent,
        ...(collectInitial && Number(initialAmount) > 0
          ? {
              initialPayment: {
                amount: Number(initialAmount),
                mode: initialMode,
              },
            }
          : {}),
      });
      onSuccess(
        `Admitted ${name.trim()} (${admissionNo})! ${
          autoCreateParent
            ? `Parent Login: ${parentEmail.trim() || primaryParentPhone} • Password: ${dobPass}`
            : ''
        }`
      );
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to admit student.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Header + 5-Step Stepper */}
        <div className="bg-[#fff3dc] border-b border-amber-200 px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Play School – Class 5 Admission Wizard
              </h3>
              <p className="text-xs text-slate-600">
                Step {step} of 5 • Auto-generates Student 360°, 12-Month Fee Ledger &amp; Parent Login
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-full bg-white p-2 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {STEPS.map((st) => {
              const Icon = st.icon;
              const active = step === st.num;
              const done = step > st.num;
              return (
                <button
                  key={st.num}
                  type="button"
                  onClick={() => setStep(st.num)}
                  className={`flex flex-col items-center rounded-2xl p-2 text-center transition ${
                    active
                      ? 'bg-[#ff9b24] text-white shadow-sm'
                      : done
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-white/70 text-slate-500 border border-amber-100'
                  }`}
                >
                  <Icon className="h-4 w-4 mb-1" />
                  <span className="text-[10px] font-bold leading-tight">
                    {st.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[65vh] overflow-y-auto space-y-4">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/40 text-xs font-bold text-amber-700 overflow-hidden">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt="Child"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      <Camera className="h-5 w-5 mb-1" />
                      <span>{uploading ? '...' : 'Photo'}</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadPhoto}
                    className="hidden"
                  />
                </label>
                <div className="flex-1 grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Admission No
                    </label>
                    <input
                      value={admissionNo}
                      onChange={(e) => setAdmissionNo(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Child Full Name *
                    </label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name as per birth certificate"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Date of Birth * (Used as default Parent Password)
                  </label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) =>
                      setGender(e.target.value as 'boy' | 'girl' | 'other')
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="boy">Boy</option>
                    <option value="girl">Girl</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    Blood Group
                  </label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  placeholder="Nationality (e.g. Indian)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  value={aadhaarNo}
                  onChange={(e) => setAadhaarNo(e.target.value)}
                  placeholder="Child Aadhaar No (Optional)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  value={apaarId}
                  onChange={(e) => setApaarId(e.target.value)}
                  placeholder="APAAR ID (Optional)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 border-t border-slate-100 pt-3">
                <input
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  placeholder="Father's Name *"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  value={fatherMobile}
                  onChange={(e) => setFatherMobile(e.target.value)}
                  placeholder="Father's 10-Digit Mobile *"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                  placeholder="Mother's Name"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  value={motherMobile}
                  onChange={(e) => setMotherMobile(e.target.value)}
                  placeholder="Mother's Mobile"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  value={parentEmail}
                  onChange={(e) => setParentEmail(e.target.value)}
                  placeholder="Parent Email ID (for Login & Receipts)"
                  className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Residential Address
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Full home address with landmark"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Emergency Contact Number
                </label>
                <input
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Alternate emergency phone"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <h4 className="text-xs font-extrabold uppercase text-slate-600">
                  Authorized Pickup Person (Besides Parents)
                </h4>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    value={pickupName}
                    onChange={(e) => setPickupName(e.target.value)}
                    placeholder="Authorized Person Name"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    value={pickupRelation}
                    onChange={(e) => setPickupRelation(e.target.value)}
                    placeholder="Relation (e.g. Grandfather)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    value={pickupPhone}
                    onChange={(e) => setPickupPhone(e.target.value)}
                    placeholder="Phone Number"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Food / Medicine Allergies
                  </label>
                  <input
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    placeholder="e.g. Peanuts, Lactose, None"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Vaccination Status
                  </label>
                  <select
                    value={vaccinationStatus}
                    onChange={(e) => setVaccinationStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="Up to date">Up to date</option>
                    <option value="Partially completed">Partially completed</option>
                    <option value="Pending verification">Pending verification</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Medical / Special Care Notes
                </label>
                <textarea
                  rows={2}
                  value={medicalNotes}
                  onChange={(e) => setMedicalNotes(e.target.value)}
                  placeholder="Pediatrician instructions or special care notes"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                <h4 className="text-xs font-extrabold uppercase text-slate-600 flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-[#00bbae]" /> Documents Upload (Cloudinary)
                </h4>
                <div className="flex flex-wrap gap-3">
                  <label className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">
                    + Birth Certificate
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => handleUploadDoc('Birth Certificate', e)}
                      className="hidden"
                    />
                  </label>
                  <label className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">
                    + Parent ID Proof
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => handleUploadDoc('Parent ID Proof', e)}
                      className="hidden"
                    />
                  </label>
                </div>
                {docUrls.length > 0 && (
                  <div className="text-xs text-emerald-700 font-semibold">
                    Uploaded: {docUrls.map((d) => d.label).join(', ')}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Assign Class / Batch *
                  </label>
                  <select
                    value={batchId}
                    onChange={(e) => setBatchId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                  >
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.ageGroup})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Previous School (Optional, for Class 1–5)
                  </label>
                  <input
                    value={previousSchool}
                    onChange={(e) => setPreviousSchool(e.target.value)}
                    placeholder="Previous preschool / school name"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={transportOpted}
                    onChange={(e) => setTransportOpted(e.target.checked)}
                  />
                  School Transport (+₹1,200/mo)
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={daycareOpted}
                    onChange={(e) => setDaycareOpted(e.target.checked)}
                  />
                  Daycare / Meals (+₹1,500/mo)
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Assign Fee Profile (Auto-generates 12-Month Apr–Mar Ledger)
                </label>
                <select
                  value={feePlanId}
                  onChange={(e) => setFeePlanId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                >
                  <option value="">— Skip Fee Ledger for Now —</option>
                  {feePlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({formatINR(p.amount)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              {/* Auto Parent Login Box */}
              <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 space-y-2">
                <label className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <input
                    type="checkbox"
                    checked={autoCreateParent}
                    onChange={(e) => setAutoCreateParent(e.target.checked)}
                  />
                  <KeyRound className="h-4 w-4 text-[#00bbae]" />
                  Auto-create Parent Web &amp; Mobile App Login
                </label>
                {autoCreateParent && (
                  <div className="text-xs text-slate-700 pl-6 space-y-1">
                    <p>
                      <strong>Parent Login ID:</strong> {loginPreview}
                    </p>
                    <p>
                      <strong>Default Password (Child&apos;s DOB DDMMYYYY):</strong>{' '}
                      <span className="rounded bg-white px-2 py-0.5 font-mono font-bold text-[#008f84]">
                        {dobPass}
                      </span>{' '}
                      (parent can change it anytime)
                    </p>
                  </div>
                )}
              </div>

              {/* Optional Initial Payment */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
                <label className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <input
                    type="checkbox"
                    checked={collectInitial}
                    onChange={(e) => setCollectInitial(e.target.checked)}
                  />
                  Collect Admission / First Month Fee Now
                </label>
                {collectInitial && (
                  <div className="grid gap-3 sm:grid-cols-2 pl-6">
                    <input
                      type="number"
                      value={initialAmount}
                      onChange={(e) => setInitialAmount(e.target.value)}
                      placeholder="Amount Collected (₹)"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold"
                    />
                    <select
                      value={initialMode}
                      onChange={(e) =>
                        setInitialMode(
                          e.target.value as
                            | 'UPI'
                            | 'Cash'
                            | 'Card'
                            | 'Bank Transfer'
                            | 'Razorpay'
                        )
                      }
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Cash">Cash</option>
                      <option value="Card">Card</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Review Summary */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1.5">
                <div className="font-extrabold text-slate-900 text-sm mb-2">
                  Admission Summary
                </div>
                <div>
                  <strong>Child:</strong> {name || '—'} ({admissionNo}) • DOB: {dob}
                </div>
                <div>
                  <strong>Class:</strong> {selectedBatch?.name || '—'} •{' '}
                  <strong>Fee Profile:</strong> {selectedPlan?.title || 'None'}
                </div>
                <div>
                  <strong>Parent:</strong> {primaryParentName} ({primaryParentPhone || '—'})
                </div>
                <div>
                  <strong>Services:</strong> Transport {transportOpted ? 'Yes' : 'No'} •
                  Daycare {daycareOpted ? 'Yes' : 'No'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {errorMsg && (
          <div className="bg-rose-50 border-t border-rose-200 px-6 py-2 text-xs font-bold text-rose-700">
            {errorMsg}
          </div>
        )}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep(step - 1) : onClose())}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
          >
            <ChevronLeft className="h-4 w-4" /> {step > 1 ? 'Back' : 'Cancel'}
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#ff9b24] px-5 py-2 text-xs font-bold text-white"
            >
              Continue <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving || !name.trim() || !primaryParentPhone}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00bbae] px-6 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
            >
              <Check className="h-4 w-4" />{' '}
              {saving ? 'Admitting...' : 'Confirm Admission'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
