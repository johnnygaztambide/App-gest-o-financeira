const fs = require('fs');

// Analyze a file for remaining corrupted characters and dump their code points
const filePath = process.argv[2] || 'src/features/planning/ReservesPage.tsx';
const content = fs.readFileSync(filePath, 'utf8');
const lines = content.split('\n');

for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('\uFFFD')) {
    const idx = lines[i].indexOf('\uFFFD');
    const start = Math.max(0, idx - 3);
    const end = Math.min(lines[i].length, idx + 15);
    const ctx = lines[i].substring(start, end);
    const codes = [...ctx].map(ch => 'U+' + ch.codePointAt(0).toString(16).padStart(4, '0')).join(' ');
    console.log('Line ' + (i + 1) + ': ' + codes);
    console.log('  Raw: ' + JSON.stringify(ctx));
  }
}
