'use client';

import React, { useEffect, useState } from 'react';
import { ExternalLink, Globe, Save } from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { SchoolWebsiteConfig } from '@/types/saas';

const DEFAULT_CONFIG: SchoolWebsiteConfig = {
  heroTitle: 'Where Little Dreams Take Big Steps!',
  heroSubtitle:
    'A warm, joyful play school & daycare for Prep, Nursery, LKG, UKG & Class 1.',
  aboutText:
    'Our play school offers a safe, caring environment with activity-based learning, trained teachers, and daily parent updates.',
  timings: 'Mon – Fri • 8:30 AM – 6:30 PM',
  programs: ['Play Group', 'Nursery', 'Junior KG (KG-1)', 'Senior KG (KG-2)', 'Day Care', 'STD-1 to STD-5'],
  accentColor: 'emerald',
  published: true,
  principalName: 'Principal (S.R.C.P. School)',
  principalNote:
    'Every child has immense power within — an infinite potential. Come visit our classrooms in Patna!',
  highlights: [
    'Nordic Curriculum & Multi-Sensory Learning',
    '1:15 Child-to-Caregiver Ratio (2 Attendants)',
    'Sanitized Play Equipment & CCTV Campus',
    'Karate, Dance, Yoga & Zumba',
    'School Transport Available',
  ],
  whatsapp: '+91 9031006791',
  contactEmail: 'srcscentennial@gmail.com',
  mapsUrl: '',
  testimonials: [
    {
      parent: 'Neha Sharma (Mom of Aarav)',
      quote: 'Aarav runs happily into school every morning. The daily diary updates give us so much peace of mind!',
    },
    {
      parent: 'Amit Verma (Dad of Ananya)',
      quote: 'Very caring teachers, clean classrooms, and wonderful activity-based learning.',
    },
  ],
};

export function WebsiteView() {
  const { activeSchool, updateSchoolWebsite } = useSaaS();

  const [customDomain, setCustomDomain] = useState(
    activeSchool.customDomain || ''
  );
  const [config, setConfig] = useState<SchoolWebsiteConfig>(
    activeSchool.websiteConfig || DEFAULT_CONFIG
  );
  const [programsText, setProgramsText] = useState(
    (activeSchool.websiteConfig?.programs || DEFAULT_CONFIG.programs).join(', ')
  );
  const [highlightsText, setHighlightsText] = useState(
    (
      activeSchool.websiteConfig?.highlights ||
      DEFAULT_CONFIG.highlights ||
      []
    ).join(', ')
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setCustomDomain(activeSchool.customDomain || '');
    const cfg = { ...DEFAULT_CONFIG, ...(activeSchool.websiteConfig || {}) };
    setConfig(cfg);
    setProgramsText((cfg.programs || DEFAULT_CONFIG.programs).join(', '));
    setHighlightsText((cfg.highlights || DEFAULT_CONFIG.highlights || []).join(', '));
  }, [activeSchool]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const programs = programsText
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      const highlights = highlightsText
        .split(',')
        .map((h) => h.trim())
        .filter(Boolean);
      await updateSchoolWebsite(activeSchool.id, customDomain, {
        ...config,
        programs: programs.length ? programs : ['Prep', 'Nursery'],
        highlights,
      });
      setSavedMsg('Website settings saved!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            School Mini-Website & Custom Domain
          </h2>
          <p className="text-xs text-slate-500">
            Customize your cute public play school website and connect a custom
            domain. Enquiries submitted there go straight into your CRM.
          </p>
        </div>

        <a
          href={`/site/${activeSchool.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
        >
          <ExternalLink className="h-4 w-4" />
          Preview Cute Mini-Website
        </a>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Custom Domain
            </label>
            <div className="relative">
              <Globe className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                placeholder="e.g. srcpreschool.com"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                className="w-full rounded-2xl border border-slate-200/90 pl-9 pr-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Theme Accent Color
            </label>
            <select
              value={config.accentColor}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  accentColor: e.target.value as SchoolWebsiteConfig['accentColor'],
                }))
              }
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            >
              <option value="amber">Sunshine Amber</option>
              <option value="emerald">Mint Emerald</option>
              <option value="indigo">Sky Indigo</option>
              <option value="rose">Playful Coral Rose</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Hero Headline
            </label>
            <input
              required
              value={config.heroTitle}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, heroTitle: e.target.value }))
              }
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Hero Subtitle
            </label>
            <input
              required
              value={config.heroSubtitle}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, heroSubtitle: e.target.value }))
              }
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              About the School
            </label>
            <textarea
              rows={2}
              required
              value={config.aboutText}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, aboutText: e.target.value }))
              }
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Principal Name
            </label>
            <input
              value={config.principalName || ''}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, principalName: e.target.value }))
              }
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              WhatsApp Number (for Chat button)
            </label>
            <input
              placeholder="+91 98220 11223"
              value={config.whatsapp || ''}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, whatsapp: e.target.value }))
              }
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Principal&apos;s Welcome Note
            </label>
            <textarea
              rows={2}
              value={config.principalNote || ''}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, principalNote: e.target.value }))
              }
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Contact Email
            </label>
            <input
              type="email"
              value={config.contactEmail || ''}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, contactEmail: e.target.value }))
              }
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Google Maps Link (optional)
            </label>
            <input
              type="url"
              placeholder="https://maps.google.com/..."
              value={config.mapsUrl || ''}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, mapsUrl: e.target.value }))
              }
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              School & Daycare Timings
            </label>
            <input
              value={config.timings}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, timings: e.target.value }))
              }
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Programs Offered (comma-separated)
            </label>
            <input
              value={programsText}
              onChange={(e) => setProgramsText(e.target.value)}
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Campus Highlights / Safety Badges (comma-separated)
            </label>
            <input
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              className="w-full rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.published}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, published: e.target.checked }))
              }
              className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
            />
            Publish public mini-website
          </label>

          <div className="flex items-center gap-3">
            {savedMsg && (
              <span className="text-xs font-medium text-emerald-600">
                {savedMsg}
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Website Settings'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
