import { LAB_TESTS } from '../config/labTests';
import { getStatus } from '../utils/getStatus';
import { LOGO_LEFT_BASE64, LOGO_RIGHT_BASE64 } from '../config/logoBase64';
import { FULL_HEADER_LOGO_BASE64 } from '../config/logoBase64-mugil';
import { SEAL_BASE64, SIGNATURE_BASE64, DR_NABIL_SIGNATURE } from '../config/sealAndSignature';
import { MODULE_FORMS } from '../config/moduleForms';
import { PDFDocument } from 'pdf-lib';

const loadImageUrl = (url) => {
    return new Promise((resolve) => {
        if (!url) return resolve(null);
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            resolve(canvas.toDataURL('image/jpeg'));
        };
        img.onerror = () => resolve(null);
        img.src = url;
    });
};

const getImageDimensions = (base64) => {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = () => resolve({ width: 0, height: 0 });
        img.src = base64;
    });
};

const createLabelImage = (en, ar) => {
    return new Promise((resolve) => {
        if (!ar) return resolve(null);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        const fontSize = 32;
        ctx.font = `normal ${fontSize}px Helvetica, sans-serif`;
        const enText = `${en} / `;
        const enWidth = ctx.measureText(enText).width;

        ctx.font = `bold ${fontSize + 2}px Tahoma, Arial, sans-serif`;
        const arWidth = ctx.measureText(ar).width;

        canvas.width = enWidth + arWidth + 10;
        canvas.height = fontSize * 1.5;

        ctx.fillStyle = '#64748b'; // slate-500
        ctx.textBaseline = 'middle';

        ctx.font = `normal ${fontSize}px Helvetica, sans-serif`;
        ctx.fillText(enText, 0, canvas.height / 2 + 2);

        ctx.font = `bold ${fontSize + 2}px Tahoma, Arial, sans-serif`;
        ctx.direction = 'ltr';
        ctx.fillText(ar, enWidth, canvas.height / 2 + 2);

        resolve({ url: canvas.toDataURL('image/png'), aspect: canvas.width / canvas.height });
    });
};

