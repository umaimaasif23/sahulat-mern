import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, PageHeader, PageLoader } from '../components/ui.jsx';
import { dateOnly, money } from '../utils/format.js';

export default function AdminUsers() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [users, setUsers] = useState(null);

  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      api.get('/admin/users', { params: { q: q || undefined, role: role || undefined } })
        .then((r) => live && setUsers(r.data.users)).catch((e) => { toast.error(errMsg(e)); if (live) setUsers([]); });
    }, 250);
    return () => { live = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, role]);

  const toggle = async (u) => {
    try {
      const res = await api.patch(`/admin/users/${u._id}/active`, { isActive: !u.isActive });
      setUsers((list) => list.map((x) => (x._id === u._id ? res.data.user : x)));
      toast.success(`${u.name} ${res.data.user.isActive ? 'activated' : 'deactivated'}`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="container-page py-8">
      <PageHeader title="Users" subtitle="Deactivated users can no longer log in." />
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_12rem] lg:max-w-2xl">
        <input aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" className="input" />
        <select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} className="input"><option value="">All roles</option><option value="customer">Customers</option><option value="provider">Providers</option><option value="admin">Admins</option></select>
      </div>
      {!users ? <PageLoader /> : users.length === 0 ? <EmptyState icon={Users} title="No users found" /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="border-b border-line bg-paper"><tr>{['Name', 'Email', 'Role', 'Wallet', 'Joined', 'Status', ''].map((h, i) => <th key={i} className="th">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-brand-50/40">
                    <td className="td font-semibold">{u.name}</td>
                    <td className="td text-ink/70">{u.email}</td>
                    <td className="td capitalize">{u.role}</td>
                    <td className="td">{u.role === 'customer' ? money(u.walletBalance) : '—'}</td>
                    <td className="td text-ink/70">{dateOnly(u.createdAt)}</td>
                    <td className="td"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.isActive ? 'bg-brand-50 text-brand-800' : 'bg-red-50 text-red-800'}`}>{u.isActive ? 'Active' : 'Deactivated'}</span></td>
                    <td className="td text-right">{u._id !== me._id && <button onClick={() => toggle(u)} className="btn-outline btn-sm">{u.isActive ? 'Deactivate' : 'Activate'}</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
