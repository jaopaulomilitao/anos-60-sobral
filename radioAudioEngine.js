// configuração centralizada das emissoras históricas de sobral
const RADIO_STATIONS = [
  {
    id: 'educadora',
    name: 'Rádio Educadora do Nordeste',
    frequency: 640,
    tagline: 'Noticiário e recados · AM 640 kHz',
    description: 'Emissora sobralense criada no fim dos anos 1950. Fazia parte do dial local com boletins comunitários, recados e música regional.',
    audioSrc: 'assets/audio/educadora.mp3',
    placeholderStyle: 'news'
  },
  {
    id: 'iracema',
    name: 'Rádio Iracema de Sobral',
    frequency: 1020,
    tagline: 'Auditório, calouros e sucessos · AM 1020 kHz',
    description: 'Integrava a rede Iracema com estações em Fortaleza, Juazeiro do Norte e Sobral. Auditório ao vivo, radionovelas e paradas de sucesso marcavam a época.',
    audioSrc: 'assets/audio/iracema.mp3',
    placeholderStyle: 'bolero'
  },
  {
    id: 'tupinamba',
    name: 'Rádio Tupinambá de Sobral',
    frequency: 1380,
    tagline: 'Onda média e juventude · AM 1380 kHz',
    description: 'Concessão outorgada por decreto federal em 22 de fevereiro de 1962 para onda média, acompanhando a música jovem e o cotidiano da cidade.',
    audioSrc: 'assets/audio/tupinamba.mp3',
    placeholderStyle: 'jovemGuarda'
  }
];

