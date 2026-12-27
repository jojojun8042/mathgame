// index.html 안의 규칙 코드만 꺼내서 테스트한다 (화면 코드는 필요 없음)
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const code = html.match(/<script id="rules">([\s\S]*?)<\/script>/)[1];
const names = ['josa','checkSentence','sentenceText','sentenceStats','pathOffset','ROOM','newPlayer','stepPlayer','newBullet','stepBullet','hitTargets','newDummies','stickAngle','turnBack'];
module.exports = vm.runInThisContext(`(()=>{${code}\nreturn {${names.map(n => `${n}: typeof ${n} === 'undefined' ? undefined : ${n}`)}}})()`);
