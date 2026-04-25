import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, Edit2, UserCheck, UserX, Mail } from 'lucide-react';
import { getProfiles, updateProfile } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import { Select } from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../contexts/AuthContext';
import { formatDate, cn } from '../../lib/utils';

const PERMISSIONS = [
  { key: 'products.write', label: 'Create/Edit Products' },
  { key: 'products.delete', label: 'Delete Products' },
  { key: 'suppliers.write', label: 'Create/Edit Suppliers' },
  { key: 'suppliers.delete', label: 'Delete Suppliers' },
  { key: 'competitors.write', label: 'Manage Competitors' },
  { key: 'reference.write', label: 'Manage Reference Data' },
];

export default function UsersPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { user: currentUser } = useAuth();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ full_name: '', role: 'manager', permissions: {} });
  const [inviteModal, setInviteModal] = useState(false);
  const [invite, setInvite] = useState({ email: '', password: '', full_name: '', role: 'manager', permissions: {} });
  const [inviteLoading, setInviteLoading] = useState(false);

  const { data = [], isLoading } = useQuery({ queryKey: ['profiles'], queryFn: getProfiles });

  const update = useMutation({
    mutationFn: ({ id, updates }) => updateProfile(id, updates),
    onSuccess: () => { qc.invalidateQueries(['profiles']); toast({ message: 'User updated', type: 'success' }); setModal(false); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const openEdit = (row) => {
    setEditing(row);
    setForm({ full_name: row.full_name || '', role: row.role || 'manager', permissions: row.permissions || {} });
    setModal(true);
  };

  const togglePermission = (key) => {
    setForm(f => ({ ...f, permissions: { ...f.permissions, [key]: !f.permissions[key] } }));
  };

  const handleUpdate = (e) => {
    e.preventDefault();
    update.mutate({ id: editing.id, updates: { full_name: form.full_name, role: form.role, permissions: form.role === 'admin' ? {} : form.permissions } });
  };

  const toggleInvitePermission = (key) => {
    setInvite(f => ({ ...f, permissions: { ...f.permissions, [key]: !f.permissions[key] } }));
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!invite.email || !invite.password) return;
    setInviteLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: invite.email,
        password: invite.password,
        options: { data: { full_name: invite.full_name } },
      });
      if (error) throw error;
      if (data.user?.id) {
        await updateProfile(data.user.id, {
          full_name: invite.full_name,
          role: invite.role,
          permissions: invite.role === 'admin' ? {} : invite.permissions,
          email: invite.email,
        });
      }
      qc.invalidateQueries(['profiles']);
      toast({ message: 'User created — they can now log in', type: 'success' });
      setInviteModal(false);
      setInvite({ email: '', password: '', full_name: '', role: 'manager', permissions: {} });
    } catch (err) {
      toast({ message: err.message || 'Failed to create user', type: 'error' });
    } finally {
      setInviteLoading(false);
    }
  };

  const cols = [
    {
      label: 'User', key: 'full_name', sortable: true, render: (v, r) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-sm flex-shrink-0">
            {(v || r.email || 'U')[0].toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-slate-800">{v || '(no name)'}</p>
            <p className="text-xs text-slate-400 flex items-center gap-1"><Mail size={10}/>{r.email || '—'}</p>
          </div>
        </div>
      ),
    },
    {
      label: 'Role', key: 'role', render: (v) => (
        <Badge variant={v === 'admin' ? 'primary' : 'default'} className="capitalize">
          {v === 'admin' ? '⚡ Admin' : '👤 Manager'}
        </Badge>
      ),
    },
    {
      label: 'Permissions', key: 'permissions', render: (v, r) => {
        if (r.role === 'admin') return <span className="text-xs text-slate-400 italic">All permissions</span>;
        const count = Object.values(v || {}).filter(Boolean).length;
        return <span className="text-xs text-slate-500">{count}/{PERMISSIONS.length} granted</span>;
      },
    },
    { label: 'Joined', key: 'created_at', sortable: true, render: v => formatDate(v) },
    {
      label: '', render: (_, r) => (
        <div className="flex items-center gap-1 justify-end">
          <button className="btn-ghost py-1 px-2" onClick={() => openEdit(r)} title="Edit permissions">
            <Edit2 size={13} />
          </button>
        </div>
      ), width: 60,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="text-sm text-slate-400 mt-0.5">Manage roles and permissions</p>
        </div>
        <button className="btn-primary" onClick={() => setInviteModal(true)}>
          <Shield size={14} /> Create User
        </button>
      </div>

      {/* Permission info card */}
      <div className="card p-4 bg-primary-50 border-primary-200">
        <div className="flex gap-3">
          <Shield size={16} className="text-primary-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-primary-700">
            <p className="font-semibold">Role-based access control</p>
            <p className="mt-0.5 text-primary-600">
              <b>Admin</b> — Full access to all features, user management, and system settings.<br />
              <b>Manager</b> — Configurable permissions. You can grant or restrict specific actions.
            </p>
          </div>
        </div>
      </div>

      <div className="card">
        <Table columns={cols} data={data} loading={isLoading} searchable searchPlaceholder="Search users..." emptyMessage="No users found" />
      </div>

      {/* Edit user modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={`Edit User: ${editing?.full_name || editing?.email}`}
        footer={<><button className="btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn-primary" onClick={handleUpdate} disabled={update.isPending}>{update.isPending ? 'Saving...' : 'Save Changes'}</button></>}>
        <form onSubmit={handleUpdate} className="space-y-4">
          <Input label="Full Name" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} placeholder="John Smith" />
          <div className="form-group">
            <label className="label">Role</label>
            <select className="input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {form.role === 'manager' && (
            <div className="form-group">
              <label className="label">Permissions</label>
              <div className="space-y-2 mt-1">
                {PERMISSIONS.map(p => (
                  <label key={p.key} className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                    <input
                      type="checkbox"
                      checked={!!form.permissions[p.key]}
                      onChange={() => togglePermission(p.key)}
                      className="w-4 h-4 accent-primary-600 rounded"
                    />
                    <span className="text-sm text-slate-700">{p.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* Create user modal */}
      <Modal open={inviteModal} onClose={() => setInviteModal(false)} title="Create New User"
        footer={<><button className="btn-secondary" onClick={() => setInviteModal(false)}>Cancel</button><button className="btn-primary" onClick={handleInvite} disabled={inviteLoading}>{inviteLoading ? 'Creating...' : 'Create User'}</button></>}>
        <div className="space-y-3">
          <Input label="Full Name" value={invite.full_name} onChange={e => setInvite(f => ({ ...f, full_name: e.target.value }))} placeholder="Jane Smith" />
          <Input label="Email" type="email" value={invite.email} onChange={e => setInvite(f => ({ ...f, email: e.target.value }))} required placeholder="jane@company.com" />
          <Input label="Password" type="password" value={invite.password} onChange={e => setInvite(f => ({ ...f, password: e.target.value }))} required placeholder="Min 8 characters" />
          <div className="form-group">
            <label className="label">Role</label>
            <select className="input" value={invite.role} onChange={e => setInvite(f => ({ ...f, role: e.target.value }))}>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {invite.role === 'manager' && (
            <div className="form-group">
              <label className="label">Permissions</label>
              <div className="space-y-2 mt-1">
                {PERMISSIONS.map(p => (
                  <label key={p.key} className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                    <input type="checkbox" checked={!!invite.permissions[p.key]} onChange={() => toggleInvitePermission(p.key)} className="w-4 h-4 accent-primary-600 rounded" />
                    <span className="text-sm text-slate-700">{p.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
