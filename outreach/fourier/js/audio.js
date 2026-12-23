/* Sound, with the browser's Web Audio API.

   The chain: every sound → masterGain (the overall volume) → the speakers.
   A browser only lets a page make sound after the reader has pressed something,
   so the audio context is created on the first press of a sound control, not when the page loads. */

const MASTER_VOLUME = 0.35;
const FADE_SECONDS = 0.03;   // a sound that starts or stops abruptly clicks; a short fade avoids it

/* The browser's audio engine; null until the first sound. currentTime is its clock, in seconds. */
export let audioContext = null;
let masterGain = null;
let iosOutput = null;   // see connectToSpeakers

/* On an iPhone or iPad, Web Audio sent straight to the speakers can stay silent (the silent switch
   mutes it). Where the browser has navigator.audioSession, ensureAudio declares the sound as media
   playback and that is enough. Where it has not (older iOS), the sound goes through an <audio>
   element, which iOS always plays as media. The element is not used where it is not needed:
   it keeps its own buffer of the sound, and it can go on repeating that buffer after the
   microphone is switched off. */
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function connectToSpeakers() {
  if (IS_IOS && !navigator.audioSession && audioContext.createMediaStreamDestination) {
    const stream = audioContext.createMediaStreamDestination();
    masterGain.connect(stream);
    iosOutput = document.createElement('audio');
    iosOutput.setAttribute('playsinline', '');
    iosOutput.autoplay = true;
    iosOutput.srcObject = stream.stream;
    document.body.appendChild(iosOutput);
  } else {
    masterGain.connect(audioContext.destination);
  }
}

/* Returns the audio context, creating it or waking it up if needed; null if the browser has none.
   Call it from the handler of a press, never at load. */
export function ensureAudio() {
  try {
    // tells iOS that this is media playback; left alone while the microphone is recording
    const session = navigator.audioSession;
    if (session && session.type !== 'play-and-record') session.type = 'playback';
  } catch (error) {
    // navigator.audioSession does not exist in this browser
  }

  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContext = new AudioContextClass();
    masterGain = audioContext.createGain();
    masterGain.gain.value = MASTER_VOLUME;
    connectToSpeakers();
  }

  if (audioContext.state !== 'running') audioContext.resume();
  if (iosOutput && iosOutput.paused) {
    const playing = iosOutput.play();
    if (playing && playing.catch) playing.catch(() => {});   // refused: the next press tries again
  }
  return audioContext;
}

/* Every sound now playing, each an object with a stop() method. */
const playingSounds = new Set();

export function stopAllSounds() {
  for (const sound of [...playingSounds]) sound.stop();
  playingSounds.clear();
}

export function isAnySoundPlaying() {
  return playingSounds.size > 0;
}

/* Starts a tone that lasts until it is stopped.
   harmonicAmplitudes: [a1, a2, …], how strongly frequency, 2·frequency, … sound; left out, a pure sine.
   Returns { setFrequency, setHarmonics, stop }, or null if there is no audio. */
export function startTone(frequency, harmonicAmplitudes) {
  const context = ensureAudio();
  if (!context) return null;
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  volume.gain.value = 0;
  oscillator.connect(volume);
  volume.connect(masterGain);

  const fadeTo = (level, seconds) => volume.gain.setTargetAtTime(level, context.currentTime, seconds);

  const tone = {
    setFrequency(newFrequency) {
      oscillator.frequency.setTargetAtTime(newFrequency, context.currentTime, 0.02);
    },
    setHarmonics(amplitudes) {
      // Web Audio takes the wave as two lists, cosine and sine amplitudes, with index 0 unused
      const count = amplitudes.length;
      const cosines = new Float32Array(count + 1);
      const sines = new Float32Array(count + 1);
      let total = 0;
      for (let i = 0; i < count; i++) {
        sines[i + 1] = amplitudes[i];
        total += Math.abs(amplitudes[i]);
      }
      if (total < 1e-6) {   // every amplitude is 0: silence
        fadeTo(0, 0.02);
        return;
      }
      oscillator.setPeriodicWave(context.createPeriodicWave(cosines, sines));
      fadeTo(1, FADE_SECONDS);
    },
    stop() {
      fadeTo(0, FADE_SECONDS);
      setTimeout(() => {
        try { oscillator.stop(); } catch (error) { /* already stopped */ }
      }, 200);
      playingSounds.delete(tone);
    },
  };

  oscillator.frequency.value = frequency;
  if (harmonicAmplitudes) tone.setHarmonics(harmonicAmplitudes);
  else fadeTo(1, FADE_SECONDS);
  oscillator.start();
  playingSounds.add(tone);
  return tone;
}

/* Starts a drawing as sound (stage 9): two waves in step, one for each ear, until it is stopped.
   left, right: each { cosines, sines }, the amplitudes of the harmonics (index 0 is unused).
   Returns { setWaves, stop }, or null if there is no audio. */
