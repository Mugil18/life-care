// src/hooks/useCompanies.js
import { useState, useEffect } from 'react';
import {
    collection,
    onSnapshot,
    addDoc,
    deleteDoc,
    doc,
    query,
    orderBy,
    serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from './useAuth';

export function useCompanies() {
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { user } = useAuth();

    useEffect(() => {
        const q = query(collection(db, 'companies'), orderBy('name', 'asc'));
        const unsubscribe = onSnapshot(
            q,
            (snapshot) => {
                const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
                setCompanies(data);
                setLoading(false);
            },
            (err) => {
                console.error('Firestore error (companies):', err);
                setError(err.message);
                setLoading(false);
            }
        );
        return () => unsubscribe();
    }, []);

    const addCompany = async (name) => {
        if (!name || !name.trim()) return;
        const docRef = await addDoc(collection(db, 'companies'), {
            name: name.trim(),
            createdBy: user?.uid || 'unknown',
            createdAt: serverTimestamp(),
        });
        return docRef;
    };

    const deleteCompany = async (id) => {
        await deleteDoc(doc(db, 'companies', id));
    };

    return { companies, loading, error, addCompany, deleteCompany };
}
