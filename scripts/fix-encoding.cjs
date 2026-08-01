const fs = require('fs');
const path = require('path');

// Comprehensive corrupted pattern -> correct replacement map
// Each entry: [corrupted string, correct replacement]
const replacements = [
  // Em-dash — (U+2014)
  ['\uFFFD\u20AC\u201C', '\u2014'],
  ['\uFFFD\u20AC\u201D', '\u2014'],
  
  // Right single quote ' (U+2019)
  ['\uFFFD\u20AC\u2122', '\u2019'],
  
  // Right arrow → (U+2192)
  ['\uFFFD\u2020\u2019', '\u2192'],
  
  // Box drawing ━ (U+2501) used in comments
  ['\uFFFD\u201D\u20AC', '\u2501'],
  
  // Infinity ∞ (U+221E)
  ['\uFFFD\u02C6\u017E', '\u221E'],
  
  // Ú (U+00DA) - corrupted accented capital U  
  ['\uFFFD\u0161', '\u00DA'],
  
  // ≈ (U+2248) approx equal
  ['\uFFFD\u2030\u02C6', '\u2248'],
  
  // •••• dots pattern for masking (U+2022)
  ['\uFFFD\u20AC\uFFFD\u20AC\uFFFD\u20AC\uFFFD\u20AC', '\u2022\u2022\u2022\u2022'],
  ['\uFFFD\u20AC\uFFFD', '\u2022'],

  // 4-byte emoji patterns (most common ones in the project)
  // Pattern: \uFFFD + 2-3 latin chars that are the middle bytes re-interpreted
  
  // 💡 U+1F4A1 lightbulb
  ['\uFFFD\u0178\u2019\uFFFD', '\u{1F4A1}'],
  
  // 📊 U+1F4CA bar chart  
  ['\uFFFD\u0178\u201C\u0160', '\u{1F4CA}'],
  
  // 📦 U+1F4E6 package
  ['\uFFFD\u0178\u201C\u0178', '\u{1F4E6}'],
  
  // 📎 U+1F4CE paperclip
  ['\uFFFD\u0178\u201C\u017D', '\u{1F4CE}'],
  
  // 📁 U+1F4C1 folder
  ['\uFFFD\u0178\u201C\u201A', '\u{1F4C1}'],
  
  // 🔒 U+1F512 lock
  ['\uFFFD\u0178\u201C\u2019', '\u{1F512}'],
  
  // 🔑 U+1F511 key
  ['\uFFFD\u0178\u201C\u2018', '\u{1F511}'],

  // 📋 U+1F4CB clipboard
  ['\uFFFD\u0178\u201C\u2039', '\u{1F4CB}'],
  
  // 📝 U+1F4DD memo
  ['\uFFFD\u0178\u201C\uFFFD', '\u{1F4DD}'],

  // 🏷️ U+1F3F7 label
  ['\uFFFD\u0178\uFFFD\uFFFD\uFE0F', '\u{1F3F7}\uFE0F'],
  ['\uFFFD\u0178\uFFFD\uFFFD', '\u{1F3F7}'],
  
  // ⚠️ U+26A0 warning
  ['\uFFFD\u0161\uFFFD\uFE0F', '\u26A0\uFE0F'],
  
  // ✈️ U+2708 airplane
  ['\uFFFD\u0153\u02C6\uFE0F', '\u2708\uFE0F'],
  
  // 🛡️ U+1F6E1 shield
  ['\uFFFD\u0178\u203A\uFFFD\uFE0F', '\u{1F6E1}\uFE0F'],
  ['\uFFFD\u0178\u203A\uFFFD', '\u{1F6E1}'],
  
  // 🐷 U+1F437 pig
  ['\uFFFD\u0178\uFFFD\u0160', '\u{1F437}'],

  // 🎯 U+1F3AF target/bullseye
  ['\uFFFD\u0178\uFFFD\u00AF', '\u{1F3AF}'],

  // 🏆 U+1F3C6 trophy
  ['\uFFFD\u0178\uFFFD\u2020', '\u{1F3C6}'],

  // 🔥 U+1F525 fire
  ['\uFFFD\u0178\u201D\u00A5', '\u{1F525}'],

  // 🚀 U+1F680 rocket
  ['\uFFFD\u0178\u0161\u20AC', '\u{1F680}'],
  
  // 💰 U+1F4B0 money bag
  ['\uFFFD\u0178\u2019\u00B0', '\u{1F4B0}'],
  
  // 💳 U+1F4B3 credit card
  ['\uFFFD\u0178\u2019\u00B3', '\u{1F4B3}'],
  
  // 📈 U+1F4C8 chart increasing
  ['\uFFFD\u0178\u201C\u02C6', '\u{1F4C8}'],
  
  // 📉 U+1F4C9 chart decreasing
  ['\uFFFD\u0178\u201C\u2030', '\u{1F4C9}'],
  
  // 🔔 U+1F514 bell
  ['\uFFFD\u0178\u201C\u201D', '\u{1F514}'],
  
  // 🗓 U+1F5D3 calendar
  ['\uFFFD\u0178\u0178\u201C', '\u{1F5D3}'],
  
  // ✅ U+2705 check mark
  ['\uFFFD\u0153\u2026', '\u2705'],
  
  // ❌ U+274C cross mark
  ['\uFFFD\u0153\u0152', '\u274C'],

  // 🧮 U+1F9EE abacus
  ['\uFFFD\u0178\u00A7\u00AE', '\u{1F9EE}'],
  
  // 🧾 U+1F9FE receipt
  ['\uFFFD\u0178\u00A7\u00BE', '\u{1F9FE}'],
  
  // 🎨 U+1F3A8 palette
  ['\uFFFD\u0178\uFFFD\u00A8', '\u{1F3A8}'],
  
  // ⚡ U+26A1 lightning
  ['\uFFFD\u0161\uFFFD', '\u26A1'],
  
  // 🔄 U+1F504 arrows counterclockwise
  ['\uFFFD\u0178\u201C\u201E', '\u{1F504}'],

  // 📌 U+1F4CC pushpin
  ['\uFFFD\u0178\u201C\u0152', '\u{1F4CC}'],

  // 💬 U+1F4AC speech balloon
  ['\uFFFD\u0178\u2019\u00AC', '\u{1F4AC}'],
  
  // 🌍 U+1F30D globe
  ['\uFFFD\u0178\u0152\uFFFD', '\u{1F30D}'],

  // 🤖 U+1F916 robot
  ['\uFFFD\u0178\u00A4\u2013', '\u{1F916}'],
  
  // 📱 U+1F4F1 mobile phone
  ['\uFFFD\u0178\u201C\u00B1', '\u{1F4F1}'],
  
  // 🖥 U+1F5A5 desktop computer
  ['\uFFFD\u0178\u0178\u00A5', '\u{1F5A5}'],

  // 🔗 U+1F517 link
  ['\uFFFD\u0178\u201C\u2014', '\u{1F517}'],

  // 📤 U+1F4E4 outbox
  ['\uFFFD\u0178\u201C\u00A4', '\u{1F4E4}'],
  
  // 📥 U+1F4E5 inbox
  ['\uFFFD\u0178\u201C\u00A5', '\u{1F4E5}'],
  
  // 🔍 U+1F50D magnifying glass
  ['\uFFFD\u0178\u201C\uFFFD', '\u{1F50D}'],

  // 💸 U+1F4B8 money with wings
  ['\uFFFD\u0178\u2019\u00B8', '\u{1F4B8}'],
  
  // ✨ U+2728 sparkles
  ['\uFFFD\u0153\u00A8', '\u2728'],
  
  // 🎉 U+1F389 party popper
  ['\uFFFD\u0178\uFFFD\u2030', '\u{1F389}'],
  
  // 🗑 U+1F5D1 wastebasket
  ['\uFFFD\u0178\u0178\u2018', '\u{1F5D1}'],
  
  // 🔧 U+1F527 wrench
  ['\uFFFD\u0178\u201C\u00A7', '\u{1F527}'],
  
  // ⏰ U+23F0 alarm clock
  ['\uFFFD\u0178\u00B0', '\u23F0'],

  // 🗂 U+1F5C2 dividers
  ['\uFFFD\u0178\u0178\u201A', '\u{1F5C2}'],

  // 📄 U+1F4C4 page facing up
  ['\uFFFD\u0178\u201C\u201E', '\u{1F4C4}'],

  // ▾ dropdown arrow (U+25BE) 
  ['\uFFFD\u2013\uFFFD', '\u25BE'],

  // ✓ check mark (U+2713)
  ['\uFFFD\u0153\u201C', '\u2713'],

  // ↑ up arrow (U+2191) 
  ['\uFFFD\u2020\u2018', '\u2191'],
  // ↓ down arrow (U+2193)
  ['\uFFFD\u2020\u201C', '\u2193'],

  // ƒ (U+0192) - keep as-is, likely part of "ÃO" encoding
  ['\uFFFD\u0192', '\u00E3'],
  
  // 🎪 U+1F3AA circus tent (used as event icon)
  ['\uFFFD\u0178\uFFFD\u2013\uFE0F', '\u{1F3AA}\uFE0F'],
  ['\uFFFD\u0178\uFFFD\u2013', '\u{1F3AA}'],

  // 📅 U+1F4C5 calendar
  ['\uFFFD\u0178\u201C\u2026', '\u{1F4C5}'],

  // 🛒 U+1F6D2 shopping cart
  ['\uFFFD\u0178\u203A\u2019', '\u{1F6D2}'],
  
  // 🔐 U+1F510 closed lock with key
  ['\uFFFD\u0178\u201C\u2018', '\u{1F510}'],

  // 💵 U+1F4B5 dollar
  ['\uFFFD\u0178\u2019\u00B5', '\u{1F4B5}'],

  // 🏠 U+1F3E0 house
  ['\uFFFD\u0178\uFFFD\u00A0', '\u{1F3E0}'],

  // 📐 U+1F4D0 triangular ruler
  ['\uFFFD\u0178\u201C\u2018', '\u{1F4D0}'],

  // 💎 U+1F48E gem stone
  ['\uFFFD\u0178\u2019\u017D', '\u{1F48E}'],

  // 🧩 U+1F9E9 puzzle piece
  ['\uFFFD\u0178\u00A7\u00A9', '\u{1F9E9}'],

  // 📊 variant 
  ['\uFFFD\u0178\u201C\u0161', '\u{1F4CA}'],

  // 🔒 variant
  ['\uFFFD\u0178\u201D\u2019', '\u{1F512}'],
  
  // 🔓 unlocked
  ['\uFFFD\u0178\u201D\uFFFD', '\u{1F513}'],

  // ⚙️ gear (U+2699)
  ['\uFFFD\u0161\u2122\uFE0F', '\u2699\uFE0F'],
  ['\uFFFD\u0161\u2122', '\u2699'],

  // ⏱ stopwatch (U+23F1)
  ['\uFFFD\u0178\u00B1', '\u23F1'],

  // Remaining U+201A+FFFD pattern (likely ê or similar)
  ['\uFFFD\u201A\uFFFD', '\u00EA'],

  // 🔢 input numbers
  ['\uFFFD\u0178\u201C\u00A2', '\u{1F522}'],

  // ✏ pencil (U+270F)
  ['\uFFFD\u0153\u0178', '\u270F'],

  // 📜 scroll
  ['\uFFFD\u0178\u201C\u0153', '\u{1F4DC}'],

  // 🌐 globe with meridians
  ['\uFFFD\u0178\u0152\u0178', '\u{1F310}'],

  // 💻 laptop  
  ['\uFFFD\u0178\u2019\u00BB', '\u{1F4BB}'],

  // Catch-all: remaining U+FFFD followed by U+2022+FFFD patterns (comment decorators)
  // These are typically ━━━ box drawing lines in comments - replace entire run
];

