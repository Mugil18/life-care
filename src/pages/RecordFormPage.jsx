// src/pages/RecordFormPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Save, FileDown, AlertCircle } from 'lucide-react';
import { useRecords } from '../hooks/useRecords';
import { useCompanies } from '../hooks/useCompanies';
import { LAB_TESTS, LAB_GROUPS } from '../config/labTests';
import { getStatus } from '../utils/getStatus';
import StatusBadge from '../components/StatusBadge';
import { generatePDF } from '../components/PDFGenerator';

const NATIONALITIES = [
    'Saudi Arabian', 'Egyptian', 'Indian', 'Pakistani', 'Filipino',
    'Bangladeshi', 'Yemeni', 'Syrian', 'Jordanian', 'Sudanese',
    'Indonesian', 'Sri Lankan', 'Nepali', 'Ethiopian', 'Nigerian',
    'British', 'American', 'Canadian', 'Other',
];

export default function RecordFormPage() {
    const { id } = useParams();
    const isEdit = Boolean(id);
    const navigate = useNavigate();
    const { addRecord, updateRecord, getRecord, getNextCertificateNumber, getNextEmployeeId } = useRecords();
    const { companies } = useCompanies();
    const [loadingRecord, setLoadingRecord] = useState(isEdit);
    const [savingRecord, setSavingRecord] = useState(false);
    const [saveError, setSaveError] = useState('');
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
    } = useForm({ defaultValues: { category: 'Corporate Employee', dob: '', badge: '', certificateNumber: '', results: {}, date: new Date().toISOString().split('T')[0], logoSelection: 'default', fitnessStatus: 'fit', doctorSelection: 'nabil' } });

    const watchedResults = watch('results');
    const watchedCategory = watch('category');

    useEffect(() => {
        setLiveValues(watchedResults || {});
    }, [watchedResults]);

    useEffect(() => {
        if (isEdit && id) {
            getRecord(id).then((rec) => {
                if (rec) {
                    reset({
                        name: rec.name,
                        badge: rec.badge,
                        certificateNumber: rec.certificateNumber,
                        company: rec.company,
                        dob: rec.results?.dob || '',
                        age: rec.age,
                        jobDescription: rec.jobDescription,
                        nationality: rec.nationality,
                        date: rec.date,
                        comments: rec.comments,
                        logoSelection: rec.logoSelection || 'default',
                        fitnessStatus: rec.fitnessStatus || 'fit',
                        doctorSelection: rec.doctorSelection || 'default',
                        results: rec.results || {},
                    });
                    setLiveValues(rec.results || {});
                }
                setLoadingRecord(false);
            });
        } else if (!isEdit) {
            // New record - fetch next cert number and employee id
            Promise.all([getNextCertificateNumber(), getNextEmployeeId()]).then(([certNum, empId]) => {
                reset({ ...watch(), certificateNumber: certNum, badge: empId });
                setLoadingRecord(false);
            });
        }
    }, [id, isEdit]);

    const onSubmit = async (data) => {
        setSavingRecord(true);
        setSaveError('');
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
                    method: 'POST',
                    body: formData
                });
                if (!res.ok) throw new Error('Failed to upload files');
                const { urls } = await res.json();
                
                let urlIndex = 0;
                if (photoFile) photoUrl = urls[urlIndex++];
                if (documentFiles.length > 0) supportingDocs = [...supportingDocs, ...urls.slice(urlIndex)];
            }

            const payload = {
                name: data.name,
                category: data.category,
                badge: data.badge,
                certificateNumber: data.certificateNumber || '',
                company: data.company,
                age: Number(data.age),
                jobDescription: data.jobDescription,
                nationality: data.nationality,
                date: data.date,
                comments: data.comments || '',
                logoSelection: data.logoSelection || 'default',
                fitnessStatus: data.fitnessStatus || 'fit',
                doctorSelection: data.doctorSelection || 'default',
                results: { ...data.results, dob: data.dob },
                photoUrl,
                supportingDocs
            };
            if (isEdit) {
                await updateRecord(id, payload);
            } else {
                await addRecord(payload);
            }
            navigate('/records');
        } catch (err) {
            console.error(err);
            if (err.message && err.message.includes('409')) {
                alert('Duplicate Certificate Number or Employee ID detected. Please refresh and try again.');
            } else {
                alert('Failed to save record. Please try again.');
            }
        } finally {
            setSavingRecord(false);
        }
    };

    const handleDownloadPDF = () => {
        const values = watch();
        generatePDF({
            ...values,
            id: id || 'draft',
            age: Number(values.age),
            photo_url: existingPhoto,
            photoFile: photoFile ? URL.createObjectURL(photoFile) : null,
            supporting_docs: existingDocs,
            documentFiles: documentFiles.map(f => URL.createObjectURL(f))
        });
    };

    if (loadingRecord) {
        return (
            <div className="p-8 flex items-center justify-center">
                <div className="flex flex-col items-center gap-2">
                    <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full spinner" />
                    <p className="text-slate-400 text-sm">Loading record…</p>
                </div>
            </div>
        );
    }

    // Group tests for rendering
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
                        <td colSpan={5} className="px-4 py-2 text-xs font-bold text-teal-700 uppercase tracking-wider">
                            {test.group}
                        </td>
                    </tr>
                );
            }

            const val = liveValues?.[test.id];
            const status = getStatus(test, val);

            elements.push(
                <tr key={test.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-2.5 text-slate-400 text-xs w-8">{serial++}</td>
                    <td className="px-4 py-2.5 text-sm text-slate-700 font-medium">{test.label}</td>
                    <td className="px-4 py-2.5 w-48">
                        {test.type === 'select' ? (
                            <select
                                {...register(`results.${test.id}`)}
                                className="input-field text-sm py-1.5"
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
                                className="input-field text-sm py-1.5"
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

    return (
        <div className="p-6 md:p-8 fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold font-heading text-slate-900">
                            {isEdit ? 'Edit Record' : 'New Medical Check-up'}
                        </h1>
                        <p className="text-slate-500 text-sm">
                            {isEdit ? 'Update employee check-up results' : 'Enter employee annual check-up results'}
                        </p>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {/* Section 1: Employee Info */}
                <div className="card p-6">
                    <h2 className="text-base font-semibold font-heading text-slate-800 mb-4 flex items-center gap-2">
                        <span className="w-6 h-6 bg-teal-600 text-white text-xs rounded-full flex items-center justify-center font-bold">1</span>
                        Employee Information
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <label className="label">Category</label>
                            <select {...register('category')} className="input-field">
                                <option value="Corporate Employee">Corporate Employee</option>
                                <option value="School/College Student">School/College Student</option>
                                <option value="Travel Passenger">Travel Passenger</option>
                            </select>
                        </div>
                        <div>
                            <label className="label">Full Name <span className="text-red-500">*</span></label>
                            <input
                                {...register('name', { required: 'Name is required' })}
                                className={`input-field ${errors.name ? 'border-red-400' : ''}`}
                                placeholder="Full name"
                            />
                            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                        </div>
                        <div>
                            <label className="label">{watchedCategory === 'Corporate Employee' ? 'Employee ID' : 'ID / Passport'} <span className="text-red-500">*</span></label>
                            <input
                                {...register('badge', { required: 'ID is required' })}
                                className={`input-field ${errors.badge ? 'border-red-400' : ''}`}
                                placeholder="e.g. LC-1234 or A1234567"
                            />
                            {errors.badge && <p className="text-red-500 text-xs mt-1">{errors.badge.message}</p>}
                        </div>
                        <div>
                            <label className="label">Certificate Number</label>
                            <input
                                {...register('certificateNumber')}
                                className="input-field"
                                placeholder="e.g. CERT-123456"
                            />
                        </div>
                        {watchedCategory === 'Corporate Employee' && (
                            <>
                                <div>
                                    <label className="label">Company Name</label>
                                    <select
                                        {...register('company')}
                                        className="input-field"
                                    >
                                        <option value="">Select company…</option>
                                        {companies?.map((c) => (
                                            <option key={c.id} value={c.name}>{c.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="label">Job Description</label>
                                    <input
                                        {...register('jobDescription')}
                                        className="input-field"
                                        placeholder="e.g. Safety Officer"
                                    />
                                </div>
                            </>
                        )}
                        <div>
                            <label className="label">Check-up Date <span className="text-red-500">*</span></label>
                            <input
                                {...register('date', { required: 'Date is required' })}
                                type="date"
                                className={`input-field ${errors.date ? 'border-red-400' : ''}`}
                            />
                            {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
                        </div>
                        <div>
                            <label className="label">Date of Birth</label>
                            <input
                                {...register('dob')}
                                type="date"
                                className="input-field"
                                onChange={(e) => {
                                    setValue('dob', e.target.value);
                                    const dobDate = new Date(e.target.value);
                                    if (!isNaN(dobDate)) {
                                        const today = new Date();
                                        let age = today.getFullYear() - dobDate.getFullYear();
                                        const m = today.getMonth() - dobDate.getMonth();
                                        if (m < 0 || (m === 0 && today.getDate() < dobDate.getDate())) {
                                            age--;
                                        }
                                        setValue('age', age);
                                    }
                                }}
                            />
                        </div>
                        <div>
                            <label className="label">Age (years)</label>
                            <input
                                {...register('age', { min: 0, max: 120 })}
                                type="number"
                                readOnly
                                className="input-field bg-slate-50 cursor-not-allowed text-slate-500"
                                placeholder="Auto-calculated from DOB"
                            />
                        </div>
                        <div>
                            <label className="label">Nationality</label>
                            <select {...register('nationality')} className="input-field">
                                <option value="">Select nationality…</option>
                                {NATIONALITIES.map((n) => (
                                    <option key={n} value={n}>{n}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="label">Logo for PDF Header</label>
                            <select {...register('logoSelection')} className="input-field">
                                <option value="default">Default Left/Right Logos</option>
                                <option value="full">Full Professional Logo</option>
                            </select>
                        </div>
                        <div>
                            <label className="label">Profile Photo (For Certificate)</label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => setPhotoFile(e.target.files[0])}
                                className="input-field mt-1 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
                            />
                            {existingPhoto && !photoFile && <span className="text-xs text-slate-500 mt-1 block">Saved photo exists. Upload new to replace.</span>}
                        </div>
                        <div className="md:col-span-2">
                            <label className="label">Supporting Documents (Max 5 images/PDFs)</label>
                            <input
                                type="file"
                                multiple
                                accept="image/*,application/pdf"
                                onChange={(e) => {
                                    if (e.target.files.length > 5) {
                                        alert('You can only upload up to 5 files');
                                        e.target.value = '';
                                    } else {
                                        setDocumentFiles(Array.from(e.target.files));
                                    }
                                }}
                                className="input-field mt-1 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
                            />
                            {existingDocs.length > 0 && documentFiles.length === 0 && (
                                <span className="text-xs text-slate-500 mt-1 block">{existingDocs.length} saved document(s). Upload new to replace all.</span>
                            )}
                        </div>
                        <div>
                            <label className="label">Signing Doctor</label>
                            <select {...register('doctorSelection')} className="input-field">
                                <option value="default">Default Doctor</option>
                                <option value="nabil">Dr. Nabil</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Section 2: Lab Tests */}
                <div className="card overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                        <span className="w-6 h-6 bg-teal-600 text-white text-xs rounded-full flex items-center justify-center font-bold">2</span>
                        <h2 className="text-base font-semibold font-heading text-slate-800">Laboratory Test Results</h2>
                        <span className="text-xs text-slate-400 ml-auto">Status updates live as you type</span>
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
                            <tbody>
                                {renderTests()}
                            </tbody>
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
                        </div>
                    </div>

                    <textarea
                        {...register('comments')}
                        rows={4}
                        placeholder="Doctor's notes, follow-up recommendations…"
                        className="input-field resize-none"
                    />
                </div>

                {/* Error message */}
                {saveError && (
                    <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        {saveError}
                    </div>
                )}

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
                    <button type="button" onClick={handleDownloadPDF} className="btn-secondary">
                        <FileDown className="w-4 h-4" />
                        Download PDF
                    </button>
                    <button type="button" onClick={() => navigate(-1)} className="btn-secondary ml-auto">
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}
