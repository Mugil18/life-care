import fs from 'fs';
const base64 = fs.readFileSync('public/logo.jpeg').toString('base64');
fs.writeFileSync('src/config/logoBase64.js', "export const LOGO_BASE64 = 'data:image/jpeg;base64," + base64 + "';\n");
console.log("Done");
