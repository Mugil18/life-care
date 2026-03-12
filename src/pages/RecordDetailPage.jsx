// src/pages/RecordDetailPage.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Pencil, FileDown, Trash2, Brain } from 'lucide-react';
import { useRecords } from '../hooks/useRecords';
import { useAuth } from '../hooks/useAuth';
import { LAB_TESTS } from '../config/labTests';
import { getStatus } from '../utils/getStatus';
import StatusBadge from '../components/StatusBadge';
import { generatePDF } from '../components/PDFGenerator';
import GeminiInsights from '../components/GeminiInsights';

export default function RecordDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { getRecord, deleteRecord } = useRecords();
    const { userRole } = useAuth();
    const [record, setRecord] = useState(null);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);
    const [showGemini, setShowGemini] = useState(false);

    useEffect(() => {
        getRecord(id).then((rec) => {
            setRecord(rec);
            setLoading(false);
        });
    }, [id]);

    const handleDelete = async () => {
        if (!window.confirm(`Delete record for ${record?.name}? This cannot be undone.`)) return;
        setDeleting(true);
        try {
            await deleteRecord(id);
            navigate('/', { replace: true });
        } catch (e) {
            alert('Failed to delete: ' + e.message);
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <div className="p-8 flex items-center justify-center">
                <div className="spinner w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full" />
            </div>
        );
    }

    if (!record) {
        return (
            <div className="p-8 text-center">
                <p className="text-slate-500">Record not found.</p>
                <button onClick={() => navigate('/')} className="btn-primary mt-4 mx-auto">
                    Back to Dashboard
                </button>
            </div>
        );
    }

    // Count statuses
    let normalCount = 0, abnormalCount = 0, pendingCount = 0;
    for (const test of LAB_TESTS) {
        const val = record?.results?.[test.id];
        const s = getStatus(test, val);
        if (s === 'normal') normalCount++;
        else if (s === 'abnormal') abnormalCount++;
        else pendingCount++;
    }

    const renderTestRows = () => {
        const rows = [];
        let currentGroup = null;
        let serial = 1;
        for (const test of LAB_TESTS) {
            if (test.group !== currentGroup) {
                currentGroup = test.group;
                if (currentGroup) {
                    rows.push(
                        <tr key={`group-${currentGroup}`} className="bg-teal-50">
                            <td colSpan={5} className="px-4 py-2 text-xs font-bold text-teal-700 uppercase tracking-wider">
                                {currentGroup}
                            </td>
                        </tr>
                    );
                }
            }
            const val = record?.results?.[test.id];
            const status = getStatus(test, val);
            rows.push(
                <tr key={test.id} className={`border-b border-slate-50 ${status === 'abnormal' ? 'bg-red-50/30' : ''}`}>
                    <td className="px-4 py-2.5 text-slate-400 text-xs">{serial++}</td>
                    <td className="px-4 py-2.5 text-sm text-slate-700 font-medium">{test.label}</td>
                    <td className="px-4 py-2.5 text-sm font-semibold text-slate-800">
                        {val || <span className="text-slate-300 font-normal">—</span>}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-400">{test.unit || '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-400">{test.normalRange || '—'}</td>
                    <td className="px-4 py-2.5">
                        <StatusBadge status={status} />
                    </td>
                </tr>
            );
        }
        return rows;
    };

    return (
        <div className="p-6 md:p-8 space-y-6 fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold font-heading text-slate-900">{record.name}</h1>
                        <p className="text-slate-500 text-sm">Employee ID: <span className="font-mono">{record.badge}</span> · {record.date}</p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button onClick={() => setShowGemini(true)} className="btn-secondary">
                        <Brain className="w-4 h-4 text-purple-500" />
                        AI Insights
                    </button>
                    <button onClick={() => navigate(`/records/${id}/edit`)} className="btn-secondary">
                        <Pencil className="w-4 h-4" />
                        Edit
                    </button>
                    <button onClick={() => generatePDF(record)} className="btn-secondary">
                        <FileDown className="w-4 h-4" />
                        PDF
                    </button>
                    {userRole === 'admin' && (
                        <button onClick={handleDelete} disabled={deleting} className="btn-danger">
                            <Trash2 className="w-4 h-4" />
                            {deleting ? 'Deleting…' : 'Delete'}
                        </button>
                    )}
                </div>
            </div>

            {/* Employee Info Card */}
            <div className="card p-6">
                <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Employee Information</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                    {[
                        { label: 'Full Name', value: record.name },
                        { label: 'Employee ID', value: record.badge },
                        { label: 'Date', value: record.date },
                        { label: 'Employee\'s Company Name', value: record.company || '—' },
                        { label: 'Age', value: record.age ? `${record.age} years` : '—' },
                        { label: 'Job', value: record.jobDescription || '—' },
                        { label: 'Nationality', value: record.nationality || '—' },
                        { label: 'Certificate No.', value: record.certificateNumber || '—' },
                    ].map(({ label, value }) => (
                        <div key={label}>
                            <p className="text-xs text-slate-400 mb-0.5">{label}</p>
                            <p className="text-sm font-medium text-slate-800">{value}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Summary Bar */}
            <div className="grid grid-cols-3 gap-4">
                <div className="card p-4 border-l-4 border-green-400 text-center">
                    <p className="text-2xl font-bold text-green-600 font-heading">{normalCount}</p>
                    <p className="text-sm text-slate-500">Normal</p>
                </div>
                <div className="card p-4 border-l-4 border-red-400 text-center">
                    <p className="text-2xl font-bold text-red-600 font-heading">{abnormalCount}</p>
                    <p className="text-sm text-slate-500">Abnormal</p>
                </div>
                <div className="card p-4 border-l-4 border-slate-300 text-center">
                    <p className="text-2xl font-bold text-slate-500 font-heading">{pendingCount}</p>
                    <p className="text-sm text-slate-500">Pending</p>
                </div>
            </div>

            {/* Results Table */}
            <div className="card overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                    <h2 className="text-base font-semibold font-heading text-slate-800">Laboratory Results</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="table-header border-b border-slate-100">
                                <th className="px-4 py-2.5 text-left w-8">#</th>
                                <th className="px-4 py-2.5 text-left">Test Name</th>
                                <th className="px-4 py-2.5 text-left">Result</th>
                                <th className="px-4 py-2.5 text-left w-24">Unit</th>
                                <th className="px-4 py-2.5 text-left w-40">Normal Range</th>
                                <th className="px-4 py-2.5 text-left w-28">Status</th>
                            </tr>
                        </thead>
                        <tbody>{renderTestRows()}</tbody>
                    </table>
                </div>
            </div>

            {/* Comments */}
            {record.comments && (
                <div className="card p-6">
                    <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
                        Doctor's Comments / Recommendation
                    </h2>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{record.comments}</p>
                </div>
            )}

            {/* Gemini Modal */}
            {showGemini && (
                <GeminiInsights record={record} onClose={() => setShowGemini(false)} />
            )}
        </div>
    );
}
