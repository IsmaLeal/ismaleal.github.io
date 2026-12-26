/* The recording that stage 3 shows and stage 6 compresses, and the microphone that makes it.
   It is the reader's voice once the reader has recorded it (in either stage); until then,
   a synthetic example.

   A recording is { samples, sampleRate }: the sound as a Float32Array of numbers,
   and how many of those numbers make one second. */
import { TAU, clamp } from './math.js';
import { ensureAudio } from './audio.js';

export const RECORDING_SECONDS = 3;   // how long the microphone records

let voice = null;     // the reader's recording, once there is one
let example = null;   // the synthetic example, made the first time it is asked for

export function setVoice(samples, sampleRate) {
  voice = { samples, sampleRate };
}

/* The reader's recording, or null; and back to that one, when a later one is taken back. */
export function getVoice() {
  return voice;
}

export function putVoiceBack(earlierVoice) {
  voice = earlierVoice;
}

export function hasVoice() {
  return voice !== null;
}

export function getExample() {
  if (!example) example = makeExample(44100);
  return example;
}

/* The recording to work with: the voice if there is one, otherwise the example. */
export function getRecording() {
  return voice || getExample();
}

/* ---------- recording the reader's voice ---------- */

/* Why a recording could not be made. textKey is the key, in texts.js, of the sentence that says it:
   'micno' (no microphone, or no permission) or 'recno' (this browser cannot record). */
class RecordingError extends Error {
  constructor(textKey) {
    super(textKey);
    this.textKey = textKey;
  }
}

/* The recording under way, as { stop() }, from the moment the microphone is asked for;
   null when there is none. Only one at a time. */
let recordingNow = null;

export function isRecording() {
  return recordingNow !== null;
}

/* Ends the recording under way, if there is one: it finishes early, with what it has so far. */
export function stopRecording() {
  if (recordingNow) recordingNow.stop();
}

/* Gives up the recording under way, if there is one: nothing of it is kept, and from this moment there is none. */
export function dropRecording() {
  if (!recordingNow) return;
  const { drop } = recordingNow;
  recordingNow = null;
  drop();
}

/* Tells iOS what the page does with sound: 'play-and-record' or 'playback'. */
function setAudioSession(type) {
  try {
    if (navigator.audioSession) navigator.audioSession.type = type;
  } catch (error) {
    // navigator.audioSession does not exist in this browser
  }
}

function microphoneOff(stream) {
  stream.getTracks().forEach((track) => track.stop());
  if (!recordingNow) setAudioSession('playback');   // unless another recording has begun since
}

/* Asks the reader for the microphone. The browser's voice-call processing is switched off:
   it would change the shape of the wave. */
async function openMicrophone() {
  const canAsk = navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
  if (!canAsk) throw new RecordingError('micno');
  setAudioSession('play-and-record');
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (error) {
    setAudioSession('playback');
    throw new RecordingError('micno');
  }
}

/* Records RECORDING_SECONDS of the reader's voice, which becomes the recording (see getRecording).
   Call it from the handler of a press. hooks, both optional:
     stillWanted()        asked once the reader has allowed the microphone, which can take a
                          while: return false to give up (the reader has moved on)
     onStarted(analyser)  the recording has begun; analyser is a Web Audio AnalyserNode,
                          which gives the sound as it comes in, to draw it
   Returns a promise of the recording { samples, sampleRate }, or of null if it was given up.
   The promise fails with a RecordingError (see above) if the recording could not be made. */
export async function recordVoice(hooks = {}) {
  if (!window.MediaRecorder) throw new RecordingError('recno');
  const context = ensureAudio();
  if (!context) throw new RecordingError('micno');

  let givenUp = false;
  const thisOne = {
    stop() { givenUp = true; },   // until there is something to stop
    drop() {
      givenUp = true;
      thisOne.stop();
    },
  };
  recordingNow = thisOne;
  let stream = null;
  try {
    stream = await openMicrophone();
    if (givenUp || (hooks.stillWanted && !hooks.stillWanted())) return null;

    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    context.createMediaStreamSource(stream).connect(analyser);   // not to the speakers: no feedback

    let recorder;
    try {
      recorder = new MediaRecorder(stream);
    } catch (error) {
      throw new RecordingError('recno');
    }
    const chunks = [];
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size) chunks.push(event.data);
    };
    const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
    thisOne.stop = () => {
      if (recorder.state === 'recording') recorder.stop();
    };
    recorder.start();
    if (hooks.onStarted) hooks.onStarted(analyser);
    const timer = setTimeout(thisOne.stop, RECORDING_SECONDS * 1000);
    await stopped;
    clearTimeout(timer);
    if (givenUp) return null;

    try {
      // what the recorder gives is a compressed file: turn it into samples
      const encoded = await new Blob(chunks, { type: recorder.mimeType }).arrayBuffer();
      const decoded = await context.decodeAudioData(encoded);
      if (givenUp) return null;
      setVoice(new Float32Array(decoded.getChannelData(0)), decoded.sampleRate);
      return voice;
    } catch (error) {
      throw new RecordingError('recno');
    }
  } finally {
    if (recordingNow === thisOne) recordingNow = null;
    if (stream) microphoneOff(stream);
  }
}

/* ---------- the synthetic example ---------- */

/* A synthetic signal that looks and sounds roughly like a voice saying three syllables:
   28 harmonics of a pitch that glides around 135 Hz, louder near 650 Hz and 1150 Hz
   (where a vowel has its resonances). It is not a real voice. */
function makeExample(sampleRate) {
  const DURATION = 1.4;   // seconds
  const HARMONICS = 28;
  const sampleCount = Math.round(sampleRate * DURATION);
  const samples = new Float32Array(sampleCount);

  let phase = 0;   // of the fundamental; it accumulates because the pitch changes
  for (let i = 0; i < sampleCount; i++) {
    const time = i / sampleRate;
    const pitch = 135 + 18 * Math.sin(TAU * 0.6 * time) + 2.2 * Math.sin(TAU * 5.3 * time);
    phase += TAU * pitch / sampleRate;

    let sum = 0;
    for (let h = 1; h <= HARMONICS; h++) {
      const frequency = h * pitch;
      const loudness = Math.exp(-Math.pow((frequency - 650) / 230, 2))
        + 0.6 * Math.exp(-Math.pow((frequency - 1150) / 260, 2))
        + 0.25 / h;
      sum += loudness * Math.sin(h * phase + h * h * 0.37);
    }

    const syllables = 0.55 + 0.45 * Math.pow(Math.sin(Math.PI * clamp(time / DURATION, 0, 1) * 3), 2);
    const fadeInAndOut = Math.min(1, time / 0.05, (DURATION - time) / 0.08);
    samples[i] = sum * syllables * fadeInAndOut;
  }
  return { samples, sampleRate };
}
