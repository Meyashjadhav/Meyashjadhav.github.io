/**
 * Zero-dependency Web Audio API carrier synthesizer.
 * Generates:
 *  - Soft detuned harmonic drone (deep-space carrier feel)
 *  - Filtered static hiss layer (radio noise floor)
 *  - Short FM tuning sweep + chime when switching stations
 *  - Subtle click/tick for UI feedback
 *  - Real-time waveform/FFT data for the footer oscilloscope canvas
 */

export class SignalAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.analyser = null;
    this.noiseGain = null;
    this.droneOscA = null;
    this.droneOscB = null;
    this.enabled = false;
    this.samples = new Uint8Array(128);
  }

  _ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.0001;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;

    master.connect(analyser);
    analyser.connect(ctx.destination);

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.value = 260;

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.06;

    const oscA = ctx.createOscillator();
    oscA.type = "sine";
    oscA.frequency.value = 73.42;

    const oscB = ctx.createOscillator();
    oscB.type = "triangle";
    oscB.frequency.value = 110.2;

    oscA.connect(droneFilter);
    oscB.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(master);

    const bufLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 2.8;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.value = 1480;
    bandpass.Q.value = 0.9;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.028;

    noiseSrc.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(master);

    oscA.start();
    oscB.start();
    noiseSrc.start();

    this.ctx = ctx;
    this.master = master;
    this.analyser = analyser;
    this.noiseGain = noiseGain;
    this.droneOscA = oscA;
    this.droneOscB = oscB;
    this.samples = new Uint8Array(analyser.frequencyBinCount);
    return true;
  }

  async toggle() {
    if (!this._ensureContext()) return false;
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.enabled ? 0.5 : 0.0001, now, 0.14);
    if (this.enabled) {
      this.playTune(0);
    }
    return this.enabled;
  }

  playTune(stationIndex = 0) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const baseFreqs = [73.42, 82.41, 92.5, 98.0, 65.41, 87.31];
    const targetFreq = baseFreqs[stationIndex % baseFreqs.length];
    this.droneOscA.frequency.setTargetAtTime(targetFreq, now, 0.25);
    this.droneOscB.frequency.setTargetAtTime(targetFreq * 1.503, now, 0.25);

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    const startHz = 360 + stationIndex * 48;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(startHz * 1.48, now + 0.12);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.24);

    this.noiseGain.gain.cancelScheduledValues(now);
    this.noiseGain.gain.setValueAtTime(0.075, now);
    this.noiseGain.gain.exponentialRampToValueAtTime(0.028, now + 0.28);
  }

  playTick() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.022, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  getWaveform(timeSec) {
    if (this.enabled && this.analyser) {
      this.analyser.getByteTimeDomainData(this.samples);
      return this.samples;
    }
    const out = this.samples;
    const len = out.length;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.sin(t * Math.PI);
      const val =
        Math.sin(t * 14 + timeSec * 2.2) * 0.16 * env +
        Math.sin(t * 29 - timeSec * 3.1) * 0.07 * env;
      out[i] = 128 + val * 110;
    }
    return out;
  }

  getPeakDb() {
    if (!this.enabled || !this.analyser) return "OFF";
    const arr = this.samples;
    let maxDev = 0;
    for (let i = 0; i < arr.length; i++) {
      const dev = Math.abs(arr[i] - 128) / 128;
      if (dev > maxDev) maxDev = dev;
    }
    const db = maxDev > 0.001 ? Math.round(20 * Math.log10(maxDev)) : -60;
    return `${db}dB`;
  }
}
