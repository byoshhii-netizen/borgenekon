/* Mikrofonu 16 kHz tek kanala indirir, 60 ms'lik parçalarla yollar. */
class Mikrofon extends AudioWorkletProcessor {
  constructor() { super(); this.o = sampleRate / 16000; this.p = 0; this.son = 0; this.b = new Int16Array(960); this.n = 0; this.y = 0; }
  process(g) {
    const s = g[0]?.[0]; if (!s) return true; for (let i = 0; i < s.length; i++) { this.y += (s[i] - this.y) * 0.62; /* katlanmayı kesen yumuşatma */ this.p += 1; if (this.p >= this.o) { this.p -= this.o; const u = 1 - this.p, v = this.son + (this.y - this.son) * u; this.b[this.n++] = Math.max(-32767, Math.min(32767, v * 32767)); if (this.n === 960) { this.port.postMessage(this.b.slice()); this.n = 0; } } this.son = this.y; } return true;
  }
}
registerProcessor('mikrofon', Mikrofon);
