'use client';

import { useEffect, useState } from 'react';
import { AuditLog, Doctor, PublicStaffUser, StaffRole } from '@/lib/types';
import { adminFetch, formatISTTime } from '@/lib/admin-client';
import { UserPlus, KeyRound, ShieldCheck, History, CheckCircle2 } from 'lucide-react';

export default function StaffAndAuditPage() {
  const [staff, setStaff] = useState<PublicStaffUser[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // New staff form
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<StaffRole>('receptionist');
  const [doctorId, setDoctorId] = useState('dr-vivek');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');

  // Reset password inline state
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');

  const loadData = async () => {
    try {
      const res = await adminFetch('/api/admin/staff');
      if (res.ok) {
        const data = await res.json();
        setStaff(data.staff || []);
        setDoctors(data.doctors || []);
        setAuditLogs(data.auditLogs || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = await adminFetch('/api/admin/staff', {
      method: 'POST',
      body: JSON.stringify({
        action: 'create_staff',
        email,
        name,
        role,
        doctorId: role === 'doctor' ? doctorId : undefined,
        password,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setEmail('');
      setName('');
      setPassword('');
      showToast('Staff account created.');
      loadData();
    } else {
      setFormError(d.error || 'Could not create staff account.');
    }
  };

  const toggleActive = async (u: PublicStaffUser) => {
    const res = await adminFetch('/api/admin/staff', {
      method: 'POST',
      body: JSON.stringify({ action: 'update_staff', staffId: u.id, active: !u.active }),
    });
    const d = await res.json();
    if (res.ok) {
      showToast(`${u.name} ${!u.active ? 'enabled' : 'disabled'}.`);
      loadData();
    } else {
      alert(d.error || 'Failed to update status.');
    }
  };

  const changeRole = async (u: PublicStaffUser, newRole: StaffRole) => {
    const res = await adminFetch('/api/admin/staff', {
      method: 'POST',
      body: JSON.stringify({
        action: 'update_staff',
        staffId: u.id,
        role: newRole,
        doctorId: newRole === 'doctor' ? u.doctor_id || 'dr-vivek' : undefined,
      }),
    });
    if (res.ok) {
      showToast(`Updated role for ${u.name}.`);
      loadData();
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTargetId || !resetPasswordVal) return;
    const res = await adminFetch('/api/admin/staff', {
      method: 'POST',
      body: JSON.stringify({
        action: 'update_staff',
        staffId: resetTargetId,
        newPassword: resetPasswordVal,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setResetTargetId(null);
      setResetPasswordVal('');
      showToast('Staff password updated.');
      loadData();
    } else {
      alert(d.error || 'Password reset failed.');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold">Staff Accounts & Activity Log</h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Provision staff accounts, assign clinic roles, reset passwords, and inspect the audit trail
          </p>
        </div>
        {toast && (
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
            <CheckCircle2 size={15} /> {toast}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Staff Form */}
        <form
          onSubmit={handleCreateStaff}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-5 space-y-3.5 shadow-2xs"
        >
          <h2 className="font-heading font-bold text-lg flex items-center gap-2">
            <UserPlus size={18} className="text-primary" /> Create Staff Account
          </h2>

          <div>
            <label className="block text-xs font-semibold mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Anjali (Reception)"
              className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="reception@kpsclinic.com"
              className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Role *</label>
            <select
              value={role}
              onChange={e => setRole(e.target.value as StaffRole)}
              className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
            >
              <option value="receptionist">Receptionist (Tokens, Symptoms, Chat)</option>
              <option value="doctor">Doctor (Own Queue, Notes, Chat)</option>
              <option value="owner">Owner / Admin (Full Access)</option>
            </select>
          </div>

          {role === 'doctor' && (
            <div>
              <label className="block text-xs font-semibold mb-1">Linked Doctor Profile *</label>
              <select
                value={doctorId}
                onChange={e => setDoctorId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                {doctors.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">Initial Password (min 8 chars) *</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Set strong password"
              className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          {formError && (
            <p className="text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">{formError}</p>
          )}

          <button
            type="submit"
            className="w-full py-2.5 bg-primary hover:bg-primary-dark text-white text-sm font-bold rounded-xl cursor-pointer"
          >
            Create Staff User
          </button>
        </form>

        {/* Staff List */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-5 space-y-4 shadow-2xs">
          <h2 className="font-heading font-bold text-lg flex items-center gap-2">
            <ShieldCheck size={18} className="text-primary" /> Active & Disabled Staff ({staff.length})
          </h2>

          <div className="space-y-3">
            {staff.map(u => (
              <div
                key={u.id}
                className="p-4 rounded-xl border border-subtle dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">{u.name}</span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full ${
                        u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {u.active ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-muted">{u.email}</p>
                  {u.last_login_at && (
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Last sign-in: {formatISTTime(u.last_login_at)}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={u.role}
                    onChange={e => changeRole(u, e.target.value as StaffRole)}
                    aria-label={`Change role for ${u.name}`}
                    className="px-2.5 py-1.5 rounded-lg border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                  >
                    <option value="owner">Owner</option>
                    <option value="receptionist">Receptionist</option>
                    <option value="doctor">Doctor</option>
                  </select>

                  <button
                    onClick={() => {
                      setResetTargetId(resetTargetId === u.id ? null : u.id);
                      setResetPasswordVal('');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-subtle dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                  >
                    <KeyRound size={13} /> Reset PW
                  </button>

                  <button
                    onClick={() => toggleActive(u)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      u.active
                        ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {u.active ? 'Disable' : 'Enable'}
                  </button>
                </div>

                {resetTargetId === u.id && (
                  <form onSubmit={handleResetPassword} className="w-full flex gap-2 pt-2 border-t border-subtle dark:border-slate-800">
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={resetPasswordVal}
                      onChange={e => setResetPasswordVal(e.target.value)}
                      placeholder="New password (min 8 chars)"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-subtle dark:border-slate-700 text-xs"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-primary text-white text-xs font-bold rounded-lg cursor-pointer"
                    >
                      Save Password
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Log */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 border-b border-subtle dark:border-slate-800 flex items-center gap-2">
          <History size={18} className="text-primary" />
          <h2 className="font-heading font-bold text-base">
            Activity & Privacy Audit Log ({auditLogs.length})
          </h2>
        </div>

        {auditLogs.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-muted">No activity logged yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 uppercase text-slate-muted">
                <tr>
                  <th className="px-4 py-3">Time (IST)</th>
                  <th className="px-4 py-3">Staff Member</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle dark:divide-slate-800">
                {auditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-muted">
                      {formatISTTime(log.created_at)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="font-semibold">{log.actor_name}</span>{' '}
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-muted">
                        {log.actor_role}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-primary whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="px-4 py-2.5">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