function walkDir(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      if (!['node_modules', '.git', 'dist'].includes(file)) {
        results = results.concat(walkDir(filePath));
      }
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(filePath);
    }
  });
  return results;
}

const srcDir = path.join(__dirname, '..', 'src');
const files = walkDir(srcDir);
let totalFixed = 0;
let totalReplacements = 0;

files.forEach(filePath => {
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;
  
  // Sort replacements by length (longest first) to avoid partial matches
  const sorted = [...replacements].sort((a, b) => b[0].length - a[0].length);
  
  sorted.forEach(([pattern, replacement]) => {
    while (content.includes(pattern)) {
      content = content.replace(pattern, replacement);
      totalReplacements++;
    }
  });
  
  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    totalFixed++;
    const relPath = path.relative(path.join(__dirname, '..'), filePath);
    console.log('Fixed: ' + relPath);
  }
});

console.log('\nSummary: ' + totalFixed + ' files fixed, ' + totalReplacements + ' replacements made');

// Report remaining
let remaining = 0;
files.forEach(filePath => {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  let fileHasIssues = false;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('\uFFFD')) {
      if (!fileHasIssues) {
        const relPath = path.relative(path.join(__dirname, '..'), filePath);
        console.log('\nStill corrupted: ' + relPath);
        fileHasIssues = true;
      }
      const idx = lines[i].indexOf('\uFFFD');
      const start = Math.max(0, idx - 2);
      const end = Math.min(lines[i].length, idx + 12);
      const ctx = lines[i].substring(start, end);
      const codes = [...ctx].map(ch => 'U+' + ch.codePointAt(0).toString(16).padStart(4, '0')).join(' ');
      console.log('  Line ' + (i+1) + ': ' + codes);
      remaining++;
    }
  }
});

if (remaining > 0) {
  console.log('\n' + remaining + ' lines still have issues');
} else {
  console.log('\nAll corrupted characters fixed!');
}
