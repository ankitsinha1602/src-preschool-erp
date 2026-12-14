'use client';

import React, { useState } from 'react';
import { Building2, CheckCircle2, Plus } from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { SchoolPlan, SchoolStatus } from '@/types/saas';

export function SchoolsView() {
  const {
    schools,
    activeSchool,
    switchSchool,
    addSchool,
    updateSchoolPlanStatus,
  } = useSaaS();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [plan, setPlan] = useState<SchoolPlan>('starter');
  const [status, setStatus] = useState<SchoolStatus>('trial');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addSchool({
      name: name.trim(),
      tagline: tagline.trim() || 'Play, Learn & Grow',
      address: address.trim() || 'India',
      phone: phone.trim() || '+91 90000 00000',
      plan,
      status,
    });
    setName('');
    setTagline('');
    setAddress('');
    setPhone('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            SaaS Tenant Schools
          </h2>
          <p className="text-xs text-slate-500">
            Onboard play school branches and switch the active tenant workspace.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#ff9b24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ea8814]"
        >
          <Plus className="h-4 w-4" />
          Onboard School
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white/95 border border-amber-100/90 shadow-xs p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            New Play School Tenant
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="School Name (e.g. Happy Hearts Preschool)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
            <input
              placeholder="Tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
            <input
              placeholder="City / Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
            <input
              placeholder="Contact Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            />
            <select
              value={plan}
              onChange={(e) => setPlan(e.target.value as SchoolPlan)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            >
              <option value="starter">Starter Plan</option>
              <option value="growth">Growth Plan</option>
              <option value="enterprise">Enterprise Plan</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as SchoolStatus)}
              className="rounded-2xl border border-slate-200/90 px-3 py-2 text-sm"
            >
              <option value="trial">Trial</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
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
              Create Tenant
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {schools.map((school) => {
          const isActive = school.id === activeSchool.id;
          return (
            <div
              key={school.id}
              className={`rounded-2xl bg-white border p-5 transition-colors ${
                isActive ? 'border-amber-400 ring-1 ring-amber-200' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {school.name}
                    </h3>
                    <p className="text-xs text-slate-500">{school.address}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <select
                    value={school.plan}
                    onChange={(e) =>
                      updateSchoolPlanStatus(
                        school.id,
                        e.target.value as SchoolPlan,
                        school.status
                      )
                    }
                    className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold uppercase text-slate-700"
                  >
                    <option value="starter">Starter</option>
                    <option value="growth">Growth</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                  <select
                    value={school.status}
                    onChange={(e) =>
                      updateSchoolPlanStatus(
                        school.id,
                        school.plan,
                        e.target.value as SchoolStatus
                      )
                    }
                    className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold uppercase text-slate-700"
                  >
                    <option value="active">Active</option>
                    <option value="trial">Trial</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500">{school.phone}</span>
                {isActive ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" />
                    Active Workspace
                  </span>
                ) : (
                  <button
                    onClick={() => switchSchool(school.id)}
                    className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Switch Workspace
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
