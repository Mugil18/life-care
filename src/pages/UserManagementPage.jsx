import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';

export default function UserManagementPage() {
    const { user, userRole } = useAuth();
    const [users, setUsers] = useState([]);
    const [formData, setFormData] = useState({ email: '', password: '', display_name: '', role: 'user', module_access: [] });

    const handleModuleToggle = (moduleName) => {
        setFormData(prev => {
            const current = new Set(prev.module_access);
            if (current.has(moduleName)) {
                current.delete(moduleName);
            } else {
                current.add(moduleName);
            }
            return { ...prev, module_access: Array.from(current) };
        });
    };

    const toggleStatus = async (user) => {
        let apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        apiUrl = apiUrl.replace('/api', '');
        const res = await fetch(`${apiUrl}/api/users/${user.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: user.role, is_active: !user.is_active, module_access: user.module_access })
        });
        if (res.ok) fetchUsers();
    };

    const isMaster = userRole === 'master_admin' || userRole === 'admin' || user?.email === 'ask4coders@gmail.com';
    
    useEffect(() => {
        if (isMaster) {
            fetchUsers();
        }
    }, [userRole]);

    const fetchUsers = async () => {
        let apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        apiUrl = apiUrl.replace('/api', '');
        const res = await fetch(`${apiUrl}/api/users`);
        const data = await res.json();
        setUsers(data || []);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        let apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        apiUrl = apiUrl.replace('/api', '');
        const res = await fetch(`${apiUrl}/api/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        if (res.ok) {
            alert('User created successfully');
            setFormData({ email: '', password: '', display_name: '', role: 'user', module_access: [] });
            fetchUsers();
        } else {
            alert('Failed to create user');
        }
    };

    if (!isMaster) {
        return <div className="p-8"><h1 className="text-xl font-bold text-red-500">Access Denied</h1><p>You do not have permission to view this page.</p></div>;
    }

    return (
        <div className="p-8 fade-in">
            <h1 className="text-2xl font-bold mb-6 font-heading text-slate-900">User Management</h1>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-8 card">
                <h2 className="text-lg font-semibold mb-4 text-slate-800">Create New User</h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="label">Email Address</label>
                        <input className="input-field" placeholder="Email" type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
                    </div>
                    <div>
                        <label className="label">Password</label>
                        <input className="input-field" placeholder="Password" type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required />
                    </div>
                    <div>
                        <label className="label">Display Name</label>
                        <input className="input-field" placeholder="e.g. John Doe" value={formData.display_name} onChange={e => setFormData({...formData, display_name: e.target.value})} required />
                    </div>
                    <div>
                        <label className="label">Role</label>
                        <select className="input-field" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                            <option value="user">Module User</option>
                            <option value="master_admin">Master Admin</option>
                        </select>
                    </div>
                    {formData.role === 'user' && (
                        <div className="md:col-span-2">
                            <label className="label mb-2">Module Access</label>
                            <div className="flex gap-4">
                                {['company', 'school', 'college', 'travel'].map(mod => (
                                    <label key={mod} className="flex items-center gap-2 text-sm text-slate-700">
                                        <input type="checkbox" checked={formData.module_access.includes(mod)} onChange={() => handleModuleToggle(mod)} className="w-4 h-4 text-teal-600 rounded" />
                                        {mod.charAt(0).toUpperCase() + mod.slice(1)}
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}
                    <button type="submit" className="btn-primary md:col-span-2 mt-2">Create User</button>
                </form>
            </div>
            
            <h2 className="text-lg font-semibold mb-4 text-slate-800">Existing Users</h2>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden card">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th className="p-4 font-semibold text-slate-700">Email</th>
                            <th className="p-4 font-semibold text-slate-700">Display Name</th>
                            <th className="p-4 font-semibold text-slate-700">Role</th>
                            <th className="p-4 font-semibold text-slate-700">Modules</th>
                            <th className="p-4 font-semibold text-slate-700">Status</th>
                            <th className="p-4 font-semibold text-slate-700">Created At</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(u => {
                            let mo = [];
                            try { mo = typeof u.module_access === 'string' ? JSON.parse(u.module_access) : (u.module_access || []); } catch(e){}
                            return (
                                <tr key={u.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
                                    <td className="p-4 text-slate-700">{u.email}</td>
                                    <td className="p-4 text-slate-700">{u.display_name}</td>
                                    <td className="p-4"><span className="px-2.5 py-1 bg-teal-50 text-teal-700 text-xs font-bold uppercase rounded-full">{u.role}</span></td>
                                    <td className="p-4 text-slate-600 text-xs">{mo.join(', ') || '-'}</td>
                                    <td className="p-4">
                                        <button onClick={() => toggleStatus(u)} className={`px-2.5 py-1 text-xs font-bold uppercase rounded-full ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                            {u.is_active ? 'Active' : 'Disabled'}
                                        </button>
                                    </td>
                                    <td className="p-4 text-slate-500">{new Date(u.created_at).toLocaleDateString()}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