const createFooterAddressImage = () => {
    return new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        const arText = "س.ت: 4030078373 - جدة 23216 ص.ب 2900 - حي الفيصلية - شارع الامام عبدالعزيز - هاتف: 6975767 012 - فاكس : 6975797 012 - المملكة العربية السعودية";
        const enText = "C.R: 4030078373 - Jeddah 23216 - P.O. 2900 - Al Faisaliya Dist.- Al Imam Abdulaziz St.- Tel : 012 6975767 - Fax: 012 6975797 - KSA";

        const fontSize = 48; // Increased from 36
        
        ctx.font = `normal ${fontSize}px Tahoma, Arial, sans-serif`;
        const arWidth = ctx.measureText(arText).width;
        
        ctx.font = `normal ${fontSize - 2}px Helvetica, sans-serif`;
        const enWidth = ctx.measureText(enText).width;
        
        canvas.width = Math.max(arWidth, enWidth) + 100;
        canvas.height = fontSize * 3.5;
        
        const centerX = canvas.width / 2;
        ctx.fillStyle = '#333333';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        
        ctx.font = `normal ${fontSize}px Tahoma, Arial, sans-serif`;
        ctx.direction = 'rtl';
        ctx.fillText(arText, centerX, fontSize);
        
        ctx.font = `normal ${fontSize - 2}px Helvetica, sans-serif`;
        ctx.direction = 'ltr';
        ctx.fillText(enText, centerX, fontSize * 2.5);
        
        resolve({ url: canvas.toDataURL('image/png'), aspect: canvas.width / canvas.height });
    });
};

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
    const footerImg = await createFooterAddressImage();
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = 210;
    const margin = 14;
    const contentW = pageW - margin * 2;
    let y = 0;

    // ─── Header ───────────────────────────────────────────────────────────────
    let headerHeight = 0;
    
    // Draw Spanning Header Logo
    const headerDims = await getImageDimensions(FULL_HEADER_LOGO_BASE64);
    if (headerDims && headerDims.width > 0) {
        // Spanning the content width
        const imgH = (headerDims.height / headerDims.width) * contentW;
        const imgFormat = FULL_HEADER_LOGO_BASE64.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
        doc.addImage(FULL_HEADER_LOGO_BASE64, imgFormat, margin, 4, contentW, imgH);
        headerHeight = imgH;
    }
    
    if (headerHeight > 0) {
        y = 4 + headerHeight + 5;
    } else {
        y = 10;
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(13, 148, 136);
        doc.text('LIFE CARE MEDICAL CENTER', pageW / 2, y + 5, { align: 'center' });
        y += 12;
    }

    y += 4;
    // Draw thin green double lines
    doc.setDrawColor(13, 148, 136); // teal-600
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageW - margin, y);
    y += 1;
    doc.setLineWidth(0.6);
    doc.line(margin, y, pageW - margin, y);
    y += 3;

    // Yellow box with black border
    doc.setFillColor(255, 255, 0); // vibrant yellow
    doc.setDrawColor(0, 0, 0); // black border
    doc.setLineWidth(0.4);
    doc.rect(margin, y, contentW, 8, 'FD'); // Fill and Draw
    
    doc.setTextColor(30, 30, 30); // black text
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    
    let titleText = 'Summary of Annual Medical Check-up Result';
    if (record.module_type && MODULE_FORMS[record.module_type]) {
         titleText = MODULE_FORMS[record.module_type].title;
    } else {
         if (record.category === 'School/College Student') titleText = 'Summary of Medical Check-up Result - Student';
         else if (record.category === 'Travel Passenger') titleText = 'Summary of Medical Check-up Result - Travel Passenger';
    }
    
    doc.text(titleText, pageW / 2, y + 5.5, { align: 'center' });
    y += 10;

    // ─── Employee Info Block ───────────────────────────────────────────────────
    
    let photoBase64 = null;
    if (record.photoFile || record.photo_url) {
        let apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        apiUrl = apiUrl.replace('/api', '');
        const photoSrc = record.photoFile || `${apiUrl}${record.photo_url}`;
        photoBase64 = await loadImageUrl(photoSrc);
    }

    doc.setTextColor(30, 30, 30);
    doc.setFillColor(248, 250, 252); // slate-50
    doc.roundedRect(margin, y, contentW, 30, 2, 2, 'F');

    const col1 = margin + 4;
    const col2 = margin + contentW / 2 + 4;
    const labelColor = [100, 116, 139]; // slate-500
    const valueColor = [15, 23, 42]; // slate-900

    let infoFields = [];
    if (record.module_type && MODULE_FORMS[record.module_type]) {
        const config = MODULE_FORMS[record.module_type].pdfLabels;
        let fd = record.form_data || {};
        try { fd = typeof fd === 'string' ? JSON.parse(fd) : fd; } catch(e){}
        infoFields = [
            [{ en: config.name.en, ar: config.name.ar }, record.name || '—', { en: 'Date', ar: 'التاريخ' }, record.date || '—'],
            [{ en: config.field1.en, ar: config.field1.ar }, fd[config.field1.key] || '—', { en: 'Age', ar: 'العمر' }, record.age ? `${record.age} years` : '—'],
            [{ en: config.field2.en, ar: config.field2.ar }, fd[config.field2.key] || '—', { en: '—', ar: '' }, '—'],
            [{ en: config.field3.en, ar: config.field3.ar }, fd[config.field3.key] || '—', { en: 'Certificate No.', ar: 'رقم الشهادة' }, record.certificateNumber || '—'],
        ];
    } else {
        infoFields = [
            [{ en: 'Employee Name', ar: 'اسم الموظف' }, record.name || '—', { en: 'Date', ar: 'التاريخ' }, record.date || '—'],
            [{ en: 'Employee\'s Company Name', ar: 'اسم الشركة' }, record.company || '—', { en: 'Age', ar: 'العمر' }, record.age ? `${record.age} years` : '—'],
            [{ en: 'Employee ID', ar: 'رقم الموظف' }, record.badge || '—', { en: 'Nationality', ar: 'الجنسية' }, record.nationality || '—'],
            [{ en: 'Job Description', ar: 'الوظيفة' }, record.jobDescription || '—', { en: 'Certificate No.', ar: 'رقم الشهادة' }, record.certificateNumber || '—'],
        ];
    }

    let infoY = y + 4.5;
    for (const [l1, v1, l2, v2] of infoFields) {
        doc.setFontSize(7);
        doc.setTextColor(...labelColor);
        doc.setFont('helvetica', 'normal');

        // Draw Label 1
        if (l1) {
            const img1 = await createLabelImage(l1.en, l1.ar);
            if (img1) {
                const h = 2.6;
                const w = h * img1.aspect;
                doc.addImage(img1.url, 'PNG', col1, infoY - 1.5, w, h);
            } else {
                doc.text(l1.en, col1, infoY);
            }
        }

        // Draw Label 2
        if (l2) {
            const img2 = await createLabelImage(l2.en, l2.ar);
            if (img2) {
                const h = 2.6;
                const w = h * img2.aspect;
                doc.addImage(img2.url, 'PNG', col2, infoY - 1.5, w, h);
            } else {
                doc.text(l2.en, col2, infoY);
            }
        }

        infoY += 3.5;
        doc.setFontSize(8);
        doc.setTextColor(...valueColor);
        doc.setFont('helvetica', 'bold');
        if (v1) doc.text(v1, col1, infoY);
        if (v2) doc.text(v2, col2, infoY);
        infoY += 3.5;
        infoY += 3.5;
    }

    if (photoBase64) {
        doc.setDrawColor(200, 200, 200);
        doc.rect(margin + contentW - 25, y + 2.5, 22, 25);
        doc.addImage(photoBase64, 'JPEG', margin + contentW - 24, y + 3.5, 20, 23);
    } else {
        doc.setDrawColor(200, 200, 200);
        doc.rect(margin + contentW - 25, y + 2.5, 22, 25);
        doc.setTextColor(150, 150, 150);
        doc.setFontSize(8);
        doc.text('Photo', margin + contentW - 14, y + 15, { align: 'center' });
    }

    y += 33;

    // ─── Results Table ─────────────────────────────────────────────────────────
    const colWidths = [8, 68, 28, 18, 38, 22];
    const colX = [margin];
    for (let i = 0; i < colWidths.length - 1; i++) colX.push(colX[i] + colWidths[i]);
    const headers = ['#', 'Test Name', 'Result', 'Unit', 'Normal Range', 'Status'];

    // Table header
    doc.setFillColor(13, 148, 136);
    doc.rect(margin, y, contentW, 6, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    headers.forEach((h, i) => doc.text(h, colX[i] + 1.5, y + 4.2));
    y += 6;

    let serial = 1;
    let currentGroup = null;
    const rowH = 4.1; // Reduced from 4.3 to gain vertical space

    for (const test of LAB_TESTS) {
        // Group header
        if (test.group && test.group !== currentGroup) {
            currentGroup = test.group;
            doc.setFillColor(204, 251, 241); // teal-100
            doc.rect(margin, y, contentW, 4.1, 'F');
            doc.setTextColor(13, 148, 136);
            doc.setFontSize(6.5);
            doc.setFont('helvetica', 'bold');
            doc.text(currentGroup.toUpperCase(), col1, y + 3.0);
            y += 4.1;
        }

        const val = record?.results?.[test.id] || '';
        let status = getStatus(test, val);
        if (!val && test.normalRange === '') status = 'normal'; // default empty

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
        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.text(String(serial), colX[0] + 1.5, y + 3.2);
        doc.text(test.label, colX[1] + 1.5, y + 3.2);

        doc.setFont('helvetica', 'bold');
        if (val && status === 'normal') doc.setTextColor(22, 163, 74); // green
        if (val && status === 'abnormal') doc.setTextColor(220, 38, 38); // red
        doc.text(val ? String(val).toUpperCase() : '—', colX[2] + 1.5, y + 3.2);
        doc.setTextColor(30, 30, 30); // reset

        doc.setFont('helvetica', 'normal');
        doc.text(test.unit || '—', colX[3] + 1.5, y + 3.2);
        doc.text(test.normalRange || '—', colX[4] + 1.5, y + 3.2);
        doc.setTextColor(r2, g2, b2);
        doc.text(status.charAt(0).toUpperCase() + status.slice(1), colX[5] + 6, y + 3.2);
        doc.setTextColor(30, 30, 30);

        y += rowH;
        serial++;
    }

    y += 2;

    // ─── Comments ──────────────────────────────────────────────────────────────
    if (record.comments) {
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(margin, y, contentW, 6, 2, 2, 'F');
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(71, 85, 105);
        doc.text("Doctor's Comments:", col1, y + 4.0);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 30, 30);
        const strippedComm = record.comments.replace(/\n/g, ' ').substring(0, 100);
        doc.text(strippedComm, col1 + 30, y + 4.0);
        y += 8;
    }

    // ─── Fitness Status Checkboxes ───────────────────────────────────────────
    y += 2;
    const checkY = y + 3;
    const centerX = pageW / 2;
    
    // Fit Checkbox & Label
    const fitLabel = await createLabelImage('FIT', 'لائق');
    doc.setDrawColor(13, 148, 136);
    doc.setLineWidth(0.4);
    doc.rect(centerX - 42, checkY - 3, 5, 5); // Box
    if (!record.fitnessStatus || record.fitnessStatus === 'fit') {
        doc.setLineWidth(0.5);
        doc.line(centerX - 41, checkY - 1, centerX - 40, checkY + 1);
        doc.line(centerX - 40, checkY + 1, centerX - 38, checkY - 2.5);
    }
    if (fitLabel) {
        const h = 3.5;
        const w = h * fitLabel.aspect;
        doc.addImage(fitLabel.url, 'PNG', centerX - 35, checkY - 2.5, w, h);
    }
    
    // Unfit Checkbox & Label
    const unfitLabel = await createLabelImage('UNFIT', 'غير لائق');
    doc.setDrawColor(220, 38, 38);
    doc.setLineWidth(0.4);
    doc.rect(centerX + 12, checkY - 3, 5, 5); // Box
    if (record.fitnessStatus === 'unfit') {
        doc.setLineWidth(0.5);
        doc.line(centerX + 13, checkY - 1, centerX + 14, checkY + 1);
        doc.line(centerX + 14, checkY + 1, centerX + 16, checkY - 2.5);
    }
    if (unfitLabel) {
        const h = 3.5;
        const w = h * unfitLabel.aspect;
        doc.addImage(unfitLabel.url, 'PNG', centerX + 19, checkY - 2.5, w, h);
    }
    
    y += 12;

    // ─── Seal & Signature Fixed At Bottom ──────────────────────────────────────
    // gaining space by lowering footer to 287
    let sigY = Math.max(y + 6, 270); 
    if (sigY > 276) sigY = 276; 
    
    // Draw seal on left side
    try {
        const sealDims = await getImageDimensions(SEAL_BASE64);
        if (sealDims.width > 0) {
            const sealW = 24; // Increased back (from 18)
            const sealH = (sealDims.height / sealDims.width) * sealW;
            const imgFormat = SEAL_BASE64.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
            const sealX = margin + 20;
            const sealDrawY = sigY - sealH + 3; 
            doc.addImage(SEAL_BASE64, imgFormat, sealX, sealDrawY, sealW, sealH);
            
            // Medical Center Stamp Title below seal
            doc.setFontSize(7);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(100, 116, 139);
            doc.text('Medical Center stamp', sealX + sealW / 2, sigY + 3.5, { align: 'center' });
        }
    } catch (e) {}

    // Draw signature on right side
    try {
        const signatureToUse = record.doctorSelection === 'nabil' ? DR_NABIL_SIGNATURE : SIGNATURE_BASE64;
        const sigDims = await getImageDimensions(signatureToUse);
        if (sigDims.width > 0) {
            const sigW = 30; // Increased back (from 22) 
            const sigH = (sigDims.height / sigDims.width) * sigW;
            const imgFormat = signatureToUse.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
            doc.addImage(signatureToUse, imgFormat, pageW - margin - 44, sigY - sigH + 3, sigW, sigH);
        }
    } catch (e) {}

    doc.setDrawColor(203, 213, 225);
    doc.line(pageW - margin - 55, sigY + 3, pageW - margin - 5, sigY + 3);
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.text('Doctor Signature and Stamp', pageW - margin - 30, sigY + 7, { align: 'center' });

    // ─── Footer ────────────────────────────────────────────────────────────────
    const pageCount = doc.internal.getNumberOfPages();
    for (let p = 1; p <= pageCount; p++) {
        doc.setPage(p);
        
        // Lowered footer line to 286
        doc.setDrawColor(67, 96, 156); // Slate blue
        doc.setLineWidth(0.5);
        doc.line(margin, 286, pageW - margin, 286);
        
        // Increased Address Image height to 8.5
        if (footerImg) {
            const fH = 8.5; 
            const fW = fH * footerImg.aspect;
            doc.addImage(footerImg.url, 'PNG', pageW / 2 - fW / 2, 286.5, fW, fH);
        }
        
        doc.setFillColor(34, 153, 84); // Green thick base
        doc.rect(0, 296, pageW, 1, 'F'); // Lowered and very thin at absolute bottom
    }

    const safeName = (record.name || 'Employee').replace(/[^a-zA-Z0-9]/g, '_');
    const outFilename = `MedicalReport_${safeName}_${record.date || 'unknown'}.pdf`;

    try {
        const pdfBytes = doc.output('arraybuffer');
        const mergedPdf = await PDFDocument.load(pdfBytes);
        
        let apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        apiUrl = apiUrl.replace('/api', '');

        let allDocs = [];
        let suppDocs = record.supporting_docs;
        if (typeof suppDocs === 'string') {
            try { suppDocs = JSON.parse(suppDocs); } catch(e) {}
        }
        if (typeof suppDocs === 'string') {
            try { suppDocs = JSON.parse(suppDocs); } catch(e) {}
        }

        if (Array.isArray(suppDocs) && suppDocs.length > 0) {
            allDocs = [...allDocs, ...suppDocs.map(url => `${apiUrl}${url}`)];
        }
        if (record.documentFiles && record.documentFiles.length > 0) {
            allDocs = [...allDocs, ...record.documentFiles];
        }

        if (allDocs.length > 0) {
            for (const docUrl of allDocs) {
                try {
                    const res = await fetch(docUrl);
                    const contentType = res.headers.get('content-type');
                    const ab = await res.arrayBuffer();
                    
                    if (contentType === 'application/pdf' || docUrl.endsWith('.pdf')) {
                        const embeddedPdf = await PDFDocument.load(ab);
                        const copiedPages = await mergedPdf.copyPages(embeddedPdf, embeddedPdf.getPageIndices());
                        copiedPages.forEach(p => mergedPdf.addPage(p));
                    } else if (contentType && contentType.startsWith('image/')) {
                        // Attempt JPEG then PNG
                        let img;
                        try { img = await mergedPdf.embedJpg(ab); } 
                        catch (e) { img = await mergedPdf.embedPng(ab).catch(() => null); }
                        
                        if (img) {
                            const page = mergedPdf.addPage();
                            const { width, height } = page.getSize();
                            const scaledImg = img.scaleToFit(width - 40, height - 40);
                            page.drawImage(img, {
                                x: page.getWidth() / 2 - scaledImg.width / 2,
                                y: page.getHeight() / 2 - scaledImg.height / 2,
                                width: scaledImg.width,
                                height: scaledImg.height,
                            });
                        }
                    }
                } catch (e) {
                    console.error("Failed to merge document:", docUrl, e);
                }
            }
        }
        
        const finalPdfBytes = await mergedPdf.save();
        const blob = new Blob([finalPdfBytes], { type: 'application/pdf' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = outFilename;
        link.click();
    } catch(err) {
        console.error("Error with pdf-lib merging, downloading raw jsPDF:", err);
        doc.save(outFilename);
    }
}
