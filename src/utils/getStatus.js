// src/utils/getStatus.js
import { LAB_TESTS } from '../config/labTests';

export function getStatus(test, value) {
    if (!value && value !== 0) return 'pending';

    if (test.type === 'number') {
        const v = parseFloat(value);
        if (isNaN(v)) return 'pending';
        return v >= test.normalMin && v <= test.normalMax ? 'normal' : 'abnormal';
    }

    if (test.type === 'select') {
        const normalOpts = test.normalValues || ['Normal'];
        if (value === 'N/A' || value === '') return 'pending';
        return normalOpts.includes(value) ? 'normal' : 'abnormal';
    }

    if (typeof value === 'string') {
        if (value.trim() === '') return 'pending';
        return value.toLowerCase().includes('normal') ? 'normal' : 'pending';
    }

    return 'pending';
}

export function countStatuses(record) {
    let normal = 0, abnormal = 0, pending = 0;
    for (const test of LAB_TESTS) {
        const val = record?.results?.[test.id];
        const status = getStatus(test, val);
        if (status === 'normal') normal++;
        else if (status === 'abnormal') abnormal++;
        else pending++;
    }
    return { normal, abnormal, pending };
}
