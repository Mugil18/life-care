import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Save, AlertCircle, FileDown } from 'lucide-react';
import { useRecords } from '../hooks/useRecords';
import { MODULE_FORMS } from '../config/moduleForms';
import { LAB_TESTS, LAB_GROUPS } from '../config/labTests';
import { getStatus } from '../utils/getStatus';
import StatusBadge from '../components/StatusBadge';
import { generatePDF } from '../components/PDFGenerator';

export default function DynamicRecordForm() {
    const { id, module: moduleType } = useParams();
    const config = MODULE_FORMS[moduleType];
    const isEdit = Boolean(id);
    const navigate = useNavigate();
    const { addRecord, updateRecord, getRecord, getNextCertificateNumber } = useRecords();
    
    if (!config) {
        return <div className="p-8 text-red-500 font-bold">Invalid Module Config</div>;
    }

    const [loadingRecord, setLoadingRecord] = useState(isEdit);
    const [savingRecord, setSavingRecord] = useState(false);
    const [liveValues, setLiveValues] = useState({});

    const [photoFile, setPhotoFile] = useState(null);
    const [documentFiles, setDocumentFiles] = useState([]);
    const [existingPhoto, setExistingPhoto] = useState(null);
    const [existingDocs, setExistingDocs] = useState([]);

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setValue,
        formState: { errors },
    } = useForm({ defaultValues: { dob: '', certificateNumber: '', results: {}, date: new Date().toISOString().split('T')[0], logoSelection: 'default', fitnessStatus: 'fit', doctorSelection: 'nabil' } });

    const watchedResults = watch('results');

    useEffect(() => {
        setLiveValues(watchedResults || {});
    }, [watchedResults]);

    useEffect(() => {
        if (isEdit && id) {
            getRecord(id).then((rec) => {
                if (rec) {
                    const defaults = {
                        certificateNumber: rec.certificateNumber,
                        dob: rec.results?.dob || '',
                        age: rec.age || '',
                        date: rec.date,
                        comments: rec.comments || '',
                        logoSelection: rec.logoSelection || 'default',
                        fitnessStatus: rec.fitnessStatus || 'fit',
                        doctorSelection: rec.doctorSelection || 'default',
                        results: rec.results || {},
                    };
                    if (rec.form_data) {
                        config.fields.forEach(f => {
                            defaults[f.name] = rec.form_data[f.name] || '';
                        });
                    }
                    reset(defaults);
                    setLiveValues(rec.results || {});
                    if (rec.photoUrl) setExistingPhoto(rec.photoUrl);
                    if (rec.supportingDocs) {
                        try {
                            setExistingDocs(typeof rec.supportingDocs === 'string' ? JSON.parse(rec.supportingDocs) : rec.supportingDocs);
                        } catch(e) { setExistingDocs([]); }
                    }
                }
                setLoadingRecord(false);
            });
        } else if (!isEdit) {
            getNextCertificateNumber().then((certNum) => {
                reset({ ...watch(), certificateNumber: certNum });
                setLoadingRecord(false);
            });
        }
    }, [id, isEdit]);

    const onSubmit = async (data) => {
        setSavingRecord(true);
        try {
            let photoUrl = existingPhoto;
            let supportingDocs = [...existingDocs];

            const formData = new FormData();
            let hasFiles = false;
            if (photoFile) {
                formData.append('files', photoFile);
                hasFiles = true;
            }
            if (documentFiles.length > 0) {
                documentFiles.forEach(f => formData.append('files', f));
                hasFiles = true;
            }

            if (hasFiles) {
                const VITE_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
                const uploadEndpoint = VITE_API_URL.endsWith('/api') ? VITE_API_URL.replace('/api', '/api/upload') : `${VITE_API_URL}/api/upload`;
                const res = await fetch(uploadEndpoint, {
                    method: 'POST', body: formData
                });
                if (!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    throw new Error(errData.error || `Failed to upload files (${res.status})`);
                }
                const { urls } = await res.json();
                let urlIndex = 0;
                if (photoFile) photoUrl = urls[urlIndex++];
                if (documentFiles.length > 0) supportingDocs = [...supportingDocs, ...urls.slice(urlIndex)];
            }

            const dynamicFields = {};
            config.fields.forEach(f => { dynamicFields[f.name] = (data[f.name] || String(data[f.name]) === '0') ? data[f.name] : ''; });

            // Base mapping 
            // In PDF generation it expects 'name', so we can map the first text field to 'name'
            const nameFieldKey = config.fields[0].name;

            const payload = {
                module_type: moduleType,
                form_data: dynamicFields,
                name: String(data[nameFieldKey] || 'Student'), // For fallback and easy reading
                certificateNumber: data.certificateNumber || '',
                age: Number(data.age),
                date: data.date,
                comments: data.comments || '',
                photoUrl,
                supportingDocs,
                results: { ...data.results, dob: data.dob, fitnessStatus: data.fitnessStatus || 'fit', doctorSelection: data.doctorSelection || 'default', logoSelection: data.logoSelection || 'default' }
            };

            if (isEdit) {
                await updateRecord(id, payload);
            } else {
                await addRecord(payload);
            }
            navigate(`/dashboard/${moduleType}`);
        } catch (err) {
            console.error(err);
            alert(err.message || 'Failed to save record.');
        } finally {
            setSavingRecord(false);
        }
    };

    const renderTests = () => {
        const elements = [];
        let i = 0;
        const tests = LAB_TESTS;
        let serial = 1;

        while (i < tests.length) {
            const test = tests[i];
            if (test.group && !elements.find((e) => e.key === `group-${test.group}`)) {
                // Render group header row
                elements.push(
                    <tr key={`group-${test.group}`} className="bg-teal-50">
                        <td colSpan={6} className="px-4 py-2 text-xs font-bold text-teal-700 uppercase tracking-wider">
                            {test.group}
                        </td>
                    </tr>
                );
            }

            const val = liveValues?.[test.id];
            const status = getStatus(test, val);
            const isAbnormal = status === 'abnormal';

            elements.push(
                <tr key={test.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-2.5 text-slate-400 text-xs w-8">{serial++}</td>
                    <td className="px-4 py-2.5 text-sm text-slate-700 font-medium">{test.label}</td>
                    <td className="px-4 py-2.5 w-48">
                        {test.type === 'select' ? (
                            <select
                                {...register(`results.${test.id}`)}
                                className={`input-field text-sm py-1.5 ${isAbnormal ? 'border-red-400 bg-red-50 text-red-700' : ''}`}
                            >
                                <option value="">Select…</option>
                                {test.options?.map((opt) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                ))}
                            </select>
                        ) : (
                            <input
                                {...register(`results.${test.id}`)}
                                type={test.type === 'number' ? 'number' : 'text'}
                                step="any"
                                placeholder={test.type === 'number' ? '0.00' : 'Enter value'}
                                className={`input-field text-sm py-1.5 ${isAbnormal ? 'border-red-400 bg-red-50 text-red-700 font-semibold' : ''}`}
                            />
                        )}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-400 w-24">{test.unit || '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-400 w-40">{test.normalRange || '—'}</td>
                    <td className="px-4 py-2.5 w-28">
                        <StatusBadge status={status} />
                    </td>
                </tr>
            );
            i++;
        }
        return elements;
    };

    if (loadingRecord) return <div className="p-8 text-center text-slate-500">Loading form...</div>;

    return (
        <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6 fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(`/dashboard/${moduleType}`)} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold font-heading text-slate-900">{isEdit ? 'Edit Record' : 'New Entry'}</h1>
                        <p className="text-slate-500 text-sm">{config.title}</p>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <input type="hidden" {...register('certificateNumber')} />
                <div className="card p-6">
                    <h2 className="text-base font-semibold font-heading text-slate-800 mb-4">General Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {config.fields.map(f => (
                            <div key={f.name}>
                                <label className="label">{f.label} {f.required && <span className="text-red-500">*</span>}</label>
                                <input
                                    {...register(f.name, { required: f.required ? `${f.label} is required` : false })}
                                    type={f.type}
                                    className="input-field"
                                />
                                {errors[f.name] && <p className="text-red-500 text-xs mt-1">{errors[f.name].message}</p>}
                            </div>
                        ))}
                        <div>
                            <label className="label">Check-up Date <span className="text-red-500">*</span></label>
                            <input {...register('date', { required: true })} type="date" className="input-field" />
                        </div>
                        <div>
                            <label className="label">Date of Birth</label>
                            <input
                                {...register('dob')} type="date" className="input-field"
                                onChange={(e) => {
                                    setValue('dob', e.target.value);
                                    const dobDate = new Date(e.target.value);
                                    if (!isNaN(dobDate)) {
                                        const td = new Date();
                                        let a = td.getFullYear() - dobDate.getFullYear();
                                        const m = td.getMonth() - dobDate.getMonth();
                                        if (m < 0 || (m === 0 && td.getDate() < dobDate.getDate())) a--;
                                        setValue('age', a);
                                    }
                                }}
                            />
                        </div>
                        <div>
                            <label className="label">Age (years)</label>
                            <input {...register('age')} type="number" readOnly className="input-field bg-slate-50 text-slate-500" />
                        </div>
                        <div>
                            <label className="label">Logo for PDF Header</label>
                            <select {...register('logoSelection')} className="input-field">
                                <option value="default">Default Left/Right Logos</option>
                                <option value="full">Full Professional Logo</option>
                            </select>
                        </div>
                        <div>
                            <label className="label">Profile Photo (For PDF)</label>
                            <input type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files[0])} className="input-field text-sm" />
                            {existingPhoto && !photoFile && <span className="text-xs text-slate-500 block">Saved photo exists.</span>}
                        </div>
                        <div className="md:col-span-2">
                            <label className="label">Supporting Documents (Max 5 images/PDFs)</label>
                            <input type="file" multiple accept="image/*,application/pdf" onChange={(e) => {
                                if (e.target.files.length > 5) { alert('Limit 5 files'); e.target.value = ''; } else setDocumentFiles(Array.from(e.target.files));
                            }} className="input-field text-sm" />
                            {existingDocs.length > 0 && documentFiles.length === 0 && <span className="text-xs text-slate-500 block">{existingDocs.length} saved doc(s).</span>}
                        </div>
                    </div>
                </div>

                <div className="card overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100">
                        <h2 className="text-base font-semibold font-heading text-slate-800">Laboratory Test Results</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="table-header border-b border-slate-100">
                                    <th className="px-4 py-2.5 text-left w-8">#</th>
                                    <th className="px-4 py-2.5 text-left">Test Name</th>
                                    <th className="px-4 py-2.5 text-left w-48">Result</th>
                                    <th className="px-4 py-2.5 text-left w-24">Unit</th>
                                    <th className="px-4 py-2.5 text-left w-40">Normal Range</th>
                                    <th className="px-4 py-2.5 text-left w-28">Status</th>
                                </tr>
                            </thead>
                            <tbody>{renderTests()}</tbody>
                        </table>
                    </div>
                </div>

                {/* Section 3: Comments */}
                <div className="card p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <span className="w-6 h-6 bg-teal-600 text-white text-xs rounded-full flex items-center justify-center font-bold">3</span>
                        <h2 className="text-base font-semibold font-heading text-slate-800">Final Assessment & Comments</h2>
                    </div>

                    <div className="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
                        <label className="label mb-3 block opacity-70">Medical Fitness Status</label>
                        <div className="flex gap-6">
                            <label className="flex items-center gap-2 cursor-pointer group">
                                <input
                                    {...register('fitnessStatus')}
                                    type="radio"
                                    value="fit"
                                    className="w-4 h-4 text-teal-600 focus:ring-teal-500 border-slate-300"
                                />
                                <span className="text-sm font-medium text-slate-700 group-hover:text-teal-700 transition-colors">FIT / لائق</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer group">
                                <input
                                    {...register('fitnessStatus')}
                                    type="radio"
                                    value="unfit"
                                    className="w-4 h-4 text-red-600 focus:ring-red-500 border-slate-300"
                                />
                                <span className="text-sm font-medium text-slate-700 group-hover:text-red-700 transition-colors">UNFIT / غير لائق</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer group">
                                <input
                                    {...register('fitnessStatus')}
                                    type="radio"
                                    value="pending"
                                    className="w-4 h-4 text-slate-600 focus:ring-slate-500 border-slate-300"
                                />
                                <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">PENDING / قيد الانتظار</span>
                            </label>
                        </div>
                    </div>

                    <textarea
                        {...register('comments')}
                        rows={4}
                        placeholder="Doctor's notes, follow-up recommendations…"
                        className="input-field resize-none"
                    />
                    
                    <div className="mt-4">
                        <label className="label">Signing Doctor</label>
                        <select {...register('doctorSelection')} className="input-field max-w-xs">
                            <option value="default">Default Doctor</option>
                            <option value="nabil">Dr. Nabil</option>
                        </select>
                    </div>
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center gap-3 pb-8">
                    <button type="submit" disabled={savingRecord} className="btn-primary">
                        {savingRecord ? (
                            <>
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full spinner" />
                                Saving…
                            </>
                        ) : (
                            <>
                                <Save className="w-4 h-4" />
                                Save Record
                            </>
                        )}
                    </button>
                    <button type="button" onClick={() => {
                            const values = watch();
                            generatePDF({
                                ...values,
                                module_type: moduleType,
                                form_data: values, // PDF expects dynamic properties at root or form_data
                                id: id || 'DRAFT',
                                age: Number(values.age),
                                photoUrl: existingPhoto,
                                photoFile: photoFile ? URL.createObjectURL(photoFile) : null,
                                supportingDocs: existingDocs,
                                documentFiles: documentFiles.map(f => URL.createObjectURL(f)),
                                results: { ...values.results, fitnessStatus: values.fitnessStatus, doctorSelection: values.doctorSelection, logoSelection: values.logoSelection }
                            });
                        }} 
                        className="btn-secondary"
                    >
                        <FileDown className="w-4 h-4" />
                        Download PDF
                    </button>
                    <button type="button" onClick={() => navigate(`/dashboard/${moduleType}`)} className="btn-secondary ml-auto">
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}
