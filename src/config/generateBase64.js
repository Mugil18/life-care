const fs = require('fs');
const path = require('path');

const sealPath = 'C:\\Users\\mugi1\\.gemini\\antigravity\\brain\\3939ba2c-e50e-44d3-b159-1846028142d0\\media__1773383152636.png';
const sigPath = 'C:\\Users\\mugi1\\.gemini\\antigravity\\brain\\3939ba2c-e50e-44d3-b159-1846028142d0\\media__1773382967485.png';
const outFile = path.join(__dirname, 'sealAndSignature.js');

try {
    const sealData = fs.readFileSync(sealPath);
    const sealBase64 = `data:image/png;base64,${sealData.toString('base64')}`;

    const sigData = fs.readFileSync(sigPath);
    const sigBase64 = `data:image/png;base64,${sigData.toString('base64')}`;

    const content = `// Auto-generated from user uploads
export const SEAL_BASE64 = "${sealBase64}";
export const SIGNATURE_BASE64 = "${sigBase64}";
export const DR_NABIL_SIGNATURE = "${sigBase64}";
`;

    fs.writeFileSync(outFile, content);
    console.log('Successfully wrote to sealAndSignature.js');
} catch (e) {
    console.error('Error:', e);
}
