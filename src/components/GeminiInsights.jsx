// src/components/GeminiInsights.jsx
import { useState, useEffect } from 'react';
import { X, Brain, AlertTriangle, RefreshCw } from 'lucide-react';
import { LAB_TESTS } from '../config/labTests';
import { getStatus } from '../utils/getStatus';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

export default function GeminiInsights({ record, onClose }) {
    const [insights, setInsights] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const buildPrompt = () => {
        const testLines = LAB_TESTS.map((test) => {
            const val = record?.results?.[test.id];
            const status = getStatus(test, val);
            const display = val || 'N/A';
            const unit = test.unit ? ` ${test.unit}` : '';
            return `- ${test.label}: ${display}${unit} | ${status.toUpperCase()}`;
        }).join('\n');

        return `You are a medical assistant helping doctors review annual check-up results. Analyze the following lab results for ${record.name}, age ${record.age || 'unknown'}. Identify any abnormal values, explain what each abnormal result may indicate clinically, and suggest lifestyle or follow-up recommendations. Keep the response clear and professional.

Lab Results:
${testLines}`;
    };

    const fetchInsights = async () => {
        setLoading(true);
        setError('');
        setInsights('');

        if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your-gemini-api-key') {
            setError('Gemini API key is not configured. Please add VITE_GEMINI_API_KEY to your .env file.');
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: buildPrompt() }] }],
                        generationConfig: {
                            temperature: 0.4,
                            maxOutputTokens: 1500,
                        },
                    }),
                }
            );

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error?.message || `API error: ${response.status}`);
            }

            const data = await response.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response received.';
            setInsights(text);
        } catch (e) {
            setError(e.message || 'Failed to fetch AI insights. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInsights();
    }, []);

    // Format markdown-like text
    const formatInsights = (text) => {
        return text
            .split('\n')
            .map((line, i) => {
                if (line.startsWith('## ')) return <h3 key={i} className="text-base font-bold text-slate-800 mt-4 mb-1">{line.slice(3)}</h3>;
                if (line.startsWith('# ')) return <h2 key={i} className="text-lg font-bold text-slate-900 mt-4 mb-2">{line.slice(2)}</h2>;
                if (line.startsWith('**') && line.endsWith('**')) return <p key={i} className="font-semibold text-slate-800">{line.slice(2, -2)}</p>;
                if (line.startsWith('- ') || line.startsWith('• ')) return (
                    <li key={i} className="text-slate-700 text-sm ml-4 list-disc">{line.slice(2)}</li>
                );
                if (line.trim() === '') return <div key={i} className="h-2" />;
                return <p key={i} className="text-slate-700 text-sm leading-relaxed">{line}</p>;
            });
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col fade-in">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-purple-100 rounded-xl flex items-center justify-center">
                            <Brain className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                            <h2 className="font-bold font-heading text-slate-900">AI Medical Insights</h2>
                            <p className="text-xs text-slate-400">Powered by Gemini 1.5 Flash · For {record.name}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-6 py-5">
                    {loading && (
                        <div className="flex flex-col items-center justify-center h-48 gap-3">
                            <div className="w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full spinner" />
                            <p className="text-slate-500 text-sm">Analyzing results with Gemini AI…</p>
                        </div>
                    )}

                    {error && (
                        <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4">
                            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="text-red-700 text-sm font-medium">Unable to generate insights</p>
                                <p className="text-red-600 text-sm mt-1">{error}</p>
                                <button onClick={fetchInsights} className="mt-3 flex items-center gap-1.5 text-sm text-red-600 hover:text-red-700 font-medium">
                                    <RefreshCw className="w-3.5 h-3.5" />
                                    Try again
                                </button>
                            </div>
                        </div>
                    )}

                    {insights && (
                        <div className="space-y-1 prose prose-sm max-w-none">
                            <ul className="list-none p-0 m-0 space-y-0">{formatInsights(insights)}</ul>
                        </div>
                    )}
                </div>

                {/* Disclaimer */}
                <div className="px-6 py-4 border-t border-slate-100 bg-amber-50 rounded-b-2xl">
                    <p className="text-xs text-amber-700 flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                        AI-generated insights are for reference only. Always consult a licensed physician before making any medical decisions.
                    </p>
                </div>
            </div>
        </div>
    );
}
