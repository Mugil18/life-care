// src/config/moduleForms.js

export const MODULE_FORMS = {
    school: {
        title: 'School Student Medical Checker',
        fields: [
            { name: 'student_name', label: 'Student Name', type: 'text', required: true },
            { name: 'school_name', label: 'School Name', type: 'text', required: true },
            { name: 'class', label: 'Class / Grade', type: 'text', required: true },
            { name: 'parent_name', label: 'Parent Name', type: 'text', required: true }
        ],
        pdfLabels: {
            name: { en: 'Student Name', ar: 'اسم الطالب' },
            field1: { key: 'school_name', en: 'School Name', ar: 'اسم المدرسة' },
            field2: { key: 'class', en: 'Class', ar: 'الفصل' },
            field3: { key: 'parent_name', en: 'Parent Name', ar: 'اسم ولي الأمر' }
        }
    },
    college: {
        title: 'College Student Medical Checker',
        fields: [
            { name: 'student_name', label: 'Student Name', type: 'text', required: true },
            { name: 'college_name', label: 'College Name', type: 'text', required: true },
            { name: 'department', label: 'Department / Major', type: 'text', required: true },
            { name: 'year', label: 'Year of Study', type: 'text', required: true }
        ],
        pdfLabels: {
            name: { en: 'Student Name', ar: 'اسم الطالب' },
            field1: { key: 'college_name', en: 'College Name', ar: 'اسم الكلية' },
            field2: { key: 'department', en: 'Department', ar: 'القسم' },
            field3: { key: 'year', en: 'Year', ar: 'السنة' }
        }
    },
    travel: {
        title: 'Travel Passenger Medical Checker',
        fields: [
            { name: 'passenger_name', label: 'Passenger Name', type: 'text', required: true },
            { name: 'passport_number', label: 'Passport Number', type: 'text', required: true },
            { name: 'travel_country', label: 'Travel Country', type: 'text', required: true },
            { name: 'visa_type', label: 'Visa Type', type: 'text', required: true }
        ],
        pdfLabels: {
            name: { en: 'Passenger Name', ar: 'اسم المسافر' },
            field1: { key: 'passport_number', en: 'Passport Number', ar: 'رقم الجواز' },
            field2: { key: 'travel_country', en: 'Travel Country', ar: 'بلد السفر' },
            field3: { key: 'visa_type', en: 'Visa Type', ar: 'نوع التأشيرة' }
        }
    }
};
