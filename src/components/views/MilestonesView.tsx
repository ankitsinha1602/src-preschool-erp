'use client';

import React, { useEffect, useState } from 'react';
import {
  Award,
  Baby,
  GraduationCap,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatDate, getAdmissionNo, studentLabel, todayISO } from '@/lib/format';
import {
  Certificate,
  CertificateType,
  MilestoneAssessment,
  SkillLevel,
} from '@/types/saas';

const SKILL_LEVELS: SkillLevel[] = ['Emerging', 'Developing', 'Proficient'];

const CERT_LABELS: Record<CertificateType, string> = {
  graduation: 'Graduation / Passing-Out Certificate',
  transfer: 'Transfer Certificate (TC)',
  bonafide: 'Bonafide Student Certificate',
};

export function MilestonesView() {
  const {
    activeSchool,
    currentUser,
    batches,
    students,
    milestones,
    certificates,
    saveMilestone,
    issueCertificate,
    deleteCertificate,
  } = useSaaS();
  const isParent = currentUser.role === 'parent';

  const [tab, setTab] = useState<'reports' | 'certificates'>('reports');

  // Progress Report state
  const [showForm, setShowForm] = useState(false);
  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [term, setTerm] = useState<'Term 1' | 'Term 2' | 'Term 3'>('Term 1');
  const [motorSkills, setMotorSkills] = useState<SkillLevel>('Developing');
  const [languageSkills, setLanguageSkills] = useState<SkillLevel>('Developing');
  const [socialSkills, setSocialSkills] = useState<SkillLevel>('Proficient');
  const [numeracySkills, setNumeracySkills] = useState<SkillLevel>('Developing');
  const [teacherRemarks, setTeacherRemarks] = useState('');
  const [reportModal, setReportModal] = useState<MilestoneAssessment | null>(
    null
  );

  // Certificate state
  const [showCertForm, setShowCertForm] = useState(false);
  const [certStudentId, setCertStudentId] = useState(students[0]?.id || '');
  const [certType, setCertType] = useState<CertificateType>('graduation');
  const [academicYear, setAcademicYear] = useState('2026–2027');
  const [issueDate, setIssueDate] = useState('2026-12-11');
  const [certRemarks, setCertRemarks] = useState(
    'Wishing a bright, joyful, and successful learning journey ahead!'
  );
  const [certModal, setCertModal] = useState<Certificate | null>(null);

  useEffect(() => {
    setIssueDate(todayISO());
  }, []);

  const linkedIds = currentUser.linkedStudentIds || [];
  const visibleMilestones = isParent
    ? milestones.filter(
        (m) =>
          linkedIds.includes(m.studentId) ||
          students.some(
            (s) => s.id === m.studentId && s.parentUid === currentUser.uid
          )
      )
    : milestones;

  const visibleCertificates = isParent
    ? certificates.filter(
        (c) =>
          linkedIds.includes(c.studentId) ||
          students.some(
            (s) => s.id === c.studentId && s.parentUid === currentUser.uid
          )
      )
    : certificates;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === (studentId || students[0]?.id));
    if (!stu) return;
    const batch = batches.find((b) => b.id === stu.batchId);
    await saveMilestone({
      studentId: stu.id,
      studentName: stu.name,
      batchName: batch?.name || 'General',
      term,
      motorSkills,
      languageSkills,
      socialSkills,
      numeracySkills,
      teacherRemarks:
        teacherRemarks.trim() || 'Shows steady progress and curiosity.',
    });
    setTeacherRemarks('');
    setShowForm(false);
  };

  const handleIssueCert = async (e: React.FormEvent) => {
    e.preventDefault();
    const stuIdx = students.findIndex(
      (s) => s.id === (certStudentId || students[0]?.id)
    );
    const stu = students[stuIdx >= 0 ? stuIdx : 0];
    if (!stu) return;
    const batch = batches.find((b) => b.id === stu.batchId);
    const created = await issueCertificate({
      studentId: stu.id,
      studentName: stu.name,
      admissionNo: getAdmissionNo(stu, stuIdx >= 0 ? stuIdx : 0),
      batchName: batch?.name || 'General',
      parentName: stu.parentName,
      dob: stu.dob,
      type: certType,
      academicYear: academicYear.trim() || '2026–2027',
      issueDate,
      remarks: certRemarks.trim(),
    });
    setShowCertForm(false);
    setCertModal(created);
  };

  const reportStudent = reportModal
    ? students.find((s) => s.id === reportModal.studentId)
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Progress Reports &amp; Passing Certificates
          </h2>
          <p className="text-xs text-slate-500">
            Record term assessments and issue printable Graduation, Transfer
            (TC), and Bonafide certificates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-slate-200 bg-white p-1">
            <button
              onClick={() => setTab('reports')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                tab === 'reports'
                  ? 'bg-[#ff9b24] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Progress Reports ({visibleMilestones.length})
            </button>
            <button
              onClick={() => setTab('certificates')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                tab === 'certificates'
                  ? 'bg-[#00bbae] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Certificates ({visibleCertificates.length})
            </button>
          </div>

          {!isParent && tab === 'reports' && (
            <button
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
            >
              <Plus className="h-4 w-4" />
              Record Assessment
            </button>
          )}
          {!isParent && tab === 'certificates' && (
            <button
              onClick={() => setShowCertForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#00bbae] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009f94]"
            >
              <Plus className="h-4 w-4" />
              Issue Certificate
            </button>
          )}
        </div>
      </div>

      {/* Progress Reports Tab */}
      {tab === 'reports' && (
        <>
          {showForm && !isParent && (
            <form
              onSubmit={handleSave}
              className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4 print:hidden"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Student Milestone Assessment
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Student *
                  </label>
                  <select
                    value={studentId || students[0]?.id || ''}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                  >
                    {students.map((s, idx) => (
                      <option key={s.id} value={s.id}>
                        {studentLabel(s, batches, idx)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Term
                  </label>
                  <select
                    value={term}
                    onChange={(e) =>
                      setTerm(e.target.value as 'Term 1' | 'Term 2' | 'Term 3')
                    }
                    className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                  >
                    <option value="Term 1">Term 1</option>
                    <option value="Term 2">Term 2</option>
                    <option value="Term 3">Term 3</option>
                  </select>
                </div>

                <SkillSelect
                  label="Motor Skills"
                  value={motorSkills}
                  onChange={setMotorSkills}
                />
                <SkillSelect
                  label="Language & Phonics"
                  value={languageSkills}
                  onChange={setLanguageSkills}
                />
                <SkillSelect
                  label="Social & Emotional"
                  value={socialSkills}
                  onChange={setSocialSkills}
                />
                <SkillSelect
                  label="Numeracy & Logic"
                  value={numeracySkills}
                  onChange={setNumeracySkills}
                />

                <textarea
                  rows={2}
                  placeholder="Teacher remarks..."
                  value={teacherRemarks}
                  onChange={(e) => setTeacherRemarks(e.target.value)}
                  className="sm:col-span-2 rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                />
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
                  className="rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Report
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:hidden">
            {visibleMilestones.map((m) => (
              <div
                key={m.id}
                className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-2xl bg-amber-50 p-2 text-amber-600">
                      <Award className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {m.studentName}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {m.batchName} • {m.term}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setReportModal(m)}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Report Card
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <Badge label="Motor" value={m.motorSkills} />
                  <Badge label="Language" value={m.languageSkills} />
                  <Badge label="Social" value={m.socialSkills} />
                  <Badge label="Numeracy" value={m.numeracySkills} />
                </div>

                <p className="text-xs text-slate-600 italic">
                  “{m.teacherRemarks}”
                </p>
              </div>
            ))}

            {visibleMilestones.length === 0 && (
              <div className="md:col-span-2 rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-8 text-center text-sm text-slate-500">
                No milestone assessments recorded yet.
              </div>
            )}
          </div>
        </>
      )}

      {/* Certificates Tab */}
      {tab === 'certificates' && (
        <>
          {showCertForm && !isParent && (
            <form
              onSubmit={handleIssueCert}
              className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4 print:hidden"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Issue Passing / Graduation / Transfer Certificate
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Student *
                  </label>
                  <select
                    value={certStudentId || students[0]?.id || ''}
                    onChange={(e) => setCertStudentId(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                  >
                    {students.map((s, idx) => (
                      <option key={s.id} value={s.id}>
                        {studentLabel(s, batches, idx)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Certificate Type *
                  </label>
                  <select
                    value={certType}
                    onChange={(e) =>
                      setCertType(e.target.value as CertificateType)
                    }
                    className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                  >
                    <option value="graduation">
                      Graduation / Passing-Out Certificate
                    </option>
                    <option value="transfer">Transfer Certificate (TC)</option>
                    <option value="bonafide">Bonafide Certificate</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Academic Year
                  </label>
                  <input
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    placeholder="2026–2027"
                    className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Certificate Remarks / Citation
                  </label>
                  <input
                    value={certRemarks}
                    onChange={(e) => setCertRemarks(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCertForm(false)}
                  className="rounded-2xl border border-slate-200/90 px-4 py-2 text-xs font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#00bbae] px-4 py-2 text-xs font-semibold text-white hover:bg-[#009f94]"
                >
                  Issue &amp; Preview Certificate
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:hidden">
            {visibleCertificates.map((c) => (
              <div
                key={c.id}
                className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-2xl bg-[#e6f9f6] p-2.5 text-[#00bbae]">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {c.studentName}{' '}
                        <span className="font-mono text-[11px] font-normal text-slate-500">
                          ({c.admissionNo})
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        {CERT_LABELS[c.type]} • {c.batchName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setCertModal(c)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#ff9b24] px-3 py-1 text-xs font-semibold text-white hover:bg-[#ea8814]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      View / Print
                    </button>
                    {!isParent && (
                      <button
                        onClick={() => deleteCertificate(c.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                        aria-label="Delete certificate"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Cert No: <span className="font-mono font-semibold">{c.certificateNo}</span>{' '}
                  • Issued {formatDate(c.issueDate)} • Academic Year {c.academicYear}
                </p>
              </div>
            ))}
            {visibleCertificates.length === 0 && (
              <div className="md:col-span-2 rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-8 text-center text-sm text-slate-500">
                No certificates issued yet. Click &quot;+ Issue Certificate&quot; to
                generate a Graduation, Transfer (TC), or Bonafide certificate.
              </div>
            )}
          </div>
        </>
      )}

      {/* Premium Printable Report Card Modal */}
      {reportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:static print:bg-transparent print:p-0">
          <div className="print-container w-full max-w-2xl rounded-3xl bg-white border-2 border-amber-300 overflow-hidden shadow-2xl print:rounded-none">
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20">
                  <Baby className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold tracking-tight">
                    {activeSchool.name}
                  </h3>
                  <p className="text-xs text-amber-100">
                    {activeSchool.address} • {activeSchool.phone}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white px-3.5 py-1 text-xs font-bold uppercase text-amber-700">
                {reportModal.term}
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div className="text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-amber-600">
                  Early Childhood Development Progress Report
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-amber-50/60 border border-amber-100 rounded-2xl p-4">
                <div>
                  <span className="text-slate-500 block">Student Name</span>
                  <span className="font-bold text-slate-900">
                    {reportModal.studentName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Admission No.</span>
                  <span className="font-mono font-bold text-slate-900">
                    {reportStudent ? getAdmissionNo(reportStudent) : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Class / Batch</span>
                  <span className="font-bold text-slate-900">
                    {reportModal.batchName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Parent</span>
                  <span className="font-bold text-slate-900">
                    {reportStudent?.parentName || '—'}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <SkillBar
                  label="Motor & Physical Development"
                  val={reportModal.motorSkills}
                />
                <SkillBar
                  label="Language, Phonics & Communication"
                  val={reportModal.languageSkills}
                />
                <SkillBar
                  label="Social & Emotional Growth"
                  val={reportModal.socialSkills}
                />
                <SkillBar
                  label="Numeracy & Cognitive Logic"
                  val={reportModal.numeracySkills}
                />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-xs">
                <span className="font-bold text-slate-700 block mb-1">
                  Class Teacher&apos;s Remarks:
                </span>
                <p className="text-slate-700 leading-relaxed">
                  {reportModal.teacherRemarks}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs text-slate-500">
                <div>
                  <div className="border-t border-slate-300 pt-1.5 font-semibold text-slate-700">
                    Class Teacher Signature
                  </div>
                </div>
                <div>
                  <div className="border-t border-slate-300 pt-1.5 font-semibold text-slate-700">
                    Principal Signature
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 print:hidden">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </button>
                <button
                  onClick={() => setReportModal(null)}
                  className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Premium Printable Passing / Transfer / Bonafide Certificate Modal */}
      {certModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:static print:bg-transparent print:p-0">
          <div className="print-container w-full max-w-2xl rounded-3xl bg-white border-4 border-double border-amber-400 overflow-hidden shadow-2xl print:rounded-none">
            <div className="bg-gradient-to-r from-[#fff3dc] via-[#ffecd2] to-[#e6f9f6] border-b-2 border-amber-300 px-8 py-6 text-center space-y-1">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff9b24] text-white shadow-sm mb-2">
                <GraduationCap className="h-7 w-7" />
              </div>
              <h3 className="text-2xl font-extrabold tracking-tight text-slate-900">
                {activeSchool.name}
              </h3>
              <p className="text-xs text-slate-600">
                {activeSchool.tagline} • {activeSchool.address} •{' '}
                {activeSchool.phone}
              </p>
              <div className="pt-2">
                <span className="inline-block rounded-full bg-slate-900 px-4 py-1 text-xs font-bold uppercase tracking-widest text-amber-300">
                  {CERT_LABELS[certModal.type]}
                </span>
              </div>
            </div>

            <div className="p-8 space-y-6">
              <div className="flex justify-between text-xs text-slate-500">
                <span>
                  Certificate No:{' '}
                  <strong className="font-mono text-slate-800">
                    {certModal.certificateNo}
                  </strong>
                </span>
                <span>
                  Date:{' '}
                  <strong className="text-slate-800">
                    {formatDate(certModal.issueDate)}
                  </strong>
                </span>
              </div>

              <div className="rounded-2xl bg-[#fffaf2] border border-amber-200/70 p-6 text-center space-y-3">
                <p className="text-xs uppercase tracking-widest text-amber-700 font-bold">
                  This is to certify that
                </p>
                <p className="text-2xl font-extrabold text-slate-900">
                  {certModal.studentName}
                </p>
                <p className="text-xs text-slate-600">
                  Ward of <strong>{certModal.parentName}</strong> • Admission No:{' '}
                  <span className="font-mono font-bold">
                    {certModal.admissionNo}
                  </span>{' '}
                  • DOB: <strong>{certModal.dob}</strong>
                </p>
                <p className="text-sm text-slate-700 leading-relaxed pt-2 max-w-lg mx-auto">
                  {certModal.type === 'graduation'
                    ? `has successfully completed ${certModal.batchName} during the academic year ${certModal.academicYear} at ${activeSchool.name} and is hereby awarded this Passing-Out Certificate.`
                    : certModal.type === 'transfer'
                    ? `was a bonafide student of ${certModal.batchName} during the academic year ${certModal.academicYear} at ${activeSchool.name} and is leaving the institution in good standing.`
                    : `is a bonafide student of ${certModal.batchName} at ${activeSchool.name} for the academic year ${certModal.academicYear}.`}
                </p>
                {certModal.remarks && (
                  <p className="text-xs italic text-slate-600 pt-1">
                    “{certModal.remarks}”
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-10 pt-8 text-center text-xs text-slate-500">
                <div>
                  <div className="border-t border-slate-300 pt-1.5 font-semibold text-slate-700">
                    Class Teacher
                  </div>
                </div>
                <div>
                  <div className="border-t border-slate-300 pt-1.5 font-semibold text-slate-700">
                    Principal / Head of School
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 print:hidden">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </button>
                <button
                  onClick={() => setCertModal(null)}
                  className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SkillSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: SkillLevel;
  onChange: (v: SkillLevel) => void;
}) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-slate-600 mb-1">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as SkillLevel)}
        className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
      >
        {SKILL_LEVELS.map((lvl) => (
          <option key={lvl} value={lvl}>
            {lvl}
          </option>
        ))}
      </select>
    </div>
  );
}

function Badge({ label, value }: { label: string; value: SkillLevel }) {
  const color =
    value === 'Proficient'
      ? 'bg-emerald-50 text-emerald-700'
      : value === 'Developing'
      ? 'bg-amber-50 text-amber-700'
      : 'bg-sky-50 text-sky-700';
  return (
    <div className={`rounded-xl px-2.5 py-1.5 ${color}`}>
      <span className="block text-[10px] uppercase opacity-75">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

function SkillBar({ label, val }: { label: string; val: SkillLevel }) {
  const pct = val === 'Proficient' ? 100 : val === 'Developing' ? 68 : 38;
  const barColor =
    val === 'Proficient'
      ? 'bg-emerald-500'
      : val === 'Developing'
      ? 'bg-amber-500'
      : 'bg-sky-500';
  return (
    <div className="space-y-1 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-medium text-slate-800">{label}</span>
        <span className="font-bold text-slate-900">{val}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
