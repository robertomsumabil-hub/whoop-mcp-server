registerProcessor('deck', class extends AudioWorkletProcessor {
  constructor() { super(); this.core = new DeckCore(sampleRate); this.k = 0; this.port.onmessage = e => { this.core.msg(e.data); this.k = 0; }; }
  process(_, [out]) { this.core.render(out[0], out[1] || out[0], out[0].length, currentFrame); if (this.k++ % 3 === 0) this.port.postMessage({ ...this.core.state(), frame: currentFrame + out[0].length }); return true; }
});
