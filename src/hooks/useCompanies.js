// src/hooks/useCompanies.js
import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function useCompanies() {
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { user } = useAuth();

    const fetchCompanies = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_URL}/companies`);
            if (!response.ok) throw new Error('Failed to fetch companies');
            const data = await response.json();
            setCompanies(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCompanies();
    }, []);

    const addCompany = async (name) => {
        if (!name || !name.trim()) return;
        const response = await fetch(`${API_URL}/companies`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: name.trim(),
                createdBy: user?.id || 'unknown',
            }),
        });
        if (!response.ok) throw new Error('Failed to add company');
        await fetchCompanies();
        return await response.json();
    };

    const deleteCompany = async (id) => {
        const response = await fetch(`${API_URL}/companies/${id}`, {
            method: 'DELETE',
        });
        if (!response.ok) throw new Error('Failed to delete company');
        await fetchCompanies();
    };

    return { companies, loading, error, addCompany, deleteCompany };
}