export function startTwoEars(frequency, left, right) {
  const context = ensureAudio();
  if (!context) return null;
  const ears = context.createChannelMerger(2);
  const volume = context.createGain();
  volume.gain.value = 0;
  ears.connect(volume);
  volume.connect(masterGain);
  const startAt = context.currentTime + 0.02;   // both waves are told the same moment
  const oscillators = [0, 1].map((ear) => {
    const oscillator = context.createOscillator();
    oscillator.frequency.value = frequency;
    oscillator.connect(ears, 0, ear);
    return oscillator;
  });

  const sound = {
    setWaves(newLeft, newRight) {
      [newLeft, newRight].forEach(({ cosines, sines }, ear) => {
        // without the normalization, the two waves keep their proportion to each other
        const wave = context.createPeriodicWave(cosines, sines, { disableNormalization: true });
        oscillators[ear].setPeriodicWave(wave);
      });
    },
    stop() {
      volume.gain.setTargetAtTime(0, context.currentTime, FADE_SECONDS);
      setTimeout(() => {
        for (const oscillator of oscillators) {
          try { oscillator.stop(); } catch (error) { /* already stopped */ }
        }
      }, 200);
      playingSounds.delete(sound);
    },
  };
  sound.setWaves(left, right);
  for (const oscillator of oscillators) oscillator.start(startAt);
  volume.gain.setTargetAtTime(1, startAt, FADE_SECONDS);
  playingSounds.add(sound);
  return sound;
}

/* Moves an audio parameter from one value to another in a few hundredths of a second: fast
   enough to follow a slider, slow enough not to click, and, unlike setTargetAtTime, it arrives
   exactly. The caller says where the parameter is: browsers disagree on what parameter.value
   gives while a parameter is on the move. */
function glide(context, parameter, from, to) {
  const now = context.currentTime;
  parameter.cancelScheduledValues(now);
  parameter.setValueAtTime(from, now);
  parameter.linearRampToValueAtTime(to, now + FADE_SECONDS);
}

const LONGEST_COPY_DELAY = 0.01;   // seconds

/* Starts a steady noise and, added to it before any sound comes out, a second copy of the same
   noise. The copy can be weaker or stronger, upside down, and late: with the copy as strong as
   the noise, upside down and on time, the two add up to nothing and no sound comes out.
   harmonicAmplitudes: as in startTone. The copy starts silent: call setCopy.
   Returns { setNoise, setCopy, stop }, or null if there is no audio. */
export function startNoiseWithCopy(frequency, harmonicAmplitudes) {
  const context = ensureAudio();
  if (!context) return null;

  // the noise and the copy go through the same kind of nodes, so that the copy on time is
  // the noise sample by sample
  const oscillator = context.createOscillator();
  const noiseDelay = context.createDelay(LONGEST_COPY_DELAY);
  const copyDelay = context.createDelay(LONGEST_COPY_DELAY);
  const noiseGain = context.createGain();
  const copyGain = context.createGain();
  const volume = context.createGain();
  const NOISE_LEVEL = 0.5;   // leaves room for a copy that doubles the noise
  noiseDelay.delayTime.value = 0;
  copyDelay.delayTime.value = 0;
  noiseGain.gain.value = NOISE_LEVEL;
  copyGain.gain.value = 0;
  volume.gain.value = 0;
  oscillator.connect(noiseDelay);
  noiseDelay.connect(noiseGain);
  noiseGain.connect(volume);
  oscillator.connect(copyDelay);
  copyDelay.connect(copyGain);
  copyGain.connect(volume);
  volume.connect(masterGain);

  let copyNow = 0;    // the gain and the delay last asked for
  let delayNow = 0;

  const sound = {
    setNoise(newFrequency, amplitudes) {
      const sines = new Float32Array(amplitudes.length + 1);   // index 0 is unused
      sines.set(amplitudes, 1);
      oscillator.setPeriodicWave(context.createPeriodicWave(new Float32Array(sines.length), sines));
      oscillator.frequency.setTargetAtTime(newFrequency, context.currentTime, 0.02);
    },
    /* gain: the copy next to the noise; 1 = as strong, -1 = as strong and upside down, 0 = no copy.
       delaySeconds: how late the copy is, up to LONGEST_COPY_DELAY. */
    setCopy(gain, delaySeconds) {
      const delay = Math.min(LONGEST_COPY_DELAY, Math.max(0, delaySeconds));
      if (gain !== copyNow) glide(context, copyGain.gain, NOISE_LEVEL * copyNow, NOISE_LEVEL * gain);
      if (delay !== delayNow) glide(context, copyDelay.delayTime, delayNow, delay);
      copyNow = gain;
      delayNow = delay;
    },
    stop() {
      volume.gain.setTargetAtTime(0, context.currentTime, FADE_SECONDS);
      setTimeout(() => {
        try { oscillator.stop(); } catch (error) { /* already stopped */ }
      }, 200);
      playingSounds.delete(sound);
    },
  };

  oscillator.frequency.value = frequency;
  sound.setNoise(frequency, harmonicAmplitudes);
  volume.gain.setTargetAtTime(1, context.currentTime, FADE_SECONDS);
  oscillator.start();
  playingSounds.add(sound);
  return sound;
}

