const fs = require('fs');
const path = require('path');

const sealPath = 'C:\\Users\\mugi1\\.gemini\\antigravity\\brain\\71d9d8cc-0934-481d-960f-31cb9ee6fa35\\media__1773199829095.png'; // First image from user upload (assume seal)
const sigPath = 'C:\\Users\\mugi1\\.gemini\\antigravity\\brain\\71d9d8cc-0934-481d-960f-31cb9ee6fa35\\media__1773199845891.png'; // Second image from user upload (assume signature)
const outFile = path.join(__dirname, 'sealAndSignature.js');

try {
    const sealData = fs.readFileSync(sealPath);
    const sealBase64 = `data:image/png;base64,${sealData.toString('base64')}`;

    const sigData = fs.readFileSync(sigPath);
    const sigBase64 = `data:image/png;base64,${sigData.toString('base64')}`;

    const content = `// Auto-generated from user uploads
export const SEAL_BASE64 = "${sealBase64}";
export const SIGNATURE_BASE64 = "${sigBase64}";
`;

    fs.writeFileSync(outFile, content);
    console.log('Successfully wrote to sealAndSignature.js');
} catch (e) {
    console.error('Error:', e);
}
