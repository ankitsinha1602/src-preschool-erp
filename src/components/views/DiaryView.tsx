'use client';

import React, { useState } from 'react';
import { ImagePlus, NotebookPen, Plus, Smile, X } from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { MoodType } from '@/types/saas';
import { formatDate, generateId, studentLabel, todayISO } from '@/lib/format';
import { uploadDiaryPhoto } from '@/lib/image-upload';

const MAX_PHOTOS = 4;

export function DiaryView() {
  const { activeSchool, currentUser, batches, students, dailyLogs, addDailyLog } =
    useSaaS();
  const isParent = currentUser.role === 'parent';

  const [showForm, setShowForm] = useState(false);
  const [filterBatchId, setFilterBatchId] = useState('all');
  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [meals, setMeals] = useState('');
  const [napTime, setNapTime] = useState('');
  const [mood, setMood] = useState<MoodType>('happy');
  const [activities, setActivities] = useState('');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const linkedIds = currentUser.linkedStudentIds || [];
  const visibleLogs = isParent
    ? dailyLogs.filter(
        (l) =>
          linkedIds.includes(l.studentId) ||
          students.some(
            (s) => s.id === l.studentId && s.parentUid === currentUser.uid
          )
      )
    : dailyLogs;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...selected].slice(0, MAX_PHOTOS));
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === (studentId || students[0]?.id));
    if (!stu) return;
    setUploading(true);
    try {
      const logId = generateId('log');
      const photoUrls = await Promise.all(
        files.map((file, idx) =>
          uploadDiaryPhoto(activeSchool.id, logId, file, idx)
        )
      );

      await addDailyLog({
        id: logId,
        studentId: stu.id,
        studentName: stu.name,
        batchId: stu.batchId,
        date: todayISO(),
        meals: meals.trim() || 'Finished snack & lunch',
        napTime: napTime.trim() || '12:30 PM – 02:00 PM',
        mood,
        activities: activities.trim() || 'Circle time & free play',
        notes: notes.trim(),
        photoUrls,
      });
      setMeals('');
      setNapTime('');
      setActivities('');
      setNotes('');
      setFiles([]);
      setShowForm(false);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Daily Activity Diary
          </h2>
          <p className="text-xs text-slate-500">
            Share meals, nap times, mood, and up to 4 compressed classroom
            photos with parents.
          </p>
        </div>
        {!isParent && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
          >
            <Plus className="h-4 w-4" />
            Add Diary Entry
          </button>
        )}
      </div>

      {showForm && !isParent && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            New Daily Update
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Filter by Class
              </label>
              <select
                value={filterBatchId}
                onChange={(e) => {
                  const bId = e.target.value;
                  setFilterBatchId(bId);
                  const first = students.find(
                    (s) => bId === 'all' || s.batchId === bId
                  );
                  if (first) setStudentId(first.id);
                }}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              >
                <option value="all">All Classes</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Student *
              </label>
              <select
                value={studentId || students[0]?.id || ''}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
              >
                {students
                  .filter(
                    (s) => filterBatchId === 'all' || s.batchId === filterBatchId
                  )
                  .map((s, idx) => (
                    <option key={s.id} value={s.id}>
                      {studentLabel(s, batches, idx)}
                    </option>
                  ))}
              </select>
            </div>
            <select
              value={mood}
              onChange={(e) => setMood(e.target.value as MoodType)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            >
              <option value="happy">Mood: Happy</option>
              <option value="energetic">Mood: Energetic</option>
              <option value="calm">Mood: Calm</option>
              <option value="sleepy">Mood: Sleepy</option>
              <option value="fussy">Mood: Fussy</option>
            </select>
            <input
              placeholder="Meals (e.g. Finished poha & fruit)"
              value={meals}
              onChange={(e) => setMeals(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
            <input
              placeholder="Nap Time (e.g. 12:30 PM – 02:00 PM)"
              value={napTime}
              onChange={(e) => setNapTime(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Activities (e.g. Clay modeling, rhymes)"
              value={activities}
              onChange={(e) => setActivities(e.target.value)}
              className="sm:col-span-2 rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Teacher's note for parents..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="sm:col-span-2 rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>

          {/* Photo Picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-100">
                <ImagePlus className="h-4 w-4 text-amber-600" />
                Add Photos ({files.length}/{MAX_PHOTOS})
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={files.length >= MAX_PHOTOS}
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              <span className="text-[11px] text-slate-400">
                Auto-compressed for fast mobile loading
              </span>
            </div>

            {files.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {files.map((f, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs text-amber-800"
                  >
                    <span className="max-w-[140px] truncate">{f.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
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
              disabled={uploading}
              className="rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              {uploading ? 'Compressing & Uploading...' : 'Publish Update'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleLogs.map((log) => (
          <div
            key={log.id}
            className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-3"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                  <NotebookPen className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {log.studentName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {formatDate(log.date)} • By {log.createdBy}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 capitalize">
                <Smile className="h-3.5 w-3.5" />
                {log.mood}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-2xl bg-[#f8faff] p-2.5">
                <span className="font-semibold text-slate-700 block">Meals</span>
                <span className="text-slate-600">{log.meals}</span>
              </div>
              <div className="rounded-2xl bg-[#f8faff] p-2.5">
                <span className="font-semibold text-slate-700 block">Nap</span>
                <span className="text-slate-600">{log.napTime}</span>
              </div>
            </div>

            <div className="text-xs space-y-1">
              <p className="text-slate-700">
                <span className="font-semibold">Activities:</span>{' '}
                {log.activities}
              </p>
              {log.notes && (
                <p className="text-slate-600 italic">“{log.notes}”</p>
              )}
            </div>

            {log.photoUrls && log.photoUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {log.photoUrls.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightboxUrl(url)}
                    className="overflow-hidden rounded-2xl border border-slate-200/90 aspect-square bg-slate-100 hover:opacity-90"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`${log.studentName} activity ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div className="relative max-w-3xl max-h-[85vh]">
            <button
              onClick={() => setLightboxUrl(null)}
              className="absolute -top-3 -right-3 rounded-full bg-white p-1.5 text-slate-700 shadow"
              aria-label="Close photo"
            >
              <X className="h-4 w-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt="Activity preview"
              className="max-h-[85vh] rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
