// src/pages/DashboardPage.jsx
import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    FilePlus, Search, Eye, Pencil, FileDown, Trash2,
    Users, AlertTriangle, Calendar, TrendingUp, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { useRecords } from '../hooks/useRecords';
import { useAuth } from '../hooks/useAuth';
import { LAB_TESTS } from '../config/labTests';
import { getStatus } from '../utils/getStatus';
import StatusBadge from '../components/StatusBadge';
import { generatePDF } from '../components/PDFGenerator';

const PAGE_SIZE = 20;

function getAbnormalCount(record) {
    return LAB_TESTS.reduce((acc, test) => {
        const val = record?.results?.[test.id];
        return getStatus(test, val) === 'abnormal' ? acc + 1 : acc;
    }, 0);
}

function getOverallStatus(record) {
    const count = getAbnormalCount(record);
    if (count === 0) return 'normal';
    if (count <= 2) return 'pending';
    return 'abnormal';
}

function KpiCard({ label, value, icon: Icon, color }) {
    return (
        <div className="card p-5 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="w-5 h-5 text-white" />
            </div>
            <div>
                <p className="text-2xl font-bold font-heading text-slate-900">{value}</p>
                <p className="text-sm text-slate-500">{label}</p>
            </div>
        </div>
    );
}

export default function DashboardPage() {
    const { records, loading, error, deleteRecord } = useRecords();
    const { userRole } = useAuth();
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const [sortField, setSortField] = useState('createdAt');
    const [sortDir, setSortDir] = useState('desc');
    const [page, setPage] = useState(1);
    const [deletingId, setDeletingId] = useState(null);

    const today = new Date();
    const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const todayStr = today.toISOString().split('T')[0];

    const kpis = useMemo(() => {
        const total = records.length;
        const abnormal = records.filter((r) => getAbnormalCount(r) > 0).length;
        const monthly = records.filter((r) => r.date?.startsWith(thisMonth)).length;
        const todayCount = records.filter((r) => r.date === todayStr).length;
        return { total, abnormal, monthly, todayCount };
    }, [records, thisMonth, todayStr]);

    const filtered = useMemo(() => {
        const q = search.toLowerCase();
        return records.filter(
            (r) =>
                r.name?.toLowerCase().includes(q) ||
                r.badge?.toLowerCase().includes(q) ||
                r.jobDescription?.toLowerCase().includes(q) ||
                r.nationality?.toLowerCase().includes(q)
        );
    }, [records, search]);

    const sorted = useMemo(() => {
        return [...filtered].sort((a, b) => {
            let aVal = a[sortField] ?? '';
            let bVal = b[sortField] ?? '';
            if (sortField === 'createdAt') {
                aVal = a.createdAt?.seconds ?? 0;
                bVal = b.createdAt?.seconds ?? 0;
            }
            if (sortField === 'abnormal') {
                aVal = getAbnormalCount(a);
                bVal = getAbnormalCount(b);
            }
            if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
            return 0;
        });
    }, [filtered, sortField, sortDir]);

    const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
    const paginated = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const toggleSort = (field) => {
        if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        else { setSortField(field); setSortDir('asc'); }
        setPage(1);
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Delete record for ${name}? This cannot be undone.`)) return;
        setDeletingId(id);
        try {
            await deleteRecord(id);
        } catch (e) {
            alert('Failed to delete record: ' + e.message);
        }
        setDeletingId(null);
    };

    const SortIcon = ({ field }) => {
        if (sortField !== field) return <span className="text-slate-300 ml-1">↕</span>;
        return <span className="text-teal-600 ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>;
    };

    if (error) {
        return (
            <div className="p-8 text-center">
                <p className="text-red-500">Error loading records: {error}</p>
            </div>
        );
    }

    return (
        <div className="p-6 md:p-8 space-y-6 fade-in">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold font-heading text-slate-900">Dashboard</h1>
                    <p className="text-slate-500 text-sm mt-0.5">Medical check-up records overview</p>
                </div>
                <button
                    onClick={() => navigate('/records/new')}
                    className="btn-primary"
                >
                    <FilePlus className="w-4 h-4" />
                    New Entry
                </button>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard label="Total Records" value={kpis.total} icon={Users} color="bg-teal-600" />
                <KpiCard label="Abnormal Flags" value={kpis.abnormal} icon={AlertTriangle} color="bg-red-500" />
                <KpiCard label="This Month" value={kpis.monthly} icon={Calendar} color="bg-blue-500" />
                <KpiCard label="Today's Entries" value={kpis.todayCount} icon={TrendingUp} color="bg-purple-500" />
            </div>

            {/* Records Table */}
            <div className="card overflow-hidden">
                {/* Table Header */}
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                    <h2 className="font-semibold text-slate-800 font-heading">Employee Records</h2>
                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search name, badge, job…"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                            className="input-field pl-9"
                        />
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="table-header border-b border-slate-100">
                                <th className="px-4 py-3 text-left cursor-pointer" onClick={() => toggleSort('name')}>
                                    Employee Name <SortIcon field="name" />
                                </th>
                                <th className="px-4 py-3 text-left cursor-pointer" onClick={() => toggleSort('badge')}>
                                    Badge <SortIcon field="badge" />
                                </th>
                                <th className="px-4 py-3 text-left cursor-pointer" onClick={() => toggleSort('age')}>
                                    Age <SortIcon field="age" />
                                </th>
                                <th className="px-4 py-3 text-left cursor-pointer" onClick={() => toggleSort('date')}>
                                    Date <SortIcon field="date" />
                                </th>
                                <th className="px-4 py-3 text-left cursor-pointer" onClick={() => toggleSort('abnormal')}>
                                    Abnormal <SortIcon field="abnormal" />
                                </th>
                                <th className="px-4 py-3 text-left">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-12 text-center">
                                        <div className="flex flex-col items-center gap-2">
                                            <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full spinner" />
                                            <p className="text-slate-400 text-sm">Loading records…</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : paginated.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                                        {search ? 'No records match your search.' : 'No records yet. Add your first entry!'}
                                    </td>
                                </tr>
                            ) : (
                                paginated.map((record) => {
                                    const abnCount = getAbnormalCount(record);
                                    const status = getOverallStatus(record);
                                    return (
                                        <tr key={record.id} className="hover:bg-slate-50/60 transition-colors">
                                            <td className="px-4 py-3 font-medium text-slate-800">{record.name}</td>
                                            <td className="px-4 py-3 text-slate-500 font-mono text-xs">{record.badge}</td>
                                            <td className="px-4 py-3 text-slate-600">{record.age}</td>
                                            <td className="px-4 py-3 text-slate-500">{record.date}</td>
                                            <td className="px-4 py-3">
                                                {abnCount > 0 ? (
                                                    <span className="text-red-600 font-semibold">{abnCount}</span>
                                                ) : (
                                                    <span className="text-green-600">0</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <StatusBadge status={status} />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        onClick={() => navigate(`/records/${record.id}`)}
                                                        className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded transition-colors"
                                                        title="View"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => navigate(`/records/${record.id}/edit`)}
                                                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                                        title="Edit"
                                                    >
                                                        <Pencil className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => generatePDF(record)}
                                                        className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded transition-colors"
                                                        title="Download PDF"
                                                    >
                                                        <FileDown className="w-4 h-4" />
                                                    </button>
                                                    {userRole === 'admin' && (
                                                        <button
                                                            onClick={() => handleDelete(record.id, record.name)}
                                                            disabled={deletingId === record.id}
                                                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-40"
                                                            title="Delete"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-sm text-slate-500">
                        <span>{sorted.length} records · Page {page} of {totalPages}</span>
                        <div className="flex gap-1">
                            <button
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-40"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-40"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
