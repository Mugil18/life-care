// src/components/PDFGenerator.js
import { LAB_TESTS } from '../config/labTests';
import { getStatus } from '../utils/getStatus';

function loadJsPDF() {
    return new Promise((resolve, reject) => {
        if (window.jspdf?.jsPDF) { resolve(window.jspdf.jsPDF); return; }
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script.onload = () => resolve(window.jspdf.jsPDF);
        script.onerror = () => reject(new Error('Failed to load jsPDF'));
        document.head.appendChild(script);
    });
}

export async function generatePDF(record) {
    const jsPDF = await loadJsPDF();
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = 210;
    const margin = 14;
    const contentW = pageW - margin * 2;
    let y = 0;

    // ─── Header ───────────────────────────────────────────────────────────────
    doc.setFillColor(13, 148, 136); // teal-600
    doc.rect(0, 0, pageW, 32, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('LIFE CARE MEDICAL CENTER', pageW / 2, 11, { align: 'center' });
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('Summary of Annual Medical Check-up Result', pageW / 2, 18, { align: 'center' });
    doc.text('Jeddah, Kingdom of Saudi Arabia', pageW / 2, 24, { align: 'center' });
    y = 38;

    // ─── Employee Info Block ───────────────────────────────────────────────────
    doc.setTextColor(30, 30, 30);
    doc.setFillColor(248, 250, 252); // slate-50
    doc.roundedRect(margin, y, contentW, 30, 2, 2, 'F');

    const col1 = margin + 4;
    const col2 = margin + contentW / 2 + 4;
    const labelColor = [100, 116, 139]; // slate-500
    const valueColor = [15, 23, 42]; // slate-900

    const infoFields = [
        ['Employee Name', record.name || '—', 'Date', record.date || '—'],
        ['Badge No.', record.badge || '—', 'Age', record.age ? `${record.age} years` : '—'],
        ['Job Description', record.jobDescription || '—', 'Nationality', record.nationality || '—'],
    ];

    let infoY = y + 8;
    for (const [l1, v1, l2, v2] of infoFields) {
        doc.setFontSize(7);
        doc.setTextColor(...labelColor);
        doc.setFont('helvetica', 'normal');
        doc.text(l1, col1, infoY);
        doc.text(l2, col2, infoY);
        infoY += 4;
        doc.setFontSize(9);
        doc.setTextColor(...valueColor);
        doc.setFont('helvetica', 'bold');
        doc.text(v1, col1, infoY);
        doc.text(v2, col2, infoY);
        infoY += 5;
    }
    y += 36;

    // ─── Results Table ─────────────────────────────────────────────────────────
    const colWidths = [8, 68, 28, 18, 38, 22];
    const colX = [margin];
    for (let i = 0; i < colWidths.length - 1; i++) colX.push(colX[i] + colWidths[i]);
    const headers = ['#', 'Test Name', 'Result', 'Unit', 'Normal Range', 'Status'];

    // Table header
    doc.setFillColor(13, 148, 136);
    doc.rect(margin, y, contentW, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    headers.forEach((h, i) => doc.text(h, colX[i] + 1.5, y + 5));
    y += 7;

    let serial = 1;
    let currentGroup = null;
    const rowH = 6.5;

    for (const test of LAB_TESTS) {
        // Page break check
        if (y + rowH > 270) {
            doc.addPage();
            y = 14;
            doc.setFillColor(13, 148, 136);
            doc.rect(margin, y, contentW, 7, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(7.5);
            doc.setFont('helvetica', 'bold');
            headers.forEach((h, i) => doc.text(h, colX[i] + 1.5, y + 5));
            y += 7;
        }

        // Group header
        if (test.group && test.group !== currentGroup) {
            currentGroup = test.group;
            doc.setFillColor(204, 251, 241); // teal-100
            doc.rect(margin, y, contentW, 5.5, 'F');
            doc.setTextColor(13, 148, 136);
            doc.setFontSize(7);
            doc.setFont('helvetica', 'bold');
            doc.text(currentGroup.toUpperCase(), col1, y + 3.8);
            y += 5.5;
        }

        const val = record?.results?.[test.id] || '';
        const status = getStatus(test, val);
        const isAlt = serial % 2 === 0;

        doc.setFillColor(isAlt ? 248 : 255, isAlt ? 250 : 255, isAlt ? 252 : 255);
        doc.rect(margin, y, contentW, rowH, 'F');

        // Row border
        doc.setDrawColor(226, 232, 240);
        doc.line(margin, y + rowH, margin + contentW, y + rowH);

        // Status color dot
        const statusColors = {
            normal: [22, 163, 74],
            abnormal: [220, 38, 38],
            pending: [148, 163, 184],
        };
        const [r2, g2, b2] = statusColors[status];
        doc.setFillColor(r2, g2, b2);
        doc.circle(colX[5] + 3, y + rowH / 2, 1.5, 'F');

        doc.setTextColor(30, 30, 30);
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'normal');
        doc.text(String(serial), colX[0] + 1.5, y + 4.5);
        doc.text(test.label, colX[1] + 1.5, y + 4.5);
        doc.setFont('helvetica', 'bold');
        doc.text(val || '—', colX[2] + 1.5, y + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.text(test.unit || '—', colX[3] + 1.5, y + 4.5);
        doc.text(test.normalRange || '—', colX[4] + 1.5, y + 4.5);
        doc.setTextColor(r2, g2, b2);
        doc.text(status.charAt(0).toUpperCase() + status.slice(1), colX[5] + 6, y + 4.5);
        doc.setTextColor(30, 30, 30);

        y += rowH;
        serial++;
    }

    y += 6;

    // ─── Comments ──────────────────────────────────────────────────────────────
    if (record.comments) {
        if (y + 20 > 275) { doc.addPage(); y = 14; }
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(margin, y, contentW, 18, 2, 2, 'F');
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(71, 85, 105);
        doc.text("Doctor's Comments / Recommendation:", col1, y + 6);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(30, 30, 30);
        const lines = doc.splitTextToSize(record.comments, contentW - 8);
        doc.text(lines.slice(0, 2), col1, y + 12);
        y += 22;
    }

    // ─── Signature ─────────────────────────────────────────────────────────────
    if (y + 20 > 275) { doc.addPage(); y = 14; }
    y += 4;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y + 12, margin + 55, y + 12);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.text('Company Doctor Signature', margin, y + 17);

    // ─── Footer ────────────────────────────────────────────────────────────────
    const pageCount = doc.internal.getNumberOfPages();
    for (let p = 1; p <= pageCount; p++) {
        doc.setPage(p);
        doc.setFillColor(13, 148, 136);
        doc.rect(0, 287, 210, 10, 'F');
        doc.setFontSize(7);
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'normal');
        doc.text('We Care Your Life · Managed by ENOQUE Al Arabia', pageW / 2, 293, { align: 'center' });
        doc.text(`Page ${p} of ${pageCount}`, pageW - margin, 293, { align: 'right' });
    }

    const safeName = (record.name || 'Employee').replace(/[^a-zA-Z0-9]/g, '_');
    doc.save(`MedicalReport_${safeName}_${record.date || 'unknown'}.pdf`);
}
