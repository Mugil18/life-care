// src/hooks/useRecords.js
import { useState, useEffect } from 'react';
import {
    collection,
    onSnapshot,
    addDoc,
    updateDoc,
    deleteDoc,
    getDoc,
    doc,
    query,
    orderBy,
    serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from './useAuth';

export function useRecords() {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { user } = useAuth();

    useEffect(() => {
        const q = query(collection(db, 'records'), orderBy('createdAt', 'desc'));
        const unsubscribe = onSnapshot(
            q,
            (snapshot) => {
                const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
                setRecords(data);
                setLoading(false);
            },
            (err) => {
                console.error('Firestore error:', err);
                setError(err.message);
                setLoading(false);
            }
        );
        return () => unsubscribe();
    }, []);

    const addRecord = async (data) => {
        const docRef = await addDoc(collection(db, 'records'), {
            ...data,
            createdBy: user?.uid || 'unknown',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });
        // Audit log
        await addDoc(collection(db, 'audit_logs'), {
            action: 'CREATE',
            recordId: docRef.id,
            userId: user?.uid,
            userEmail: user?.email,
            timestamp: serverTimestamp(),
        });
        return docRef;
    };

    const updateRecord = async (id, data) => {
        const ref = doc(db, 'records', id);
        await updateDoc(ref, {
            ...data,
            updatedAt: serverTimestamp(),
        });
        // Audit log
        await addDoc(collection(db, 'audit_logs'), {
            action: 'UPDATE',
            recordId: id,
            userId: user?.uid,
            userEmail: user?.email,
            timestamp: serverTimestamp(),
        });
    };

    const deleteRecord = async (id) => {
        await deleteDoc(doc(db, 'records', id));
        // Audit log
        await addDoc(collection(db, 'audit_logs'), {
            action: 'DELETE',
            recordId: id,
            userId: user?.uid,
            userEmail: user?.email,
            timestamp: serverTimestamp(),
        });
    };

    const getRecord = async (id) => {
        const snap = await getDoc(doc(db, 'records', id));
        if (snap.exists()) return { id: snap.id, ...snap.data() };
        return null;
    };

    return { records, loading, error, addRecord, updateRecord, deleteRecord, getRecord };
}
