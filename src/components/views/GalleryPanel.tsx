'use client';

import React, { useMemo, useState } from 'react';
import { Camera, Image as ImageIcon, Plus, Trash2, X } from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { uploadSchoolImage } from '@/lib/image-upload';
import { GalleryItem } from '@/types/saas';

export function GalleryPanel() {
  const {
    currentUser,
    activeSchool,
    batches,
    students,
    gallery,
    addGalleryItem,
    deleteGalleryItem,
    hasPermission,
  } = useSaaS();

  const isParent = currentUser.role === 'parent';
  const canAdd = hasPermission('notices', 'add');
  const canDelete = hasPermission('notices', 'delete');

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<GalleryItem['category']>('activity');
  const [targetType, setTargetType] = useState<GalleryItem['targetType']>('all');
  const [batchId, setBatchId] = useState(batches[0]?.id || '');
  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [galError, setGalError] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | GalleryItem['category']>('all');
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  const linkedIds = currentUser.linkedStudentIds || [];
  const myStudents = students.filter(
    (s) => linkedIds.includes(s.id) || s.parentUid === currentUser.uid
  );
  const myBatchIds = new Set(myStudents.map((s) => s.batchId));
  const myStudentIds = new Set(myStudents.map((s) => s.id));

  const visibleGallery = useMemo(() => {
    return gallery.filter((g) => {
      if (isParent) {
        if (g.targetType === 'student' && !myStudentIds.has(g.studentId || '')) {
          return false;
        }
        if (g.targetType === 'batch' && !myBatchIds.has(g.batchId || '')) {
          return false;
        }
      }
      if (filterCat !== 'all' && g.category !== filterCat) return false;
      return true;
    });
  }, [gallery, isParent, myStudentIds, myBatchIds, filterCat]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const url = await uploadSchoolImage(activeSchool.id, file, 'gallery');
      setImageUrl(url);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGalError('');
    if (!title.trim() || !imageUrl) return;
    const b = batches.find((x) => x.id === batchId);
    const s = students.find((x) => x.id === studentId);
    try {
      await addGalleryItem({
        title: title.trim(),
        caption: caption.trim() || undefined,
        category,
        imageUrl,
        targetType,
        ...(targetType === 'batch' && b
          ? { batchId: b.id, batchName: b.name }
          : {}),
        ...(targetType === 'student' && s
          ? { studentId: s.id, studentName: s.name }
          : {}),
      });
      setTitle('');
      setCaption('');
      setImageUrl('');
      setShowForm(false);
    } catch (err: unknown) {
      setGalError(err instanceof Error ? err.message : 'Failed to publish photo.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            ['all', 'activity', 'art', 'celebration', 'sports', 'classroom'] as const
          ).map((c) => (
            <button
              key={c}
              onClick={() => setFilterCat(c)}
              className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                filterCat === c
                  ? 'bg-[#00bbae] text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {!isParent && canAdd && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" /> Upload Activity Photo
          </button>
        )}
      </div>

      {galError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700">
          {galError}
        </div>
      )}

      {showForm && !isParent && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-amber-200 bg-amber-50/40 p-5 space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Photo Title (e.g. Finger Painting Fun)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              required
            />
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as GalleryItem['category'])
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="activity">Classroom Activity</option>
              <option value="art">Art &amp; Craft</option>
              <option value="celebration">Celebration / Event</option>
              <option value="sports">Sports &amp; Outdoor</option>
              <option value="classroom">Learning Moment</option>
            </select>
          </div>

          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Short caption for parents (optional)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={targetType}
              onChange={(e) =>
                setTargetType(e.target.value as GalleryItem['targetType'])
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
            >
              <option value="all">Target: Entire School</option>
              <option value="batch">Target: Specific Class / Batch</option>
              <option value="student">Target: Individual Student</option>
            </select>

            {targetType === 'batch' && (
              <select
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}

            {targetType === 'student' && (
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.admissionNo})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
              <Camera className="h-4 w-4 text-[#ff9b24]" />
              {uploading ? 'Uploading...' : imageUrl ? 'Photo Ready ✓' : 'Choose Photo'}
              <input
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
            <button
              type="submit"
              disabled={!imageUrl || uploading}
              className="rounded-xl bg-[#00bbae] px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              Publish to Gallery
            </button>
          </div>
        </form>
      )}

      {visibleGallery.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
          <ImageIcon className="h-8 w-8 mx-auto mb-2 text-slate-300" />
          No gallery photos yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleGallery.map((g) => (
            <div
              key={g.id}
              onClick={() => setLightbox(g)}
              className="group cursor-pointer rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition"
            >
              <div className="relative h-48 bg-slate-100">
                <img
                  src={g.imageUrl}
                  alt={g.title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-extrabold text-[#008f84] uppercase">
                  {g.targetType === 'all'
                    ? 'Entire School'
                    : g.targetType === 'batch'
                    ? g.batchName
                    : g.studentName}
                </span>
                {!isParent && canDelete && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteGalleryItem(g.id);
                    }}
                    className="absolute top-3 right-3 rounded-full bg-white/90 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="p-4">
                <h4 className="font-extrabold text-slate-900 text-sm">{g.title}</h4>
                {g.caption && (
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{g.caption}</p>
                )}
                <p className="text-[10px] text-slate-400 mt-2">
                  {g.createdAt} • By {g.createdBy}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full rounded-3xl bg-white overflow-hidden shadow-2xl"
          >
            <div className="relative">
              <img
                src={lightbox.imageUrl}
                alt={lightbox.title}
                className="w-full max-h-[65vh] object-contain bg-slate-950"
              />
              <button
                onClick={() => setLightbox(null)}
                className="absolute top-3 right-3 rounded-full bg-white p-2 text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5">
              <h3 className="text-base font-extrabold text-slate-900">
                {lightbox.title}
              </h3>
              {lightbox.caption && (
                <p className="text-sm text-slate-600 mt-1">{lightbox.caption}</p>
              )}
              <p className="text-xs text-slate-400 mt-2">
                {lightbox.createdAt} • {lightbox.createdBy}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