// motor de áudio am em web audio api com loop real, chiado dinâmico e fallback
(function (global) {
  const TUNING_WINDOW_KHZ = 65;

  // são definidas as sequências musicais vintage de fallback caso algum mp3 falhe
  const PLACEHOLDER_PATTERNS = {
    news: {
      tempoMs: 420,
      wave: 'triangle',
      notes: [349.23, 440, 523.25, 0, 523.25, 440, 349.23, 0, 392, 493.88, 587.33, 0, 523.25, 0, 0, 0]
    },
    bolero: {
      tempoMs: 480,
      wave: 'sine',
      notes: [261.63, 329.63, 392, 493.88, 440, 392, 329.63, 293.66, 246.94, 293.66, 392, 440, 392, 329.63, 293.66, 0]
    },
    jovemGuarda: {
      tempoMs: 260,
      wave: 'sawtooth',
      notes: [293.66, 369.99, 440, 587.33, 440, 369.99, 329.63, 415.3, 493.88, 659.25, 493.88, 415.3, 293.66, 440, 587.33, 440]
    }
  };

  // é calculada a estação mais próxima e a intensidade do sinal entre 0 e 1
  function evaluateSignal(frequency, stations) {
    let nearest = stations[0];
    let minDistance = Infinity;

    stations.forEach((station) => {
      const distance = Math.abs(frequency - station.frequency);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = station;
      }
    });

    const rawStrength = Math.max(0, 1 - minDistance / TUNING_WINDOW_KHZ);
    const signalStrength = Math.pow(rawStrength, 1.35);

    return {
      station: signalStrength > 0.02 ? nearest : null,
      nearestStation: nearest,
      distance: minDistance,
      signalStrength
    };
  }

  // é instanciado o motor de áudio do rádio am
  function createRadioAudioEngine(stations = RADIO_STATIONS) {
    let audioCtx = null;
    let masterGain = null;
    let staticGain = null;
    let staticFilter = null;
    let isPoweredOn = false;
    let currentVolume = 0.72;
    let currentFrequency = 860;
    const channels = new Map();

    // é criado o buffer de ruído analógico com leve crepitação am
    function createStaticBuffer(ctx) {
      const durationSeconds = 3;
      const sampleCount = ctx.sampleRate * durationSeconds;
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;

      for (let i = 0; i < sampleCount; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        const crackle = Math.random() > 0.9993 ? (Math.random() * 2 - 1) * 0.9 : 0;
        data[i] = (b0 + b1 + b2 + white * 0.18 + crackle) * 0.45;
      }

      return buffer;
    }

    // é inicializado o sintetizador vintage de fallback caso o mp3 não carregue
    function startPlaceholderSynth(channel, styleKey) {
      if (channel.synthTimer || channel.hasRealAudio) return;
      const pattern = PLACEHOLDER_PATTERNS[styleKey] || PLACEHOLDER_PATTERNS.bolero;
      let step = 0;

      channel.synthTimer = setInterval(() => {
        if (!audioCtx || audioCtx.state !== 'running' || !isPoweredOn) return;
        const note = pattern.notes[step % pattern.notes.length];
        step += 1;
        if (!note) return;

        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const noteGain = audioCtx.createGain();

        osc.type = pattern.wave;
        osc.frequency.setValueAtTime(note, now);

        const peak = pattern.wave === 'sawtooth' ? 0.14 : 0.24;
        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.exponentialRampToValueAtTime(peak, now + 0.03);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + (pattern.tempoMs / 1000) * 0.92);

        osc.connect(noteGain);
        noteGain.connect(channel.input);
        osc.start(now);
        osc.stop(now + pattern.tempoMs / 1000);
      }, pattern.tempoMs);
    }

    // é carregado o arquivo mp3 em loop via fetch ou elemento audio (funciona também em file://)
    async function loadStationAudio(station, channel) {
      if (!station.audioSrc || !audioCtx) {
        startPlaceholderSynth(channel, station.placeholderStyle);
        return;
      }

      try {
        const response = await fetch(station.audioSrc);
        if (!response.ok) throw new Error('audio missing');
        const arrayBuffer = await response.arrayBuffer();
        const decoded = await audioCtx.decodeAudioData(arrayBuffer);

        const source = audioCtx.createBufferSource();
        source.buffer = decoded;
        source.loop = true;
        source.connect(channel.input);
        source.start(0);
        channel.source = source;
        channel.hasRealAudio = true;
        applyAudioMix();
      } catch (error) {
        // usa-se elemento html audio em loop quando aberto via file://
        const htmlAudio = new Audio(station.audioSrc);
        htmlAudio.loop = true;
        htmlAudio.preload = 'auto';
        htmlAudio.volume = 0;

        htmlAudio.addEventListener('canplaythrough', () => {
          if (channel.hasRealAudio) return;
          channel.htmlAudio = htmlAudio;
          channel.hasRealAudio = true;
          if (isPoweredOn) htmlAudio.play().catch(() => {});
          applyAudioMix();
        }, { once: true });

        htmlAudio.addEventListener('error', () => {
          startPlaceholderSynth(channel, station.placeholderStyle);
        }, { once: true });

        htmlAudio.load();
      }
    }

    // é inicializado o contexto de áudio no primeiro gesto do usuário
    function initContext() {
      if (audioCtx) return;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      audioCtx = new AudioCtx();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);

      // cria-se o gerador contínuo de chiado am
      const staticSource = audioCtx.createBufferSource();
      staticSource.buffer = createStaticBuffer(audioCtx);
      staticSource.loop = true;

      staticFilter = audioCtx.createBiquadFilter();
      staticFilter.type = 'bandpass';
      staticFilter.frequency.setValueAtTime(1650, audioCtx.currentTime);
      staticFilter.Q.setValueAtTime(1.05, audioCtx.currentTime);

      staticGain = audioCtx.createGain();
      staticGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);

      staticSource.connect(staticFilter);
      staticFilter.connect(staticGain);
      staticGain.connect(masterGain);
      staticSource.start(0);

      // são preparados os canais independentes em loop de cada estação
      stations.forEach((station) => {
        const highpass = audioCtx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.setValueAtTime(240, audioCtx.currentTime);

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, audioCtx.currentTime);
        filter.Q.setValueAtTime(1.1, audioCtx.currentTime);

        const gainNode = audioCtx.createGain();
        gainNode.gain.setValueAtTime(0.0001, audioCtx.currentTime);

        highpass.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(masterGain);

        const channel = { input: highpass, filter, gainNode, source: null, htmlAudio: null, synthTimer: null, hasRealAudio: false };
        channels.set(station.id, channel);
        loadStationAudio(station, channel);
      });
    }

    // são atualizados os ganhos de chiado e emissoras sem estalos
    function applyAudioMix() {
      const status = evaluateSignal(currentFrequency, stations);
      if (!audioCtx || !masterGain || !staticGain) return status;

      const now = audioCtx.currentTime;
      const targetMaster = isPoweredOn ? Math.max(0.0001, currentVolume) : 0.0001;
      masterGain.gain.setTargetAtTime(targetMaster, now, 0.04);

      const staticLevel = isPoweredOn ? Math.max(0.012, 0.24 * (1 - status.signalStrength * 0.93)) : 0.0001;
      staticGain.gain.setTargetAtTime(staticLevel, now, 0.04);

      const staticPitch = 1350 + ((currentFrequency - 550) / 1050) * 750;
      staticFilter.frequency.setTargetAtTime(staticPitch, now, 0.05);

      stations.forEach((station) => {
        const channel = channels.get(station.id);
        if (!channel) return;
        const isActive = status.station && status.station.id === station.id;
        const targetGain = isPoweredOn && isActive ? Math.max(0.0001, 0.92 * status.signalStrength) : 0.0001;
        const targetCutoff = isActive ? 1050 + status.signalStrength * 2850 : 900;

        channel.gainNode.gain.setTargetAtTime(targetGain, now, 0.04);
        channel.filter.frequency.setTargetAtTime(targetCutoff, now, 0.05);

        if (channel.htmlAudio) {
          if (isPoweredOn) {
            if (channel.htmlAudio.paused) channel.htmlAudio.play().catch(() => {});
            channel.htmlAudio.volume = Math.max(0, Math.min(1, isActive ? currentVolume * status.signalStrength : 0));
          } else {
            channel.htmlAudio.volume = 0;
          }
        }
      });

      return status;
    }

    // é desbloqueado o áudio para navegadores móveis
    function unlock() {
      initContext();
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      channels.forEach((channel) => {
        if (channel.htmlAudio && isPoweredOn && channel.htmlAudio.paused) {
          channel.htmlAudio.play().catch(() => {});
        }
      });
    }

    return {
      stations,
      setPower(on) {
        isPoweredOn = Boolean(on);
        if (isPoweredOn) unlock();
        return applyAudioMix();
      },
      setVolume(level) {
        currentVolume = Math.max(0, Math.min(1, level));
        return applyAudioMix();
      },
      tune(frequency) {
        currentFrequency = frequency;
        return applyAudioMix();
      },
      getStatus() {
        return evaluateSignal(currentFrequency, stations);
      },
      isPoweredOn() {
        return isPoweredOn;
      }
    };
  }

  global.RADIO_STATIONS = RADIO_STATIONS;
  global.createRadioAudioEngine = createRadioAudioEngine;
})(window);
