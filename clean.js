const fs = require('fs');
const path = 'src/theme/presets.ts';
let code = fs.readFileSync(path, 'utf8');
code = code.replace(/\/\/ ============================================================\n\/\/ ============================================================\n/g, '');
fs.writeFileSync(path, code);
