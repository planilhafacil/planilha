// imprime onde começa cada parte do roteiro
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/covis.html', 'utf8');
let ini = 0;
for (const m of src.matchAll(/^seg\(\{ (?:id: '(\w+)', )?(?:fim: true, )?dur: ([\d.]+).*?(?:tit: '([^']+)')?/gm)) { console.log(ini.toFixed(2), m[1] || 'fim', m[3] || ''); ini += +m[2]; }
