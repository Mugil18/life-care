// src/pages/ReportsPage.jsx
import { useState, useMemo } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Download, Calendar } from 'lucide-react';
import { useRecords } from '../hooks/useRecords';
import { LAB_TESTS } from '../config/labTests';
import { getStatus } from '../utils/getStatus';

const CHART_COLORS = ['#0D9488', '#14B8A6', '#2DD4BF', '#5EEAD4', '#99F6E4'];
const STATUS_COLORS = { normal: '#22c55e', abnormal: '#ef4444', pending: '#94a3b8' };

function exportCSV(records) {
    if (!records.length) return;
    const headers = ['Name', 'Employee ID', 'Employee\'s Company Name', 'Age', 'Date', 'Job', 'Nationality',
        ...LAB_TESTS.map((t) => t.label), 'Comments'];
    const rows = records.map((r) => [
        r.name, r.badge, r.company || '', r.age, r.date, r.jobDescription, r.nationality,
        ...LAB_TESTS.map((t) => r.results?.[t.id] || ''),
        r.comments || '',
    ]);
    const csv = [headers, ...rows]
        .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LifeCare_Records_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

export default function ReportsPage() {
    const { records, loading } = useRecords();
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const filtered = useMemo(() => {
        return records.filter((r) => {
            if (startDate && r.date < startDate) return false;
            if (endDate && r.date > endDate) return false;
            return true;
        });
    }, [records, startDate, endDate]);

    // Top 10 most flagged abnormal tests
    const abnormalByTest = useMemo(() => {
        const counts = {};
        for (const test of LAB_TESTS) {
            counts[test.id] = 0;
            for (const r of filtered) {
                if (getStatus(test, r.results?.[test.id]) === 'abnormal') counts[test.id]++;
            }
        }
        return Object.entries(counts)
            .map(([id, count]) => ({ name: LAB_TESTS.find((t) => t.id === id)?.label?.slice(0, 20) || id, count }))
            .filter((d) => d.count > 0)
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);
    }, [filtered]);

    // Records per month (last 6 months)
    const recordsByMonth = useMemo(() => {
        const months = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
            months.push({ key, label, count: 0 });
        }
        for (const r of filtered) {
            const m = r.date?.slice(0, 7);
            const slot = months.find((mo) => mo.key === m);
            if (slot) slot.count++;
        }
        return months;
    }, [filtered]);

    // Normal vs Abnormal vs Pending distribution
    const statusDist = useMemo(() => {
        let normal = 0, abnormal = 0, pending = 0;
        for (const r of filtered) {
            for (const test of LAB_TESTS) {
                const s = getStatus(test, r.results?.[test.id]);
                if (s === 'normal') normal++;
                else if (s === 'abnormal') abnormal++;
                else pending++;
            }
        }
        return [
            { name: 'Normal', value: normal },
            { name: 'Abnormal', value: abnormal },
            { name: 'Pending', value: pending },
        ];
    }, [filtered]);

    if (loading) {
        return (
            <div className="p-8 flex items-center justify-center">
                <div className="spinner w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full" />
            </div>
        );
    }

    return (
        <div className="p-6 md:p-8 space-y-6 fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold font-heading text-slate-900">Analytics & Reports</h1>
                    <p className="text-slate-500 text-sm">{filtered.length} records in selected range</p>
                </div>
                <button onClick={() => exportCSV(filtered)} className="btn-secondary">
                    <Download className="w-4 h-4" />
                    Export CSV
                </button>
            </div>

            {/* Date Range Filter */}
            <div className="card p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span className="text-sm font-medium text-slate-700">Date Range:</span>
                <div className="flex gap-2 items-center flex-wrap">
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="input-field text-sm py-1.5 w-auto"
                    />
                    <span className="text-slate-400 text-sm">to</span>
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="input-field text-sm py-1.5 w-auto"
                    />
                    {(startDate || endDate) && (
                        <button
                            onClick={() => { setStartDate(''); setEndDate(''); }}
                            className="text-xs text-teal-600 hover:underline"
                        >
                            Clear
                        </button>
                    )}
                </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Bar Chart - Top Abnormal Tests */}
                <div className="card p-5 lg:col-span-2">
                    <h2 className="text-base font-semibold font-heading text-slate-800 mb-4">
                        Top Abnormal Test Flags
                    </h2>
                    {abnormalByTest.length === 0 ? (
                        <div className="h-48 flex items-center justify-center text-slate-400 text-sm">
                            No abnormal results in selected range
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={abnormalByTest} margin={{ top: 0, right: 16, bottom: 32, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis
                                    dataKey="name"
                                    tick={{ fontSize: 11, fill: '#64748b' }}
                                    angle={-30}
                                    textAnchor="end"
                                    interval={0}
                                />
                                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                                <Tooltip
                                    contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                                    formatter={(v) => [v, 'Abnormal count']}
                                />
                                <Bar dataKey="count" fill="#0D9488" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>

                {/* Line Chart - Records per month */}
                <div className="card p-5">
                    <h2 className="text-base font-semibold font-heading text-slate-800 mb-4">
                        Records per Month (Last 6 Months)
                    </h2>
                    <ResponsiveContainer width="100%" height={220}>
                        <LineChart data={recordsByMonth} margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                            <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                            <Tooltip
                                contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                                formatter={(v) => [v, 'Records']}
                            />
                            <Line
                                type="monotone"
                                dataKey="count"
                                stroke="#0D9488"
                                strokeWidth={2.5}
                                dot={{ r: 4, fill: '#0D9488' }}
                                activeDot={{ r: 6 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Pie Chart - Status Distribution */}
                <div className="card p-5">
                    <h2 className="text-base font-semibold font-heading text-slate-800 mb-4">
                        Result Status Distribution
                    </h2>
                    <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                            <Pie
                                data={statusDist}
                                cx="50%"
                                cy="50%"
                                innerRadius={55}
                                outerRadius={85}
                                paddingAngle={3}
                                dataKey="value"
                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                labelLine={false}
                            >
                                {statusDist.map((entry) => (
                                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name.toLowerCase()] || '#94a3b8'} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                            />
                            <Legend wrapperStyle={{ fontSize: 12 }} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}
