// 파일을 나누면 서로 같은 이름을 쓸 수 있어요. 순서대로 이어 붙여서 이름이 겹치지 않는지 봐요
const test = require('node:test'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
test('모든 파일을 함께 불러도 이름이 겹치지 않는다', () => {
  const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  new vm.Script(files.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n'));
});
