/**
 * PRISM ECHO - Procedural Web Audio API Sound Engine
 * 100% Real-Time Synthesizer (Zero External Audio Assets / MP3s)
 * 
 * Features:
 * - Tibetan & Quartz Crystal Singing Bowl Resonance (Pentatonic scale C4-E4-G4-A4-C5)
 * - Dynamic harmonic richness swell & rim friction LFO as crystal charges 0% -> 100%
 * - Multi-crystal polyphonic chord synthesis (Major 3rd, Perfect 5th, Octaves)
 * - Crystal Glass Shatter / Fracture FX (High-pass noise snap + modal inharmonic glass bells)
 * - Prism Gyroscopic Rotation Acoustic Glass Tick
 * - Algorithmic Convolution Reverb (Procedural impulse response for cavernous void acoustic)
 * - Ethereal Generative Ambient Void Drone (65.4 Hz sub-bass + shimmering detuned pads)
 * - Dynamic Range Compressor & Master Limiter preventing clipping
 * - Pointer/Touch auto-resume handler for strict browser autoplay policies
 */

class ProceduralAudioEngine {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.masterVolume = 0.8;
    this.isInitialized = false;

    // Node graph roots
    this.masterGain = null;
    this.compressor = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.dryGain = null;

    // Ambient Drone state
    this.droneGain = null;
    this.droneNodes = [];
    this.droneActive = false;

    // Singing Bowls state
    // Pentatonic scale mapping:
    // Ruby (Red): 261.63 Hz (C4)
    // Topaz (Yellow): 329.63 Hz (E4)
    // Emerald (Green): 392.00 Hz (G4)
    // Sapphire (Blue): 440.00 Hz (A4)
    // Amethyst (Violet): 523.25 Hz (C5)
    this.frequencies = {
      ruby: 261.63,
      red: 261.63,
      c4: 261.63,

      topaz: 329.63,
      yellow: 329.63,
      e4: 329.63,

      emerald: 392.00,
      green: 392.00,
      g4: 392.00,

      sapphire: 440.00,
      blue: 440.00,
      a4: 440.00,

      amethyst: 523.25,
      violet: 523.25,
      purple: 523.25,
      c5: 523.25
    };

    // Active bowl synthesizers mapped by crystal key/id
    this.activeBowls = new Map();

    // Noise buffer cache
    this.noiseBuffer = null;

