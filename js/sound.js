/* ================================================================
   소리: 녹음 파일 없이, 연필과 분필 소리를 코드로 만들어요.
   ================================================================ */
let audio = null, noise = null, muted = false;

// 브라우저는 처음 누르기 전에는 소리를 못 내요. 그래서 버튼을 누를 때 준비해요
function readySound() {
  if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  audio = new Audio();
  noise = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
}
// 지지직 소리에서 원하는 높이만 남기면 연필, 종이, 분필 소리가 돼요
const scratches = { shoot: [2600, .05, .10], hit: [900, .09, .30], burst: [260, .28, .55], page: [1700, .24, .20], chalk: [3600, .14, .12], calm: [1200, .18, .14] };
const tones = { block: [[190, .06]], hurt: [[200, .09], [130, .14]], clear: [[660, .11], [880, .20]], swap: [[520, .05]], flip: [[300, .1], [450, .1], [300, .14]], win: [[523, .12], [659, .12], [784, .12], [1047, .3]] };

function sound(name) {
  if (!audio || muted) return;
  const now = audio.currentTime, gain = (level, at, time) => { const g = audio.createGain(); g.gain.setValueAtTime(level, at); g.gain.exponentialRampToValueAtTime(.001, at + time); g.connect(audio.destination); return g; };
  if (scratches[name]) {
    const [pitch, time, level] = scratches[name], source = audio.createBufferSource(), filter = audio.createBiquadFilter();
    source.buffer = noise; filter.type = 'bandpass'; filter.frequency.value = pitch * (.9 + Math.random() * .2);
    source.connect(filter).connect(gain(level, now, time)); source.start(now, Math.random() * .2, time);
  }
  let at = now;
  for (const [pitch, time] of tones[name] || []) {
    const o = audio.createOscillator(); o.type = 'triangle'; o.frequency.value = pitch; o.connect(gain(.14, at, time)); o.start(at); o.stop(at + time); at += time * .9;
  }
}
