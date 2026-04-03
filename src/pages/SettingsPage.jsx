// src/pages/SettingsPage.jsx
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useCompanies } from '../hooks/useCompanies';
import { Settings, User, Shield, Info, CheckCircle, Building2, Plus, Trash2 } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function SettingsPage() {
    const { user, userRole } = useAuth();
    const { companies, addCompany, deleteCompany } = useCompanies();
    const [saved, setSaved] = useState(false);
    const [role, setRole] = useState(userRole || 'staff');
    const [saving, setSaving] = useState(false);
    const [newCompanyName, setNewCompanyName] = useState('');
    const [addingCompany, setAddingCompany] = useState(false);

    const handleAddCompany = async (e) => {
        e.preventDefault();
        if (!newCompanyName.trim()) return;
        setAddingCompany(true);
        try {
            await addCompany(newCompanyName);
            setNewCompanyName('');
        } catch (err) {
            alert('Failed to add company: ' + err.message);
        }
        setAddingCompany(false);
    };

    const handleSaveRole = async () => {
        if (!user) return;
        setSaving(true);
        try {
            const response = await fetch(`${API_URL}/users/${user.id}/role`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role }),
            });
            if (!response.ok) throw new Error('Failed to update role');
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } catch (e) {
            alert('Failed to update: ' + e.message);
        }
        setSaving(false);
    };

    return (
        <div className="p-6 md:p-8 space-y-6 fade-in max-w-2xl">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold font-heading text-slate-900">Settings</h1>
                <p className="text-slate-500 text-sm">Manage your account and application preferences</p>
            </div>

            {/* Account Info */}
            <div className="card p-6">
                <div className="flex items-center gap-2 mb-5">
                    <User className="w-5 h-5 text-teal-600" />
                    <h2 className="font-semibold font-heading text-slate-800">Account Information</h2>
                </div>
                <div className="space-y-3">
                    <div>
                        <p className="text-xs text-slate-400 mb-0.5">Email Address</p>
                        <p className="text-sm font-medium text-slate-800">{user?.email || '—'}</p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400 mb-0.5">User ID</p>
                        <p className="text-sm font-mono text-slate-500">{user?.uid || '—'}</p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400 mb-0.5">Current Role</p>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${userRole === 'admin' ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-600'
                            }`}>
                            <Shield className="w-3 h-3" />
                            {userRole?.charAt(0).toUpperCase() + userRole?.slice(1) || 'Staff'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Role Management (Admin only) */}
            {userRole === 'admin' && (
                <div className="card p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <Shield className="w-5 h-5 text-teal-600" />
                        <h2 className="font-semibold font-heading text-slate-800">Role Management</h2>
                    </div>
                    <div className="space-y-4">
                        <div>
                            <label className="label">Your Role</label>
                            <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field">
                                <option value="staff">Staff</option>
                                <option value="admin">Admin</option>
                            </select>
                            <p className="text-xs text-slate-400 mt-1">Admin can delete records; Staff can only create and edit.</p>
                        </div>
                        <button onClick={handleSaveRole} disabled={saving} className="btn-primary">
                            {saving ? 'Saving…' : 'Save Changes'}
                        </button>
                        {saved && (
                            <div className="flex items-center gap-2 text-green-600 text-sm">
                                <CheckCircle className="w-4 h-4" />
                                Role saved successfully!
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Company Management */}
            <div className="card p-6">
                <div className="flex items-center gap-2 mb-5">
                    <Building2 className="w-5 h-5 text-teal-600" />
                    <h2 className="font-semibold font-heading text-slate-800">Company Management</h2>
                </div>
                <div className="space-y-4">
                    <form onSubmit={handleAddCompany} className="flex gap-2">
                        <input
                            type="text"
                            value={newCompanyName}
                            onChange={(e) => setNewCompanyName(e.target.value)}
                            placeholder="Add new company name"
                            className="input-field flex-1"
                        />
                        <button type="submit" disabled={addingCompany || !newCompanyName.trim()} className="btn-primary whitespace-nowrap">
                            <Plus className="w-4 h-4" />
                            {addingCompany ? 'Adding…' : 'Add'}
                        </button>
                    </form>
                    
                    <div className="mt-4 max-h-48 overflow-y-auto space-y-2">
                        {companies.length === 0 ? (
                            <p className="text-sm text-slate-500 text-center py-4">No companies added yet.</p>
                        ) : (
                            companies.map(company => (
                                <div key={company.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                                    <span className="text-sm font-medium text-slate-700">{company.name}</span>
                                    <button
                                        onClick={async () => {
                                            if (window.confirm(`Delete company "${company.name}"?`)) {
                                                try {
                                                    await deleteCompany(company.id);
                                                } catch (err) {
                                                    alert('Failed to delete company: ' + err.message);
                                                }
                                            }
                                        }}
                                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                                        title="Delete company"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* About */}
            <div className="card p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Info className="w-5 h-5 text-teal-600" />
                    <h2 className="font-semibold font-heading text-slate-800">About</h2>
                </div>
                <div className="space-y-2 text-sm text-slate-600">
                    <p><span className="font-medium">Application:</span> Life Care Medical Center — Check-up Result System</p>
                    <p><span className="font-medium">Location:</span> Jeddah, Kingdom of Saudi Arabia</p>
                    <p><span className="font-medium">Managed by:</span> ENOQUE Al Arabia</p>
                    <p><span className="font-medium">Version:</span> 1.0.0</p>
                </div>
            </div>
        </div>
    );
}