const RECORDING_BOOST = 1.6;   // a recording sounds quieter than a tone at the same peak

/* The samples as a buffer that Web Audio can play, scaled so that the loudest sample is 0.9 · gain. */
function bufferOf(context, samples, sampleRate, gain) {
  let peak = 1e-9;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));

  const buffer = context.createBuffer(1, samples.length, sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / peak * 0.9 * gain;
  return buffer;
}

/* Plays a recorded or computed sound once or, with loop, over and over until it is stopped.
   samples: Float32Array, the sound as numbers; sampleRate: how many of them per second.
   The sound is scaled so that its loudest sample is 0.9 · gain.
   Returns { stop }, or null if there is no audio. */
export function playSamples(samples, sampleRate, gain = 1, loop = false) {
  const context = ensureAudio();
  if (!context) return null;

  const source = context.createBufferSource();
  const volume = context.createGain();
  source.buffer = bufferOf(context, samples, sampleRate, gain);
  source.loop = loop;
  source.connect(volume);
  volume.connect(masterGain);
  volume.gain.value = RECORDING_BOOST;
  source.start();

  const sound = {
    stop() {
      try { source.stop(); } catch (error) { /* already stopped */ }
      playingSounds.delete(sound);
    },
  };
  source.onended = () => playingSounds.delete(sound);
  playingSounds.add(sound);
  return sound;
}

/* Plays two versions of one recorded sound over and over, in step, so that the listener can go
   from one to the other in the middle of a word. Both are Float32Arrays of the same length;
   both are scaled by the same number, the one that makes the loudest sample of `first` 0.9.
   It starts with `first` alone: call show.
   Returns { show, stop }, or null if there is no audio. */
export function playTwoVersions(first, second, sampleRate) {
  const context = ensureAudio();
  if (!context) return null;

  let peak = 1e-9;
  for (const sample of first) peak = Math.max(peak, Math.abs(sample));
  const startAt = context.currentTime + 0.02;   // both sources are told the same moment
  const versions = [first, second].map((samples, index) => {
    const buffer = context.createBuffer(1, samples.length, sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / peak * 0.9;
    const source = context.createBufferSource();
    const volume = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.connect(volume);
    volume.connect(masterGain);
    volume.gain.value = index === 0 ? RECORDING_BOOST : 0;
    source.start(startAt);
    return { source, volume };
  });

  let shown = 0;   // the version that sounds: 0 = first, 1 = second
  const sound = {
    /* which: 0 = only the first version, 1 = only the second. */
    show(which) {
      if (which === shown) return;
      versions.forEach(({ volume }, index) => {
        const from = index === shown ? RECORDING_BOOST : 0;
        glide(context, volume.gain, from, RECORDING_BOOST - from);
      });
      shown = which;
    },
    stop() {
      for (const { source } of versions) {
        try { source.stop(); } catch (error) { /* already stopped */ }
      }
      playingSounds.delete(sound);
    },
  };
  playingSounds.add(sound);
  return sound;
}

/* Plays a recorded sound slowed down, from startSeconds into it, until it ends or is stopped.
   slowdown: how many times slower than real; 1 is the real speed. The sound is played like a tape
   that turns more slowly, so it is also lower in pitch: at slowdown 2, every frequency is halved.
   It starts silent: call setVolume.
   Returns { setSlowdown, setVolume, stop }, or null if there is no audio. */
export function playSamplesSlowed(samples, sampleRate, startSeconds, slowdown) {
  const context = ensureAudio();
  if (!context) return null;

  const source = context.createBufferSource();
  const volume = context.createGain();
  source.buffer = bufferOf(context, samples, sampleRate, 1);
  source.playbackRate.value = 1 / slowdown;
  source.connect(volume);
  volume.connect(masterGain);
  volume.gain.value = 0;
  source.start(0, startSeconds);

  const sound = {
    setSlowdown(newSlowdown) {
      source.playbackRate.setValueAtTime(1 / newSlowdown, context.currentTime);
    },
    /* level: from 0 (silent) to 1 (as loud as playSamples). */
    setVolume(level) {
      volume.gain.setTargetAtTime(level * RECORDING_BOOST, context.currentTime, FADE_SECONDS);
    },
    stop() {
      volume.gain.setTargetAtTime(0, context.currentTime, FADE_SECONDS / 3);
      setTimeout(() => {
        try { source.stop(); } catch (error) { /* already stopped */ }
      }, 200);
      playingSounds.delete(sound);
    },
  };
  source.onended = () => playingSounds.delete(sound);
  playingSounds.add(sound);
  return sound;
}
