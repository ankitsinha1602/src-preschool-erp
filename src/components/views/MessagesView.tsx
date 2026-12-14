'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { formatDate, studentLabel, todayISO } from '@/lib/format';
import { SchoolEvent } from '@/types/saas';

const EVENT_COLORS: Record<
  SchoolEvent['type'],
  { bg: string; text: string; label: string }
> = {
  holiday: { bg: 'bg-rose-100', text: 'text-rose-700', label: 'Holiday' },
  celebration: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Celebration' },
  activity: { bg: 'bg-teal-100', text: 'text-teal-700', label: 'Activity' },
  ptm: { bg: 'bg-purple-100', text: 'text-purple-700', label: 'PTM' },
  exam: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Exam / Assessment' },
};

export function MessagesView() {
  const {
    currentUser,
    batches,
    students,
    users,
    messages,
    events,
    sendMessage,
    addEvent,
    deleteEvent,
    pushNotification,
  } = useSaaS();
  const isParent = currentUser.role === 'parent';

  const [tab, setTab] = useState<'chat' | 'calendar'>('chat');
  const linkedIds = currentUser.linkedStudentIds || [];
  const visibleStudents = isParent
    ? students.filter(
        (s) => linkedIds.includes(s.id) || s.parentUid === currentUser.uid
      )
    : students;

  const [selectedStudentId, setSelectedStudentId] = useState(
    visibleStudents[0]?.id || ''
  );
  const activeStudent =
    visibleStudents.find((s) => s.id === selectedStudentId) ||
    visibleStudents[0];
  const activeBatch = batches.find((b) => b.id === activeStudent?.batchId);

  // Build Multi-Channel Inbox for the active student
  const teachers = users.filter(
    (u) => u.role === 'teacher' || u.role === 'school_admin'
  );
  const channels = useMemo(() => {
    const list: {
      id: string;
      type: 'class_broadcast' | 'subject_teacher' | 'office_helpdesk';
      title: string;
      subtitle: string;
      subject?: string;
    }[] = [];

    if (activeBatch) {
      list.push({
        id: `class_${activeBatch.id}`,
        type: 'class_broadcast',
        title: `${activeBatch.name} Class Group`,
        subtitle: `Class notices & announcements (${activeBatch.teacherName})`,
      });
    }
    list.push({
      id: `ct_${activeStudent?.id || 'stu'}`,
      type: 'subject_teacher',
      title: `Class Teacher (${activeBatch?.teacherName || 'Ms. Priya'})`,
      subtitle: 'Daily Care & General 1-on-1',
      subject: 'Class Teacher',
    });
    ['English & Phonics', 'Math & Numeracy', 'Art & Activities'].forEach((sub) => {
      const matchedTeacher = teachers.find(
        (t) => t.subject?.toLowerCase() === sub.toLowerCase()
      );
      list.push({
        id: `sub_${sub.toLowerCase().replace(/[^a-z]/g, '')}_${activeStudent?.id || 'stu'}`,
        type: 'subject_teacher',
        title: sub,
        subtitle: matchedTeacher ? `Teacher: ${matchedTeacher.name}` : 'Subject Teacher Chat',
        subject: sub,
      });
    });
    list.push({
      id: `office_${activeStudent?.id || 'stu'}`,
      type: 'office_helpdesk',
      title: 'School Office & Fee Desk',
      subtitle: 'Fees, Transport & Certificates',
    });
    return list;
  }, [activeBatch, activeStudent, teachers]);

  const [selectedChannelId, setSelectedChannelId] = useState('');
  const activeChannel =
    channels.find((c) => c.id === selectedChannelId) || channels[0];
  const [body, setBody] = useState('');

  // Calendar state
  const [calViewDate, setCalViewDate] = useState(() => new Date());
  const [calFilter, setCalFilter] = useState<'all' | SchoolEvent['type']>('all');
  const [selectedDay, setSelectedDay] = useState<string>('');
  const [showEventForm, setShowEventForm] = useState(false);

  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState('2026-12-12');
  const [evEndDate, setEvEndDate] = useState('');
  const [evTime, setEvTime] = useState('09:30 AM – 12:30 PM');
  const [evType, setEvType] = useState<SchoolEvent['type']>('celebration');
  const [evBatch, setEvBatch] = useState('All School');
  const [evVenue, setEvVenue] = useState('');
  const [evSubject, setEvSubject] = useState('');
  const [evSyllabus, setEvSyllabus] = useState('');
  const [evDesc, setEvDesc] = useState('');

  useEffect(() => {
    setEvDate(todayISO());
  }, []);

  const threadMessages = useMemo(() => {
    if (!activeChannel) return [];
    return messages.filter((m) => {
      if (activeChannel.type === 'class_broadcast') {
        return (
          m.channelType === 'class_broadcast' &&
          m.batchId === activeBatch?.id
        );
      }
      if (m.channelId) {
        return m.channelId === activeChannel.id;
      }
      // Backward compatibility: older messages without channelId appear in Class Teacher thread
      return (
        activeChannel.subject === 'Class Teacher' &&
        m.studentId === activeStudent?.id
      );
    });
  }, [messages, activeChannel, activeBatch?.id, activeStudent?.id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || !activeStudent || !activeChannel) return;
    await sendMessage({
      studentId: activeStudent.id,
      studentName: activeStudent.name,
      body: body.trim(),
      channelType: activeChannel.type,
      channelId: activeChannel.id,
      channelTitle: activeChannel.title,
      batchId: activeBatch?.id,
      subject: activeChannel.subject,
    });
    setBody('');
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    await addEvent({
      title: evTitle.trim(),
      date: evDate,
      endDate: evEndDate || undefined,
      time: evTime.trim() || undefined,
      type: evType,
      targetBatch: evBatch,
      venueOrDressCode: evVenue.trim() || undefined,
      subject: evType === 'exam' ? evSubject.trim() || undefined : undefined,
      syllabus: evType === 'exam' ? evSyllabus.trim() || undefined : undefined,
      description: evDesc.trim(),
    });
    await pushNotification({
      title: `Calendar Update: ${evTitle.trim()}`,
      body: `${EVENT_COLORS[evType].label} on ${evDate}${
        evEndDate ? ` to ${evEndDate}` : ''
      } (${evBatch}).`,
      category: 'calendar',
      targetRole: 'parent',
    });
    setEvTitle('');
    setEvEndDate('');
    setEvVenue('');
    setEvSubject('');
    setEvSyllabus('');
    setEvDesc('');
    setShowEventForm(false);
  };

  // Monthly grid builder
  const year = calViewDate.getFullYear();
  const month = calViewDate.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthHeading = calViewDate.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const filteredEvents = useMemo(
    () =>
      events
        .filter((ev) => calFilter === 'all' || ev.type === calFilter)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [events, calFilter]
  );

  const getEventsForIso = (iso: string) =>
    filteredEvents.filter((ev) => {
      const end = ev.endDate || ev.date;
      return iso >= ev.date && iso <= end;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Multi-Channel Chat &amp; Holiday / Exam Calendar
          </h2>
          <p className="text-xs text-slate-500">
            Class broadcast groups, subject teacher 1-on-1 chats, holidays, activities &amp; exam schedule.
          </p>
        </div>

        <div className="flex rounded-full border border-slate-200 bg-white p-1">
          <button
            onClick={() => setTab('chat')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
              tab === 'chat' ? 'bg-[#ff9b24] text-white' : 'text-slate-600'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Messages
          </button>
          <button
            onClick={() => setTab('calendar')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
              tab === 'calendar' ? 'bg-[#00bbae] text-white' : 'text-slate-600'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Holiday, Activity &amp; Exam Calendar ({events.length})
          </button>
        </div>
      </div>

      {tab === 'chat' && (
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Left: Student + Channel List */}
          <div className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                Student
              </label>
              <select
                value={activeStudent?.id || ''}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800"
              >
                {visibleStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {studentLabel(s, batches)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase text-slate-400">
                Channels &amp; Teachers
              </div>
              {channels.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => setSelectedChannelId(ch.id)}
                  className={`w-full text-left rounded-2xl border p-3 transition ${
                    activeChannel?.id === ch.id
                      ? 'border-[#ff9b24] bg-[#fff3dc]'
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {ch.type === 'class_broadcast' ? (
                      <Users className="h-3.5 w-3.5 text-[#00bbae] shrink-0" />
                    ) : ch.type === 'subject_teacher' ? (
                      <BookOpen className="h-3.5 w-3.5 text-[#ff9b24] shrink-0" />
                    ) : (
                      <MessageSquare className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                    )}
                    <span className="text-xs font-extrabold text-slate-900">
                      {ch.title}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 pl-5">
                    {ch.subtitle}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Active Conversation */}
          <div className="lg:col-span-2 rounded-3xl bg-white border border-slate-200 p-5 flex flex-col justify-between min-h-[420px] shadow-sm">
            <div>
              <div className="border-b border-slate-100 pb-3 mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {activeChannel?.title || 'Messages'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {activeChannel?.subtitle}
                  </p>
                </div>
                {activeChannel?.type === 'class_broadcast' && (
                  <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-[#008f84]">
                    CLASS GROUP
                  </span>
                )}
              </div>

              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {threadMessages.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-12">
                    No messages yet in this channel. Start the conversation below!
                  </p>
                ) : (
                  threadMessages.map((m) => {
                    const isMe = m.senderUid === currentUser.uid;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
                          isMe ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs ${
                            isMe
                              ? 'bg-[#ff9b24] text-white'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          <p className="font-bold text-[10px] opacity-85 mb-0.5">
                            {m.senderName} ({m.senderRole})
                          </p>
                          <p>{m.body}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-0.5">
                          {new Date(m.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {activeChannel?.type === 'class_broadcast' && isParent ? (
              <div className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-center text-[11px] text-slate-500">
                Class Group is for teacher announcements. Use 1-on-1 Teacher Chat to reply privately.
              </div>
            ) : (
              <form onSubmit={handleSend} className="mt-4 flex gap-2">
                <input
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={`Message ${activeChannel?.title || ''}...`}
                  className="flex-1 rounded-2xl border border-slate-200 px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-bold text-white hover:bg-[#ea8814]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {tab === 'calendar' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { k: 'all', l: 'All' },
                  { k: 'holiday', l: 'Holidays' },
                  { k: 'activity', l: 'Activities' },
                  { k: 'celebration', l: 'Celebrations' },
                  { k: 'exam', l: 'Exams' },
                  { k: 'ptm', l: 'PTM' },
                ] as const
              ).map((f) => (
                <button
                  key={f.k}
                  onClick={() => setCalFilter(f.k)}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    calFilter === f.k
                      ? 'bg-[#00bbae] text-white'
                      : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  {f.l}
                </button>
              ))}
            </div>

            {!isParent && (
              <button
                onClick={() => setShowEventForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" />
                Add Holiday / Activity / Exam
              </button>
            )}
          </div>

          {showEventForm && !isParent && (
            <form
              onSubmit={handleAddEvent}
              className="rounded-3xl bg-white border border-amber-200 p-5 space-y-3 shadow-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="Title (e.g. Winter Break / Unit Test - English)"
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <select
                  value={evType}
                  onChange={(e) => setEvType(e.target.value as SchoolEvent['type'])}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                >
                  <option value="holiday">Holiday</option>
                  <option value="activity">Activity / Field Trip</option>
                  <option value="celebration">Celebration</option>
                  <option value="exam">Exam / Assessment</option>
                  <option value="ptm">PTM</option>
                </select>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-0.5">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={evDate}
                    onChange={(e) => setEvDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-0.5">
                    End Date (for multi-day holidays)
                  </label>
                  <input
                    type="date"
                    value={evEndDate}
                    onChange={(e) => setEvEndDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-0.5">
                    Target Class
                  </label>
                  <select
                    value={evBatch}
                    onChange={(e) => setEvBatch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="All School">All School</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={evTime}
                  onChange={(e) => setEvTime(e.target.value)}
                  placeholder="Time (e.g. 09:30 AM – 12:30 PM)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  value={evVenue}
                  onChange={(e) => setEvVenue(e.target.value)}
                  placeholder="Venue or Dress Code (e.g. Wear Yellow Outfit)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              {evType === 'exam' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-blue-50/50 p-3 rounded-2xl">
                  <input
                    value={evSubject}
                    onChange={(e) => setEvSubject(e.target.value)}
                    placeholder="Subject / Skill (e.g. Phonics & Rhymes)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    value={evSyllabus}
                    onChange={(e) => setEvSyllabus(e.target.value)}
                    placeholder="Syllabus / Portion (e.g. Letters A–M, Numbers 1–20)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
              )}

              <textarea
                rows={2}
                placeholder="Instructions or notes for parents..."
                value={evDesc}
                onChange={(e) => setEvDesc(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-full bg-[#00bbae] px-5 py-2 text-xs font-bold text-white"
              >
                Publish to Calendar &amp; Notify Parents
              </button>
            </form>
          )}

          {/* Monthly Calendar Grid + Selected Day Details */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold text-slate-900">
                  {monthHeading}
                </h3>
                <div className="flex gap-1.5">
                  <button
                    onClick={() =>
                      setCalViewDate(new Date(year, month - 1, 1))
                    }
                    className="rounded-xl border border-slate-200 p-1.5 hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() =>
                      setCalViewDate(new Date(year, month + 1, 1))
                    }
                    className="rounded-xl border border-slate-200 p-1.5 hover:bg-slate-50"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-extrabold uppercase text-slate-400 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                  <div key={`empty_${i}`} className="h-20 rounded-xl bg-slate-50/40" />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const dayNum = i + 1;
                  const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(
                    dayNum
                  ).padStart(2, '0')}`;
                  const dayEvents = getEventsForIso(iso);
                  const isSelected = selectedDay === iso;
                  return (
                    <button
                      key={iso}
                      onClick={() => setSelectedDay(iso)}
                      className={`h-20 rounded-xl border p-1.5 text-left flex flex-col justify-between transition ${
                        isSelected
                          ? 'border-[#ff9b24] bg-[#fff3dc]'
                          : 'border-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-700">
                        {dayNum}
                      </span>
                      <div className="space-y-0.5 overflow-hidden">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <div
                            key={ev.id}
                            className={`truncate rounded px-1 py-0.5 text-[9px] font-bold ${
                              EVENT_COLORS[ev.type].bg
                            } ${EVENT_COLORS[ev.type].text}`}
                          >
                            {ev.title}
                          </div>
                        ))}
                        {dayEvents.length > 2 && (
                          <div className="text-[9px] font-bold text-slate-400">
                            +{dayEvents.length - 2} more
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Event Details List */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                {selectedDay
                  ? `Schedule for ${formatDate(selectedDay)}`
                  : 'All Upcoming Schedule'}
              </h3>
              {selectedDay && (
                <button
                  onClick={() => setSelectedDay('')}
                  className="text-[11px] font-bold text-[#00bbae] underline"
                >
                  Show All Dates
                </button>
              )}

              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {(selectedDay ? getEventsForIso(selectedDay) : filteredEvents)
                  .length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No holidays, activities, or exams found.
                  </p>
                ) : (
                  (selectedDay ? getEventsForIso(selectedDay) : filteredEvents).map(
                    (ev) => (
                      <div
                        key={ev.id}
                        className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              EVENT_COLORS[ev.type].bg
                            } ${EVENT_COLORS[ev.type].text}`}
                          >
                            {EVENT_COLORS[ev.type].label}
                          </span>
                          {!isParent && (
                            <button
                              onClick={() => deleteEvent(ev.id)}
                              className="text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <h4 className="text-sm font-extrabold text-slate-900">
                          {ev.title}
                        </h4>
                        <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                          <span>
                            {formatDate(ev.date)}
                            {ev.endDate ? ` → ${formatDate(ev.endDate)}` : ''}
                          </span>
                          {ev.time && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {ev.time}
                            </span>
                          )}
                          {ev.targetBatch && <span>• {ev.targetBatch}</span>}
                        </div>
                        {ev.venueOrDressCode && (
                          <div className="text-[11px] font-semibold text-amber-700 flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {ev.venueOrDressCode}
                          </div>
                        )}
                        {ev.subject && (
                          <div className="text-[11px] font-bold text-blue-700">
                            Subject: {ev.subject}
                            {ev.syllabus ? ` • Syllabus: ${ev.syllabus}` : ''}
                          </div>
                        )}
                        {ev.description && (
                          <p className="text-xs text-slate-600">{ev.description}</p>
                        )}
                      </div>
                    )
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
