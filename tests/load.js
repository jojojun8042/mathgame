// 화면이 필요 없는 규칙 파일들만 이어 붙여서 테스트해요
const fs = require('fs'), vm = require('vm'), path = require('path');
const files = ['grammar', 'rules', 'boss', 'places'].map(f => path.join(__dirname, `../js/${f}.js`)).filter(f => fs.existsSync(f));
const code = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
const names = [...new Set([...code.matchAll(/^(?:const|let|function) ([\p{L}_$][\p{L}\p{N}_$]*)/gmu)].map(m => m[1]))];
module.exports = vm.runInThisContext(`(()=>{${code}\nreturn {${names.join(',')}}})()`);