    // Bind interaction handler
    this._handleFirstInteraction = this._handleFirstInteraction.bind(this);
    this._attachAutoResumeListeners();
  }

  /**
   * Automatically hook user gesture listeners to resume AudioContext
   */
  _attachAutoResumeListeners() {
    if (typeof window === 'undefined') return;

    const events = ['click', 'pointerdown', 'touchstart', 'keydown'];
    const handler = () => {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => {
          if (!this.droneActive) {
            this.startAmbientVoidDrone();
          }
        });
      }
      events.forEach(evt => window.removeEventListener(evt, handler));
    };

    events.forEach(evt => window.addEventListener(evt, handler, { passive: true }));
  }

  _handleFirstInteraction() {
    this.init();
  }

  /**
   * Initialize AudioContext and procedural master bus
   */
  init() {
    if (this.ctx && this.ctx.state !== 'closed') {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return this.ctx;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      console.warn('[PRISM ECHO Audio] Web Audio API not supported in this environment.');
      return null;
    }

    this.ctx = new AudioContextClass();

    // 1. Master Output Limiter / Compressor (prevents clipping when all harmonic partials sum)
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-6, this.ctx.currentTime);
    this.compressor.knee.setValueAtTime(10, this.ctx.currentTime);
    this.compressor.ratio.setValueAtTime(12, this.ctx.currentTime);
    this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
    this.compressor.release.setValueAtTime(0.25, this.ctx.currentTime);

    // 2. Master Gain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);

    // 3. Algorithmic Synthetic Reverb Bus (Cathedral/Crystalline Void impulse)
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this._generateImpulseResponse(2.2, 2.0);

    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.setValueAtTime(0.35, this.ctx.currentTime);

    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.setValueAtTime(0.85, this.ctx.currentTime);

    // Route: Sources -> Dry / Reverb -> Compressor -> MasterGain -> Destination
    this.reverbNode.connect(this.reverbGain);
    this.reverbGain.connect(this.compressor);
    this.dryGain.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // 4. Generate reusable white/pink noise buffer
    this._initNoiseBuffer();

    // 5. Start ethereal ambient void drone
    this.startAmbientVoidDrone();

    this.isInitialized = true;
    return this.ctx;
  }

  /**
   * Generates a procedural crystalline impulse response for smooth spatial reverb
   */
  _generateImpulseResponse(duration = 2.0, decay = 2.0) {
    if (!this.ctx) return null;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const impulse = this.ctx.createBuffer(2, length, sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Exponential decay envelope with slight crystalline high-frequency shimmer
      const envelope = Math.pow(1 - t, decay);
      const noiseL = (Math.random() * 2 - 1) * envelope;
      const noiseR = (Math.random() * 2 - 1) * envelope;
      left[i] = noiseL;
      right[i] = noiseR;
    }

    return impulse;
  }

  /**
   * Generates a 2-second looped noise buffer for percussion & shatter FX
   */
  _initNoiseBuffer() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
  }

  // =========================================================================
  // 1. GENERATIVE AMBIENT VOID DRONE (Sub-bass 65 Hz + Shimmering Pad)
  // =========================================================================

  /**
   * Starts meditative, continuous void drone
   * - 65.41 Hz (C2) sub-bass with gentle breath LFO
   * - Ethereal detuned sine/triangle pads for mystical space depth
   */
  startAmbientVoidDrone() {
    if (!this.ctx || this.droneActive) return;

    const t = this.ctx.currentTime;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.001, t);
    // Smooth fade in over 3 seconds
    this.droneGain.gain.exponentialRampToValueAtTime(0.28, t + 3.0);
    this.droneGain.connect(this.dryGain);
    this.droneGain.connect(this.reverbNode);

    // Lowpass filter for deep warmth
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(220, t);
    droneFilter.Q.setValueAtTime(1.2, t);
    droneFilter.connect(this.droneGain);

    // Sub-bass fundamental (C2 = 65.41 Hz)
    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(65.41, t);

    // Gentle Sub LFO for breathing movement (0.08 Hz)
    const subLfo = this.ctx.createOscillator();
    const subLfoGain = this.ctx.createGain();
    subLfo.frequency.setValueAtTime(0.08, t);
    subLfoGain.gain.setValueAtTime(1.5, t); // modulates sub pitch +/- 1.5 Hz
    subLfo.connect(subLfoGain);
    subLfoGain.connect(subOsc.frequency);

    // Shimmering pads: Perfect Fifth (G2 = 98.00 Hz) & Octave (C3 = 130.81 Hz)
    const pad1 = this.ctx.createOscillator();
    pad1.type = 'triangle';
    pad1.frequency.setValueAtTime(98.00, t);

    const pad2 = this.ctx.createOscillator();
    pad2.type = 'sine';
    pad2.frequency.setValueAtTime(130.81, t);
    pad2.detune.setValueAtTime(4, t); // detuned for natural organic chorus

    const pad3 = this.ctx.createOscillator();
    pad3.type = 'sine';
    pad3.frequency.setValueAtTime(130.81, t);
    pad3.detune.setValueAtTime(-5, t);

    // Shimmer filter modulation
    const shimmerLfo = this.ctx.createOscillator();
    const shimmerLfoGain = this.ctx.createGain();
    shimmerLfo.frequency.setValueAtTime(0.15, t);
    shimmerLfoGain.gain.setValueAtTime(60, t); // modulates filter cutoff +/- 60 Hz
    shimmerLfo.connect(shimmerLfoGain);
    shimmerLfoGain.connect(droneFilter.frequency);

    // Connect oscillators
    subOsc.connect(droneFilter);
    pad1.connect(droneFilter);
    pad2.connect(droneFilter);
    pad3.connect(droneFilter);

    // Start all drone generators
    subOsc.start(t);
    subLfo.start(t);
    shimmerLfo.start(t);
    pad1.start(t);
    pad2.start(t);
    pad3.start(t);

    this.droneNodes = [subOsc, subLfo, shimmerLfo, pad1, pad2, pad3, droneFilter];
    this.droneActive = true;
  }

  /**
   * Stop or fade out the ambient drone
   */
  stopAmbientVoidDrone(fadeDuration = 2.0) {
    if (!this.ctx || !this.droneActive || !this.droneGain) return;

    const t = this.ctx.currentTime;
    this.droneGain.gain.setValueAtTime(this.droneGain.gain.value, t);
    this.droneGain.gain.exponentialRampToValueAtTime(0.0001, t + fadeDuration);

    setTimeout(() => {
      this.droneNodes.forEach(node => {
        try {
          if (node.stop) node.stop();
          node.disconnect();
        } catch (_) {}
      });
      this.droneNodes = [];
      this.droneActive = false;
    }, fadeDuration * 1000);
  }

  // =========================================================================
  // 2. SINGING CRYSTAL BOWL CONTINUOUS RESONANCE
  // =========================================================================

  /**
   * Retrieves base fundamental frequency for a crystal color / name
   */
  getFrequencyForColor(colorOrKey) {
    if (typeof colorOrKey === 'number') return colorOrKey;
    const key = String(colorOrKey).toLowerCase().trim();
    return this.frequencies[key] || 261.63; // Default to C4 (Ruby)
  }

  /**
   * Continuous crystal singing bowl resonance
   * Called continuously or on charge update (charge: 0.0 -> 1.0).
   * 
   * When ray hits crystal, tone swells in volume, overtone brightness,
   * and vibrational rim friction as charge ascends to 1.0.
   * 
   * @param {string|number} crystalId Unique ID or color name (e.g. 'ruby', 'sapphire', 'crystal_1')
   * @param {number} charge Normalized charge 0.0 to 1.0
   * @param {string} [color] Color hint if crystalId is an index/ID
   */
  setCrystalCharge(crystalId, charge, color = null) {
    if (!this.ctx) this.init();
    if (!this.ctx) return;

    const id = String(crystalId).toLowerCase();
    const clampedCharge = Math.max(0, Math.min(1, charge));

    let bowl = this.activeBowls.get(id);

    // If charge drops to 0, smoothly fade out and release synth
    if (clampedCharge <= 0.001) {
      if (bowl) {
        this._fadeAndReleaseBowl(id, bowl);
      }
      return;
    }

    // Create bowl synth instance if not existing
    if (!bowl) {
      const freqColor = color || crystalId;
      const fundamental = this.getFrequencyForColor(freqColor);
      bowl = this._createSingingBowlInstance(fundamental);
      this.activeBowls.set(id, bowl);
    }

    // Update bowl acoustic dynamics based on charge
    this._updateBowlDynamics(bowl, clampedCharge);
  }

  /**
   * Internal singing bowl synthesizer voice
   * Synthesizes quartz crystal bowl acoustics:
   * - Fundamental mode f0
   * - Non-integer acoustic partials: f1 = 2.756 * f0, f2 = 5.404 * f0, f3 = 8.93 * f0
   * - Rim friction rubbing LFO (3.8 Hz) with charge-responsive depth
   */
  _createSingingBowlInstance(fundamental) {
    const t = this.ctx.currentTime;

    const bowlMaster = this.ctx.createGain();
    bowlMaster.gain.setValueAtTime(0.0001, t);

    // Lowpass filter that opens up with charging resonance
    const bowlFilter = this.ctx.createBiquadFilter();
    bowlFilter.type = 'lowpass';
    bowlFilter.frequency.setValueAtTime(fundamental * 2, t);
    bowlFilter.Q.setValueAtTime(2.5, t);

    // Route to dry and reverb sends
    bowlMaster.connect(bowlFilter);
    bowlFilter.connect(this.dryGain);

    const reverbSend = this.ctx.createGain();
    reverbSend.gain.setValueAtTime(0.55, t);
    bowlFilter.connect(reverbSend);
    reverbSend.connect(this.reverbNode);

    // Vibrato / Rim rubbing friction LFO (~3.6 Hz)
    const rimLfo = this.ctx.createOscillator();
    const rimLfoGain = this.ctx.createGain();
    rimLfo.frequency.setValueAtTime(3.6, t);
    rimLfoGain.gain.setValueAtTime(1.2, t); // gentle pitch flutter
    rimLfo.connect(rimLfoGain);
    rimLfo.start(t);

    // Partial 0: Fundamental Sine (pure crystal hum)
    const osc0 = this.ctx.createOscillator();
    const gain0 = this.ctx.createGain();
    osc0.type = 'sine';
    osc0.frequency.setValueAtTime(fundamental, t);
    gain0.gain.setValueAtTime(0.7, t);
    rimLfoGain.connect(osc0.frequency);
    osc0.connect(gain0);
    gain0.connect(bowlMaster);
    osc0.start(t);

    // Partial 1: Quartz First Modal Overtone (~2.756 x f0)
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(fundamental * 2.756, t);
    gain1.gain.setValueAtTime(0.05, t); // starts subtle, swells with charge
    osc1.connect(gain1);
    gain1.connect(bowlMaster);
    osc1.start(t);

    // Partial 2: Quartz Second Modal Overtone (~5.404 x f0)
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(fundamental * 5.404, t);
    gain2.gain.setValueAtTime(0.01, t);
    osc2.connect(gain2);
    gain2.connect(bowlMaster);
    osc2.start(t);

    // Subtle gentle breath/chime shimmer (FM modulator)
    const fmMod = this.ctx.createOscillator();
    const fmGain = this.ctx.createGain();
    fmMod.type = 'sine';
    fmMod.frequency.setValueAtTime(fundamental * 0.5, t);
    fmGain.gain.setValueAtTime(2.0, t);
    fmMod.connect(fmGain);
    fmGain.connect(osc0.frequency);
    fmMod.start(t);

    return {
      fundamental,
      bowlMaster,
      bowlFilter,
      reverbSend,
      rimLfo,
      rimLfoGain,
      fmGain,
      nodes: [osc0, osc1, osc2, fmMod, rimLfo],
      gains: { gain0, gain1, gain2 },
      currentCharge: 0,
      isFading: false
    };
  }

  /**
   * Modulates bowl partials and filter cutoff according to charge level (0.0 -> 1.0)
   */
  _updateBowlDynamics(bowl, charge) {
    if (bowl.isFading) {
      bowl.isFading = false;
    }
    const t = this.ctx.currentTime;
    const rampTime = 0.05; // 50ms smooth transition to prevent zipper noise

    bowl.currentCharge = charge;

    // Volume swells smoothly with charge: 0.1 at first contact, up to 0.75 at full charge
    const targetMasterVolume = 0.12 + Math.pow(charge, 1.4) * 0.63;
    bowl.bowlMaster.gain.setTargetAtTime(targetMasterVolume, t, rampTime);

    // Lowpass filter opens dramatically from 800 Hz to 6500 Hz as energy builds
    const targetFilterCutoff = bowl.fundamental * 2 + charge * 5000;
    bowl.bowlFilter.frequency.setTargetAtTime(targetFilterCutoff, t, rampTime);

    // Harmonic partial enrichment:
    // Overtone 1 swells from 0.05 to 0.45
    bowl.gains.gain1.gain.setTargetAtTime(0.05 + Math.pow(charge, 1.2) * 0.40, t, rampTime);
    // High shimmer Overtone 2 swells from 0.01 to 0.25 (radiant singing aura)
    bowl.gains.gain2.gain.setTargetAtTime(0.01 + Math.pow(charge, 1.8) * 0.24, t, rampTime);

    // Vibrato / rim friction intensifies as resonance saturates
    bowl.rimLfoGain.gain.setTargetAtTime(1.0 + charge * 4.5, t, rampTime);
    bowl.fmGain.gain.setTargetAtTime(2.0 + charge * 12.0, t, rampTime);
  }

  /**
   * Graceful decay when beam disconnects or moves away
   */
  _fadeAndReleaseBowl(id, bowl) {
    bowl.isFading = true;
    const t = this.ctx.currentTime;
    const fadeOutDuration = 0.6; // 600ms organic acoustic ring-out

    bowl.bowlMaster.gain.setValueAtTime(bowl.bowlMaster.gain.value, t);
    bowl.bowlMaster.gain.exponentialRampToValueAtTime(0.0001, t + fadeOutDuration);

    setTimeout(() => {
      // Check if it was re-energized in the meantime
      if (bowl.isFading) {
        bowl.nodes.forEach(node => {
          try {
            node.stop();
            node.disconnect();
          } catch (_) {}
        });
        bowl.bowlMaster.disconnect();
        bowl.bowlFilter.disconnect();
        this.activeBowls.delete(id);
      }
    }, fadeOutDuration * 1000 + 50);
  }

  /**
   * Stop all active singing bowl voices immediately
   */
  stopAllCrystals(fadeDuration = 0.4) {
    for (const [id, bowl] of this.activeBowls.entries()) {
      this._fadeAndReleaseBowl(id, bowl);
    }
  }

  // =========================================================================
  // 3. CRYSTAL GLASS SHATTER / FRACTURE FX (100% Resonance Burst)
  // =========================================================================

  /**
   * Plays a crisp, sparkling crystal smash when resonance hits 100%
   * - High-pass filtered noise burst (crack & initial fracture snap)
   * - 4 inharmonic crystalline bell partials decaying over 1.2s - 1.5s
   * - Sub-impact drop for physical punch
   * 
   * @param {string|number} [colorOrFreq] Crystal color or base pitch
   */
  playCrystalShatter(colorOrFreq = 'ruby') {
    if (!this.ctx) this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const baseFreq = this.getFrequencyForColor(colorOrFreq);

    // --- Component A: The Crisp Fracture Snap (Noise Burst) ---
    if (this.noiseBuffer) {
      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = this.noiseBuffer;

      // Highpass filter for brittle glass crack
      const noiseHP = this.ctx.createBiquadFilter();
      noiseHP.type = 'highpass';
      noiseHP.frequency.setValueAtTime(2800, t);

      // Peaking filter for glass resonance frequency
      const noisePeak = this.ctx.createBiquadFilter();
      noisePeak.type = 'peaking';
      noisePeak.frequency.setValueAtTime(4500, t);
      noisePeak.gain.setValueAtTime(8, t);
      noisePeak.Q.setValueAtTime(3.0, t);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.85, t);
      // Fast explosive snap decay in 90ms
      noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

      noiseSource.connect(noiseHP);
      noiseHP.connect(noisePeak);
      noisePeak.connect(noiseGain);
      noiseGain.connect(this.dryGain);

      // Reverb splash
      const noiseReverbSend = this.ctx.createGain();
      noiseReverbSend.gain.setValueAtTime(0.4, t);
      noiseGain.connect(noiseReverbSend);
      noiseReverbSend.connect(this.reverbNode);

      noiseSource.start(t);
      noiseSource.stop(t + 0.15);
    }

    // --- Component B: Sparkling Crystalline Glass Bells (Decaying Shards) ---
    // High modal inharmonic glass frequencies ringing out
    const glassRatios = [1.0, 2.32, 4.15, 6.78, 9.4];
    const decayDuration = 1.35; // 1.35 seconds decay

    glassRatios.forEach((ratio, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      const freq = Math.min(14000, baseFreq * ratio * 2.5); // High ringing registers
      osc.frequency.setValueAtTime(freq, t);

      // Micro downward pitch bend as shards fly outward
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t + decayDuration);

      const initialVolume = 0.35 / (idx + 1);
      gain.gain.setValueAtTime(initialVolume, t);
      // Bell-like exponential decay
      gain.gain.exponentialRampToValueAtTime(0.0001, t + decayDuration * (1 - idx * 0.12));

      osc.connect(gain);
      gain.connect(this.dryGain);

      // Shards ring out into cathedral reverb
      const chimeReverb = this.ctx.createGain();
      chimeReverb.gain.setValueAtTime(0.7, t);
      gain.connect(chimeReverb);
      chimeReverb.connect(this.reverbNode);

      osc.start(t);
      osc.stop(t + decayDuration + 0.05);
    });

    // --- Component C: Low Resonance Punch (Physical Weight) ---
    const punchOsc = this.ctx.createOscillator();
    const punchGain = this.ctx.createGain();
    punchOsc.type = 'sine';
    punchOsc.frequency.setValueAtTime(140, t);
    punchOsc.frequency.exponentialRampToValueAtTime(35, t + 0.18);

    punchGain.gain.setValueAtTime(0.5, t);
    punchGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    punchOsc.connect(punchGain);
    punchGain.connect(this.dryGain);

    punchOsc.start(t);
    punchOsc.stop(t + 0.22);
  }

  // =========================================================================
  // 4. PRISM GYROSCOPIC ROTATION TICK
  // =========================================================================

  /**
   * Subtle acoustic tactile glass tick when player turns the prism.
   * Synthesized via high-Q resonant glass impulse (18ms duration).
   * Includes micro-pitch randomization (±3%) so rapid turns feel organic.
   * 
   * @param {number} [direction=1] Positive for clockwise, negative for counter-clockwise
   */
  playPrismRotateTick(direction = 1) {
    if (!this.ctx) this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;

    // Base click pitch around 3600 Hz + subtle organic jitter
    const jitter = (Math.random() - 0.5) * 220;
    const dirOffset = direction > 0 ? 80 : -80;
    const tickFreq = 3400 + dirOffset + jitter;

    // Resonant glass body filter
    const tickFilter = this.ctx.createBiquadFilter();
    tickFilter.type = 'bandpass';
    tickFilter.frequency.setValueAtTime(tickFreq, t);
    tickFilter.Q.setValueAtTime(18.0, t); // sharp metallic/glass ringing detent

    const tickGain = this.ctx.createGain();
    tickGain.gain.setValueAtTime(0.18, t);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.024); // 24ms crisp transient

    // Impulse generator: tiny burst of noise + damped sine ping
    const pingOsc = this.ctx.createOscillator();
    pingOsc.type = 'sine';
    pingOsc.frequency.setValueAtTime(tickFreq * 1.25, t);
    pingOsc.frequency.exponentialRampToValueAtTime(tickFreq * 0.8, t + 0.02);

    pingOsc.connect(tickGain);
    tickGain.connect(tickFilter);
    tickFilter.connect(this.dryGain);

    pingOsc.start(t);
    pingOsc.stop(t + 0.03);
  }

  // =========================================================================
  // 5. SUPPLEMENTAL PROCEDURAL FEEDBACK FX
  // =========================================================================

  /**
   * High-frequency shimmering beam refraction ping when ray strikes a new prism/mirror
   */
  playRayRefract(frequencyMultiplier = 1.0) {
    if (!this.ctx) this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const startFreq = 880 * frequencyMultiplier;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 2.0, t + 0.08);

    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

    osc.connect(gain);
    gain.connect(this.dryGain);

    const rev = this.ctx.createGain();
    rev.gain.setValueAtTime(0.3, t);
    gain.connect(rev);
    rev.connect(this.reverbNode);

    osc.start(t);
    osc.stop(t + 0.18);
  }

  /**
   * Level Complete Chime: Ascending pentatonic celestial chord arpeggio
   */
  playLevelComplete() {
    if (!this.ctx) this.init();
    if (!this.ctx) return;

    const notes = [261.63, 329.63, 392.00, 440.00, 523.25, 659.25, 783.99, 1046.50];
    const t = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      const noteTime = t + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.0001, noteTime);
      gain.gain.linearRampToValueAtTime(0.22, noteTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 1.4);

      osc.connect(gain);
      gain.connect(this.dryGain);

      const revSend = this.ctx.createGain();
      revSend.gain.setValueAtTime(0.6, noteTime);
      gain.connect(revSend);
      revSend.connect(this.reverbNode);

      osc.start(noteTime);
      osc.stop(noteTime + 1.5);
    });
  }

  // =========================================================================
  // 6. MASTER CONTROLS & API
  // =========================================================================

  /**
   * Set Master Volume (0.0 to 1.0)
   */
  setMasterVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime, 0.03);
    }
  }

  /**
   * Toggle Mute State
   */
  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime, 0.03);
    }
    return this.isMuted;
  }

  /**
   * Clean shutdown of audio engine
   */
  dispose() {
    this.stopAllCrystals(0.1);
    this.stopAmbientVoidDrone(0.5);
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close();
    }
    this.isInitialized = false;
  }
}

// Create singleton instance
const audioEngine = new ProceduralAudioEngine();

// Attach globally for standard browser script tags & export for bundlers
if (typeof window !== 'undefined') {
  window.audioEngine = audioEngine;
  window.ProceduralAudioEngine = ProceduralAudioEngine;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ProceduralAudioEngine, audioEngine };
}
