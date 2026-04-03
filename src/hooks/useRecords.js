// src/hooks/useRecords.js
import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function useRecords(currentModuleType = null) {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { user } = useAuth();

    const fetchRecords = async (moduleType = null) => {
        try {
            setLoading(true);
            const query = moduleType ? `?module_type=${moduleType}` : '';
            const response = await fetch(`${API_URL}/records${query}`);
            if (!response.ok) throw new Error('Failed to fetch records');
            const data = await response.json();
            
            // Mapper to convert snake_case to camelCase
            const mapRecord = (r) => ({
                ...r,
                results: typeof r.results === 'string' ? JSON.parse(r.results) : r.results,
                form_data: typeof r.form_data === 'string' ? JSON.parse(r.form_data) : r.form_data,
                certificateNumber: r.certificate_number,
                jobDescription: r.job_description,
                createdBy: r.created_by,
                createdAt: r.created_at
            });

            const parsedData = data.map(mapRecord);
            
            setRecords(parsedData);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRecords(currentModuleType);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentModuleType]);

    const addRecord = async (data) => {
        const response = await fetch(`${API_URL}/records`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...data,
                createdBy: user?.id || 'unknown',
            }),
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to add record');
        }
        await fetchRecords(currentModuleType); // Refresh list
        return await response.json();
    };

    const updateRecord = async (id, data) => {
        const response = await fetch(`${API_URL}/records/${id}`, {
            method: 'PUT', // Assuming PUT for updates
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to update record');
        await fetchRecords();
    };

    const deleteRecord = async (id) => {
        const response = await fetch(`${API_URL}/records/${id}`, {
            method: 'DELETE',
        });
        if (!response.ok) throw new Error('Failed to delete record');
        await fetchRecords();
    };

    const getRecord = async (id) => {
        const response = await fetch(`${API_URL}/records/${id}`);
        if (!response.ok) return null;
        const r = await response.json();
        return {
            ...r,
            results: typeof r.results === 'string' ? JSON.parse(r.results) : r.results,
            form_data: typeof r.form_data === 'string' ? JSON.parse(r.form_data) : r.form_data,
            certificateNumber: r.certificate_number,
            jobDescription: r.job_description,
            createdBy: r.created_by,
            createdAt: r.created_at
        };
    };

    const getNextCertificateNumber = async () => {
        const response = await fetch(`${API_URL}/records/next-certificate-number`);
        if (!response.ok) return 'LC-CERT-472261';
        const data = await response.json();
        return data.nextNumber;
    };

    const getNextEmployeeId = async () => {
        const response = await fetch(`${API_URL}/records/next-employee-id`);
        if (!response.ok) return `${Date.now().toString().slice(-10)}`;
        const data = await response.json();
        return data.nextId;
    };

    return { records, loading, error, fetchRecords, addRecord, updateRecord, deleteRecord, getRecord, getNextCertificateNumber, getNextEmployeeId };
}
