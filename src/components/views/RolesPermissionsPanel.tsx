'use client';

import React, { useState } from 'react';
import { Check, Plus, Shield, Trash2, UserCog } from 'lucide-react';
import { useSaaS } from '@/lib/store';
import { ALL_MODULES } from '@/lib/permissions';
import { AppModuleKey, ModulePermission, RoleDefinition, UserRole } from '@/types/saas';

export function RolesPermissionsPanel() {
  const {
    users,
    batches,
    roles,
    saveRole,
    deleteRole,
    updateUserRole,
    hasPermission,
  } = useSaaS();

  const canEdit = hasPermission('users', 'edit');
  const canDelete = hasPermission('users', 'delete');

  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    roles[1]?.id || roles[0]?.id || ''
  );
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [showNewRole, setShowNewRole] = useState(false);
  const [banner, setBanner] = useState('');

  const activeRole = roles.find((r) => r.id === selectedRoleId) || roles[0];
  const staffUsers = users.filter((u) => u.role !== 'parent');

  const handleTogglePerm = async (
    roleDef: RoleDefinition,
    modKey: AppModuleKey,
    action: keyof ModulePermission
  ) => {
    if (!canEdit) return;
    const currentMod = roleDef.permissions[modKey] || {
      view: false,
      add: false,
      edit: false,
      delete: false,
    };
    const nextMod: ModulePermission = {
      ...currentMod,
      [action]: !currentMod[action],
    };
    if (action !== 'view' && nextMod[action]) {
      nextMod.view = true;
    }
    if (action === 'view' && !nextMod.view) {
      nextMod.add = false;
      nextMod.edit = false;
      nextMod.delete = false;
    }
    await saveRole({
      id: roleDef.id,
      name: roleDef.name,
      description: roleDef.description,
      isSystem: roleDef.isSystem,
      permissions: {
        ...roleDef.permissions,
        [modKey]: nextMod,
      },
    });
    setBanner(`Updated ${roleDef.name} permissions.`);
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    const id = `role_custom_${Date.now().toString(36)}`;
    const basePerms = roles[1]?.permissions || roles[0].permissions;
    await saveRole({
      id,
      name: newRoleName.trim(),
      description: newRoleDesc.trim() || 'Custom staff role',
      isSystem: false,
      permissions: JSON.parse(JSON.stringify(basePerms)),
    });
    setSelectedRoleId(id);
    setNewRoleName('');
    setNewRoleDesc('');
    setShowNewRole(false);
    setBanner(`Created custom role "${newRoleName.trim()}".`);
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 flex justify-between">
          <span>{banner}</span>
          <button onClick={() => setBanner('')} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Roles Selector & Matrix */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#ff9b24]" /> Roles ({roles.length})
            </h3>
            {canEdit && (
              <button
                onClick={() => setShowNewRole((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#fff3dc] px-3 py-1.5 text-xs font-bold text-amber-800"
              >
                <Plus className="h-3.5 w-3.5" /> New Role
              </button>
            )}
          </div>

          {showNewRole && (
            <form
              onSubmit={handleCreateRole}
              className="rounded-2xl border border-amber-200 bg-amber-50/40 p-3 space-y-2"
            >
              <input
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                placeholder="Role Name (e.g. Store Manager)"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                required
              />
              <input
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
                placeholder="Short description"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#ff9b24] py-1.5 text-xs font-bold text-white"
              >
                Create Role
              </button>
            </form>
          )}

          <div className="space-y-1.5">
            {roles.map((r) => (
              <div
                key={r.id}
                onClick={() => setSelectedRoleId(r.id)}
                className={`cursor-pointer rounded-2xl border p-3 transition flex items-start justify-between ${
                  activeRole?.id === r.id
                    ? 'border-[#ff9b24] bg-[#fff3dc]/70'
                    : 'border-slate-100 hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="text-xs font-extrabold text-slate-900">{r.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {r.description || 'Custom role'}
                  </div>
                </div>
                {!r.isSystem && canDelete && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteRole(r.id);
                    }}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 4-Action Matrix (View / Add / Edit / Delete) */}
        <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
          <div className="mb-3">
            <h3 className="text-sm font-extrabold text-slate-900">
              Permissions Matrix — {activeRole?.name}
            </h3>
            <p className="text-xs text-slate-500">
              Toggle View, Add, Edit, and Delete access per module.
            </p>
          </div>
          {activeRole && (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Module</th>
                  <th className="py-2 px-3 text-center">View</th>
                  <th className="py-2 px-3 text-center">Add</th>
                  <th className="py-2 px-3 text-center">Edit</th>
                  <th className="py-2 px-3 text-center">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ALL_MODULES.map((m) => {
                  const p = activeRole.permissions[m.key] || {
                    view: false,
                    add: false,
                    edit: false,
                    delete: false,
                  };
                  return (
                    <tr key={m.key} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-4 font-bold text-slate-800">{m.label}</td>
                      {(['view', 'add', 'edit', 'delete'] as const).map((act) => (
                        <td key={act} className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => handleTogglePerm(activeRole, m.key, act)}
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-lg border transition ${
                              p[act]
                                ? 'border-[#00bbae] bg-[#00bbae] text-white'
                                : 'border-slate-200 bg-white text-transparent'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Staff Role Assignment */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
          <UserCog className="h-4 w-4 text-[#00bbae]" /> Change Staff Roles &amp; Subjects
        </h3>
        <div className="divide-y divide-slate-100">
          {staffUsers.map((u) => (
            <div
              key={u.uid}
              className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="font-extrabold text-slate-900 text-sm">{u.name}</div>
                <div className="text-slate-500">
                  {u.email}
                  {u.subject ? ` • Subject: ${u.subject}` : ''}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  disabled={!canEdit}
                  value={u.customRoleId || `role_${u.role}`}
                  onChange={async (e) => {
                    const val = e.target.value;
                    const baseRole = (
                      val.startsWith('role_custom_')
                        ? 'teacher'
                        : val.replace('role_', '')
                    ) as UserRole;
                    await updateUserRole({
                      uid: u.uid,
                      role: baseRole,
                      customRoleId: val,
                    });
                    setBanner(`Updated role for ${u.name}.`);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-800"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>

                <input
                  defaultValue={u.subject || ''}
                  onBlur={async (e) => {
                    if (e.target.value !== (u.subject || '')) {
                      await updateUserRole({
                        uid: u.uid,
                        role: u.role,
                        subject: e.target.value.trim(),
                      });
                    }
                  }}
                  placeholder="Subject (e.g. Phonics)"
                  className="w-36 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
                />

                {batches.length > 0 && (
                  <span className="text-[11px] text-slate-400">
                    {(u.assignedBatchIds || []).length} batch(es)
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
