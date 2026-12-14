'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { doc, setDoc } from 'firebase/firestore';
import {
  Award,
  Baby,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Users,
  Utensils,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '@/lib/firebase/config';
import { generateId } from '@/lib/format';
import { School } from '@/types/saas';

const ACCENT_CLASSES = {
  amber: {
    pill: 'bg-amber-100 text-amber-800 border-amber-200',
    btn: 'bg-[#ff9b24] hover:bg-[#ea8814] text-white',
    heroBg: 'from-[#fff7e6] via-[#fffdf7] to-[#eef7ff]',
    topBar: 'bg-[#00bbae]',
    iconBg: 'bg-[#ff9b24] text-white',
  },
  emerald: {
    pill: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    btn: 'bg-[#00bbae] hover:bg-[#009f94] text-white',
    heroBg: 'from-[#ecfdf5] via-[#fffdf7] to-[#fff7e6]',
    topBar: 'bg-[#ff9b24]',
    iconBg: 'bg-[#00bbae] text-white',
  },
  indigo: {
    pill: 'bg-sky-100 text-sky-800 border-sky-200',
    btn: 'bg-sky-600 hover:bg-sky-700 text-white',
    heroBg: 'from-[#eef6ff] via-[#fffdf7] to-[#fff5f7]',
    topBar: 'bg-[#ff9b24]',
    iconBg: 'bg-sky-600 text-white',
  },
  rose: {
    pill: 'bg-rose-100 text-rose-800 border-rose-200',
    btn: 'bg-rose-500 hover:bg-rose-600 text-white',
    heroBg: 'from-[#fff0f3] via-[#fffdf7] to-[#fff7e6]',
    topBar: 'bg-[#00bbae]',
    iconBg: 'bg-rose-500 text-white',
  },
};

const PILLARS = [
  {
    title: 'Safe & CCTV Campus',
    desc: 'Child-proof classrooms, verified pickup PINs, and caring supervision all day.',
    icon: ShieldCheck,
    card: 'bg-[#e6f9f6] border-[#bceee6]',
    iconCls: 'bg-[#00bbae] text-white',
  },
  {
    title: 'Activity-Based Learning',
    desc: 'Play, phonics, sensory art, music, and storytelling tailored to each age.',
    icon: Palette,
    card: 'bg-[#fff6e5] border-[#fde2b4]',
    iconCls: 'bg-[#ff9b24] text-white',
  },
  {
    title: 'Caring Educators',
    desc: 'Trained early-childhood teachers maintaining a warm 1:8 child ratio.',
    icon: Heart,
    card: 'bg-[#fff0f3] border-[#ffd0da]',
    iconCls: 'bg-rose-500 text-white',
  },
  {
    title: 'Healthy Meals & Care',
    desc: 'Hygienic snack & lunch routines with daily parent diary updates.',
    icon: Utensils,
    card: 'bg-[#eef6ff] border-[#cce2fd]',
    iconCls: 'bg-sky-500 text-white',
  },
];

const PROGRAM_STYLES = [
  { bg: 'bg-[#fff6e5] border-[#fde2b4]', badge: 'bg-[#ff9b24] text-white', age: '1.8 – 2.5 yrs' },
  { bg: 'bg-[#e6f9f6] border-[#bceee6]', badge: 'bg-[#00bbae] text-white', age: '2.5 – 3.5 yrs' },
  { bg: 'bg-[#eef6ff] border-[#cce2fd]', badge: 'bg-sky-500 text-white', age: '3.5 – 4.5 yrs' },
  { bg: 'bg-[#fff0f3] border-[#ffd0da]', badge: 'bg-rose-500 text-white', age: '4.5 – 5.5 yrs' },
  { bg: 'bg-[#f4f0ff] border-[#ddd2fc]', badge: 'bg-violet-500 text-white', age: '5.5 – 6.5 yrs' },
  { bg: 'bg-[#eefaf2] border-[#c8ebd4]', badge: 'bg-emerald-500 text-white', age: '1.5 – 6 yrs' },
];

const DAILY_ROUTINE = [
  { time: '09:00 AM', title: 'Warm Welcome & Circle Time', desc: 'Morning rhymes, greetings & mood check-in' },
  { time: '10:00 AM', title: 'Phonics, Numbers & Art', desc: 'Hands-on Montessori & sensory learning' },
  { time: '11:15 AM', title: 'Fruit Break & Outdoor Play', desc: 'Sand pit, swings & group games' },
  { time: '12:30 PM', title: 'Lunch & Cozy Nap (Daycare)', desc: 'Healthy meal & supervised rest time' },
];

export function SchoolMiniSite({ school }: { school: School }) {
  const cfg = school.websiteConfig || {
    heroTitle: `Best Learning & Fun at ${school.name}`,
    heroSubtitle:
      school.tagline ||
      'A joyful, safe play school & daycare nurturing curious young minds.',
    aboutText:
      'We provide a warm, safe, activity-based early learning environment where every child thrives.',
    timings: 'Mon – Fri • 8:30 AM – 6:30 PM',
    programs: ['Prep', 'Nursery', 'LKG', 'UKG', 'Class 1', 'Daycare'],
    accentColor: 'amber' as const,
    published: true,
  };

  const accent = ACCENT_CLASSES[cfg.accentColor || 'amber'];
  const highlights = cfg.highlights?.length
    ? cfg.highlights
    : [
        'CCTV Monitored Campus',
        '1:8 Teacher-Child Ratio',
        'Hygienic Fresh Meals',
        'Daily Photo Diary',
      ];
  const testimonials = cfg.testimonials?.length
    ? cfg.testimonials
    : [
        {
          parent: 'Neha Sharma (Mom of Aarav)',
          quote:
            'My child loves going to school every morning! The teachers are so warm and the daily updates are wonderful.',
        },
        {
          parent: 'Amit Verma (Dad of Ananya)',
          quote:
            'Safe campus, joyful classrooms, and a wonderful foundation for Nursery & LKG.',
        },
      ];

  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState('');
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredBatch, setPreferredBatch] = useState(
    cfg.programs[0] || 'Prep'
  );
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const id = generateId('enq_web');
      const payload = {
        id,
        schoolId: school.id,
        childName: childName.trim(),
        childAge: childAge.trim() || '2.5 yrs',
        parentName: parentName.trim(),
        phone: phone.trim(),
        preferredBatch,
        source: 'School Website',
        stage: 'new',
        followUpDate: today,
        notes: notes.trim(),
        createdAt: today,
      };
      if (isFirebaseConfigured && db) {
        await setDoc(doc(db, `schools/${school.id}/enquiries`, id), payload);
      }
      setSubmitted(true);
      setChildName('');
      setChildAge('');
      setParentName('');
      setPhone('');
      setNotes('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not submit enquiry. Please call the school directly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDigits = (cfg.whatsapp || school.phone || '')
    .split(',')[0]
    .replace(/[^\d]/g, '');

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Kindedo-Style Top Info Bar */}
      <div className={`${accent.topBar} text-white text-xs py-2 px-4`}>
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Phone className="h-3.5 w-3.5" />
              {school.phone}
            </span>
            {cfg.contactEmail && (
              <span className="hidden sm:inline-flex items-center gap-1.5 font-medium">
                <Mail className="h-3.5 w-3.5" />
                {cfg.contactEmail}
              </span>
            )}
            <span className="hidden md:inline-flex items-center gap-1.5 font-medium">
              <Clock className="h-3.5 w-3.5" />
              {cfg.timings}
            </span>
          </div>
          <span className="font-semibold flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            Admissions Open {cfg.programs.slice(0, 3).join(' • ')}
          </span>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-100 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${accent.iconBg}`}
            >
              <Baby className="h-6 w-6" />
            </div>
            <div>
              <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
                {school.name}
              </p>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                {school.tagline}
              </p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#about" className="hover:text-[#ff9b24] transition-colors">
              About Us
            </a>
            <a href="#programs" className="hover:text-[#ff9b24] transition-colors">
              Classes
            </a>
            <a href="#routine" className="hover:text-[#ff9b24] transition-colors">
              Daily Routine
            </a>
            <a href="#reviews" className="hover:text-[#ff9b24] transition-colors">
              Reviews
            </a>
            <a href="#admission-enquiry" className="hover:text-[#ff9b24] transition-colors">
              Admissions
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {whatsappDigits && (
              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#00bbae] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            )}
            <a
              href="/app"
              className={`rounded-full px-5 py-2.5 text-xs font-bold shadow-xs ${accent.btn}`}
            >
              Parent & Staff Login
            </a>
          </div>
        </div>
      </header>

      {/* Kindedo-Style Hero Section */}
      <section
        className={`relative overflow-hidden bg-gradient-to-br ${accent.heroBg} py-14 sm:py-20`}
      >
        {/* Decorative floating shapes */}
        <div className="pointer-events-none absolute -top-12 -left-12 h-48 w-48 rounded-full bg-amber-200/30 blur-2xl" />
        <div className="pointer-events-none absolute bottom-0 right-10 h-56 w-56 rounded-full bg-teal-200/30 blur-2xl" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold ${accent.pill}`}
            >
              <Sun className="h-4 w-4" />
              Kindergarten & Play School
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
              {cfg.heroTitle}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              {cfg.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#admission-enquiry"
                className={`rounded-full px-6 py-3.5 text-sm font-bold shadow-sm ${accent.btn}`}
              >
                Book a Campus Tour
              </a>
              <a
                href="#programs"
                className="rounded-full border-2 border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 hover:border-[#00bbae] hover:text-[#00bbae] transition-colors"
              >
                Explore Classes
              </a>
            </div>

            {/* Highlights Strip */}
            <div className="flex flex-wrap gap-2 pt-2">
              {highlights.map((h, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#00bbae]" />
                  {h}
                </span>
              ))}
            </div>
          </div>

          {/* Right Side: Admission Enquiry Form Card */}
          <div className="lg:col-span-5">
            <div
              id="admission-enquiry"
              className="rounded-3xl bg-white border-2 border-amber-200 p-6 sm:p-7 shadow-xl"
            >
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Admission Enquiry
                </h2>
                <span className="rounded-full bg-[#e6f9f6] px-2.5 py-0.5 text-[11px] font-bold text-[#008f85]">
                  2026–27
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Fill out this quick form and our counselor will call you back.
              </p>

              {submitted ? (
                <div className="mt-5 rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-2">
                  <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                  <p className="text-base font-bold text-emerald-900">
                    Enquiry Submitted!
                  </p>
                  <p className="text-xs text-emerald-700">
                    Thank you! {school.name} has received your request in our
                    admissions CRM.
                  </p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="mt-2 text-xs font-bold text-emerald-800 underline"
                  >
                    Submit another enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEnquiry} className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Child's Name *"
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      className="rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                    <input
                      placeholder="Child's Age (e.g. 2.5 yrs)"
                      value={childAge}
                      onChange={(e) => setChildAge(e.target.value)}
                      className="rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Parent Name *"
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      className="rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="Phone (+91) *"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <select
                    value={preferredBatch}
                    onChange={(e) => setPreferredBatch(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  >
                    {cfg.programs.map((prog) => (
                      <option key={prog} value={prog}>
                        Class: {prog}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    placeholder="Questions or preferred visit time (optional)"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                  {error && (
                    <p className="text-xs text-rose-600 bg-rose-50 rounded-xl p-2">
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold shadow-sm ${accent.btn} disabled:opacity-60`}
                  >
                    <Send className="h-4 w-4" />
                    {submitting ? 'Submitting...' : 'Apply / Request Callback'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Kindedo 4-Column Feature Pillars */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PILLARS.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.title}
                className={`rounded-3xl border p-6 space-y-3 ${p.card}`}
              >
                <div
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl shadow-xs ${p.iconCls}`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {p.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Split About + Principal's Desk + Stats */}
      <section id="about" className="py-16 bg-[#fffaf2] border-y border-amber-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#00bbae]">
              About Our School
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              A Happy Place Where Every Child Shines
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {cfg.aboutText}
            </p>
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="rounded-2xl bg-white border border-amber-100 p-3.5 text-center">
                <p className="text-xl font-extrabold text-[#ff9b24]">1:8</p>
                <p className="text-[11px] font-medium text-slate-500">
                  Teacher Ratio
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-teal-100 p-3.5 text-center">
                <p className="text-xl font-extrabold text-[#00bbae]">100%</p>
                <p className="text-[11px] font-medium text-slate-500">
                  CCTV Safe
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-rose-100 p-3.5 text-center">
                <p className="text-xl font-extrabold text-rose-500">Daily</p>
                <p className="text-[11px] font-medium text-slate-500">
                  Photo Diary
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white border-2 border-[#bceee6] p-7 space-y-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e6f9f6] text-[#00bbae]">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  From the Principal&apos;s Desk
                </h3>
                <p className="text-xs text-slate-500">
                  {cfg.principalName || 'School Principal'}
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 italic leading-relaxed">
              “
              {cfg.principalNote ||
                'Every child is unique and learns best when they feel loved, safe, and curious. Come visit our classrooms!'}
              ”
            </p>
            <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-rose-500 shrink-0" />
                {school.address}
                {cfg.mapsUrl && (
                  <a
                    href={cfg.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#00bbae] font-bold underline ml-1"
                  >
                    Open Map
                  </a>
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Kindedo Classes / Programs Grid */}
      <section id="programs" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#ff9b24]">
              Our Programs
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
              Classes Tailored for Every Age
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {cfg.programs.map((prog, idx) => {
              const st = PROGRAM_STYLES[idx % PROGRAM_STYLES.length];
              const lowerProg = prog.toLowerCase();
              const ageBadge = lowerProg.includes('day')
                ? '12m – 6 yrs'
                : lowerProg.includes('std') || lowerProg.includes('primary')
                ? '6 – 11 yrs'
                : lowerProg.includes('senior') || lowerProg.includes('ukg') || lowerProg.includes('kg-2')
                ? '5 – 6 yrs'
                : lowerProg.includes('junior') || lowerProg.includes('lkg') || lowerProg.includes('kg-1')
                ? '4 – 5 yrs'
                : lowerProg.includes('nursery')
                ? '3 – 4 yrs'
                : lowerProg.includes('play') || lowerProg.includes('prep')
                ? '2 – 3 yrs'
                : st.age;
              return (
                <div
                  key={prog}
                  className={`rounded-3xl border p-6 flex flex-col justify-between space-y-4 ${st.bg}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <GraduationCap className="h-6 w-6 text-slate-800" />
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {prog}
                      </h3>
                    </div>
                    <span
                      className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${st.badge}`}
                    >
                      {ageBadge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Structured play, social development, phonics, numeracy, and
                    creative expression with caring educators.
                  </p>
                  <a
                    href="#admission-enquiry"
                    onClick={() => setPreferredBatch(prog)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 hover:underline"
                  >
                    Enquire for {prog} →
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Daily Routine Timeline */}
      <section id="routine" className="py-16 bg-[#f3f9ff] border-y border-sky-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#00bbae]">
              A Day at School
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
              Our Joyful Daily Routine
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {DAILY_ROUTINE.map((slot) => (
              <div
                key={slot.time}
                className="rounded-3xl bg-white border border-sky-100 p-5 space-y-2 shadow-2xs"
              >
                <span className="inline-block rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                  {slot.time}
                </span>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {slot.title}
                </h3>
                <p className="text-xs text-slate-600">{slot.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Parent Testimonials */}
      <section id="reviews" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-500">
              Parent Love
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
              What Our Parents Say
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {testimonials.map((t, i) => (
              <div
                key={i}
                className="rounded-3xl bg-[#fffaf2] border border-amber-100 p-6 space-y-3"
              >
                <div className="flex gap-1 text-[#ff9b24]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="h-4 w-4 fill-[#ff9b24]" />
                  ))}
                </div>
                <p className="text-sm text-slate-700 italic leading-relaxed">
                  “{t.quote}”
                </p>
                <p className="text-xs font-extrabold text-slate-900">
                  {t.parent}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Multi-Column Kindedo Footer */}
      <footer className="mt-auto bg-slate-900 text-slate-300 pt-12 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-3 gap-8 pb-8 border-b border-slate-800">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-white">
              <Baby className="h-6 w-6 text-[#ff9b24]" />
              <span className="text-base font-extrabold">{school.name}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {school.tagline} • {school.address}
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-bold text-white uppercase tracking-wider">
              Quick Links
            </p>
            <div className="flex flex-col gap-1.5">
              <a href="#programs" className="hover:text-[#ff9b24]">
                Programs & Classes
              </a>
              <a href="#routine" className="hover:text-[#ff9b24]">
                Daily Routine
              </a>
              <a href="#admission-enquiry" className="hover:text-[#ff9b24]">
                Admission Enquiry
              </a>
              <a href="/app" className="hover:text-[#ff9b24]">
                Parent & Staff Portal
              </a>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-bold text-white uppercase tracking-wider">
              Contact & Timings
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[#00bbae]" />
              {school.phone}
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-[#ff9b24]" />
              {cfg.timings}
            </p>
            <p className="flex items-center gap-2">
              <BookOpen className="h-3.5 w-3.5 text-sky-400" />
              <Users className="h-3.5 w-3.5 text-rose-400" />
              {cfg.programs.join(', ')}
            </p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>© 2026 {school.name}. All rights reserved.</span>
          <span>
            Powered by{' '}
            <a href="/app" className="text-[#ff9b24] font-semibold hover:underline">
              S.R.C.P. School Portal
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}
