// js/rules.js의 규칙만 꺼내서 테스트해요 (화면은 필요 없어요)
const fs = require('fs'), vm = require('vm'), path = require('path');
const file = path.join(__dirname, '../js/rules.js');
const code = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
const names = ['josa','conjugate','clause','sentence','checkSentence','sentenceText','sentenceWords','swapCard','hurtHero','sentenceStats','endingTimes','CARDS','START_CARDS','UNLOCKS','ROOMS','PRACTICE','newHero','stepHero','newVolley','stepBullet','bulletSpot','newEnemy','stepEnemies','strike','moveShots','curveHeight','underCurve','offerCards','openCards','stickMoves','helpAim','buttonSpots','playPoint'];
module.exports = vm.runInThisContext(`(()=>{${code}\nreturn {${names.map(n => `${n}: typeof ${n} === 'undefined' ? undefined : ${n}`)}}})()`);
