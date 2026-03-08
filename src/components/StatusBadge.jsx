// src/components/StatusBadge.jsx
export default function StatusBadge({ status }) {
    if (status === 'normal') {
        return (
            <span className="badge-normal">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                Normal
            </span>
        );
    }
    if (status === 'abnormal') {
        return (
            <span className="badge-abnormal">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                Abnormal
            </span>
        );
    }
    return (
        <span className="badge-pending">
            <span className="text-slate-400">—</span>
            N/A
        </span>
    );
}
