'use client';

import React, { useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatDate } from '@/lib/format';
import { GalleryPanel } from './GalleryPanel';

export function NoticesView() {
  const { currentUser, batches, notices, addNotice, deleteNotice } = useSaaS();
  const isParent = currentUser.role === 'parent';

  const [tab, setTab] = useState<'notices' | 'gallery'>('notices');

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [target, setTarget] = useState('all');
  const [priority, setPriority] = useState<'normal' | 'important'>('normal');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const targetLabel =
      target === 'all'
        ? 'All Batches'
        : batches.find((b) => b.id === target)?.name || 'Batch';

    await addNotice({
      title: title.trim(),
      body: body.trim(),
      target,
      targetLabel,
      priority,
    });
    setTitle('');
    setBody('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Notices &amp; Activity Gallery
          </h2>
          <p className="text-xs text-slate-500">
            Broadcast school announcements or share activity photos for a student, class, or entire school.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-slate-200 bg-white p-1">
            <button
              onClick={() => setTab('notices')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                tab === 'notices'
                  ? 'bg-[#ff9b24] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Notices ({notices.length})
            </button>
            <button
              onClick={() => setTab('gallery')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                tab === 'gallery'
                  ? 'bg-[#00bbae] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Activity Gallery
            </button>
          </div>
          {!isParent && tab === 'notices' && (
            <button
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
            >
              <Plus className="h-4 w-4" />
              Post Notice
            </button>
          )}
        </div>
      </div>

      {tab === 'gallery' ? (
        <GalleryPanel />
      ) : (
        <>

      {showForm && !isParent && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900">New Announcement</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Notice Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="sm:col-span-2 rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            >
              <option value="all">Target: All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  Batch: {b.name}
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value as 'normal' | 'important')
              }
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            >
              <option value="normal">Priority: Normal</option>
              <option value="important">Priority: Important</option>
            </select>
            <textarea
              required
              placeholder="Notice details..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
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
              Publish Notice
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {notices.map((notice) => (
          <div
            key={notice.id}
            className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-2"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {notice.title}
                    </h3>
                    {notice.priority === 'important' && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                        Important
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {notice.targetLabel} • {formatDate(notice.createdAt)} • By{' '}
                    {notice.createdBy}
                  </p>
                </div>
              </div>

              {!isParent && (
                <button
                  onClick={() => deleteNotice(notice.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Delete notice"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{notice.body}</p>
          </div>
        ))}
      </div>
        </>
      )}
    </div>
  );
}
