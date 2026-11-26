// módulo de interface tátil do rádio am valvulado estilo anos 1960
(function (global) {
  const MIN_FREQ = 550;
  const MAX_FREQ = 1600;
  const FREQ_SPAN = MAX_FREQ - MIN_FREQ;
  const MAJOR_TICKS = [600, 700, 800, 900, 1000, 1100, 1200, 1400, 1600];

  // é convertida uma frequência em porcentagem horizontal no visor do dial
  function freqToPercent(freq) {
    return ((freq - MIN_FREQ) / FREQ_SPAN) * 100;
  }

  // é construída a régua de marcações do dial am
  function buildScaleMarkup(stations) {
    const minorTicks = [];
    for (let f = MIN_FREQ; f <= MAX_FREQ; f += 25) {
      const isMajor = MAJOR_TICKS.includes(f);
      const left = freqToPercent(f).toFixed(2);
      const label = isMajor ? `<span class="radio-tick-label">${f}</span>` : '';
      minorTicks.push(`<span class="radio-tick ${isMajor ? 'is-major' : ''}" style="left:${left}%">${label}</span>`);
    }

    const stationMarkers = stations.map((station) => {
      const left = freqToPercent(station.frequency).toFixed(2);
      const shortName = station.name.replace('Rádio ', '').split(' ')[0];
      return `<button type="button" class="radio-station-pin" style="left:${left}%" data-freq="${station.frequency}" title="${station.name} (${station.frequency} kHz)"><i></i><span>${shortName}</span></button>`;
    });

    return `${minorTicks.join('')}${stationMarkers.join('')}`;
  }

  // é montado o componente completo do rádio am interativo
  function buildVintageRadio() {
    const stations = global.RADIO_STATIONS || [];
    const engine = typeof global.createRadioAudioEngine === 'function'
      ? global.createRadioAudioEngine(stations)
      : null;

    let isOn = false;
    let frequency = 860;
    let volume = 0.72;
    let tuningAngle = 0;
    let lockedStationId = null;

    const root = document.createElement('div');
    root.className = 'vintage-radio';
    root.dataset.power = 'off';

    root.innerHTML = `
      <div class="radio-top">
        <div class="radio-grille" aria-hidden="true">
          <span></span><span></span><span></span><span></span>
        </div>
        <div class="radio-badge">
          <span class="radio-brand">SOBRAL · ONDA MÉDIA</span>
          <div class="radio-top-controls">
            <div class="radio-eye" aria-hidden="true" title="Indicador de sinal (Olho Mágico)">
              <span class="radio-eye-core"></span>
            </div>
            <button type="button" class="radio-power-btn" aria-pressed="false">
              <span class="radio-power-dot"></span>
              <span class="radio-power-label">Desligado</span>
            </button>
          </div>
        </div>
      </div>

      <div class="radio-dial-bezel">
        <div class="radio-dial-glass" role="group" aria-label="Visor de sintonia AM">
          <div class="radio-scale">${buildScaleMarkup(stations)}</div>
          <div class="radio-needle" aria-hidden="true"></div>
          <span class="radio-band-tag" aria-hidden="true">kHz · AM</span>
        </div>
      </div>

      <div class="radio-controls">
        <div class="radio-knob-group">
          <div class="radio-knob-wrap">
            <div class="radio-knob" id="radio-tuning-knob" role="slider" tabindex="0"
              aria-label="Sintonia AM em quilohertz" aria-valuemin="${MIN_FREQ}" aria-valuemax="${MAX_FREQ}" aria-valuenow="${frequency}">
              <span class="radio-knob-indicator"></span>
            </div>
          </div>
          <span class="radio-knob-title">Sintonia</span>
          <span class="radio-knob-readout" id="radio-freq-readout">${frequency} kHz</span>
        </div>

        <div class="radio-knob-group">
          <div class="radio-knob-wrap">
            <div class="radio-knob" id="radio-volume-knob" role="slider" tabindex="0"
              aria-label="Volume do rádio" aria-valuemin="0" aria-valuemax="100" aria-valuenow="72">
              <span class="radio-knob-indicator"></span>
            </div>
          </div>
          <span class="radio-knob-title">Volume</span>
          <span class="radio-knob-readout" id="radio-vol-readout">72%</span>
        </div>
      </div>

      <div class="radio-display" aria-live="polite">
        <div class="radio-display-meta">
          <span class="radio-status-pill" id="radio-status-pill">DESLIGADO</span>
          <span class="radio-freq-badge" id="radio-freq-badge">AM · ${frequency} kHz</span>
        </div>
        <h3 class="radio-station-name" id="radio-station-name">Rádio AM Sobral · Anos 60</h3>
        <p class="radio-station-desc" id="radio-station-desc">Ligue o aparelho ou gire o botão de sintonia para buscar as emissoras históricas no dial.</p>
      </div>
    `;

    const powerBtn = root.querySelector('.radio-power-btn');
    const powerLabel = root.querySelector('.radio-power-label');
    const dialGlass = root.querySelector('.radio-dial-glass');
    const needle = root.querySelector('.radio-needle');
    const eyeCore = root.querySelector('.radio-eye-core');
    const tuningKnob = root.querySelector('#radio-tuning-knob');
    const volumeKnob = root.querySelector('#radio-volume-knob');
    const freqReadout = root.querySelector('#radio-freq-readout');
    const volReadout = root.querySelector('#radio-vol-readout');
    const statusPill = root.querySelector('#radio-status-pill');
    const freqBadge = root.querySelector('#radio-freq-badge');
    const stationName = root.querySelector('#radio-station-name');
    const stationDesc = root.querySelector('#radio-station-desc');
    const stationPins = root.querySelectorAll('.radio-station-pin');

    // é atualizado o estado visual do dial, olho mágico, botões e painel editorial
    function syncUI(status) {
      const roundedFreq = Math.round(frequency);
      const pct = freqToPercent(frequency);
      const volPct = Math.round(volume * 100);
      const volAngle = -135 + volume * 270;

      root.dataset.power = isOn ? 'on' : 'off';
      powerBtn.setAttribute('aria-pressed', String(isOn));
      powerLabel.textContent = isOn ? 'Ligado' : 'Ligar';

      // posiciona-se a agulha respeitando a margem interna de 14px da régua
      needle.style.left = `calc(14px + (100% - 28px) * ${(pct / 100).toFixed(4)})`;
      tuningKnob.style.transform = `rotate(${tuningAngle.toFixed(1)}deg)`;
      tuningKnob.setAttribute('aria-valuenow', String(roundedFreq));
      freqReadout.textContent = `${roundedFreq} kHz`;

      volumeKnob.style.transform = `rotate(${volAngle.toFixed(1)}deg)`;
      volumeKnob.setAttribute('aria-valuenow', String(volPct));
      volReadout.textContent = volPct === 0 ? 'Mudo' : `${volPct}%`;

      freqBadge.textContent = `AM · ${roundedFreq} kHz`;

      const strength = isOn && status ? status.signalStrength : 0;
      const eyeGlow = isOn ? (0.3 + strength * 0.7) : 0;
      eyeCore.style.opacity = eyeGlow.toFixed(2);
      eyeCore.style.transform = `scale(${(0.55 + strength * 0.45).toFixed(2)})`;
      root.dataset.signal = isOn ? (strength >= 0.85 ? 'strong' : strength >= 0.4 ? 'tuning' : 'static') : 'off';

      stationPins.forEach((pin) => {
        const pinFreq = Number(pin.dataset.freq);
        const active = isOn && status && status.station && status.station.frequency === pinFreq && strength >= 0.4;
        pin.classList.toggle('is-active', Boolean(active));
      });

      if (!isOn) {
        statusPill.textContent = 'DESLIGADO';
        stationName.textContent = 'Rádio AM Sobral · Anos 60';
        stationDesc.textContent = 'Ligue o aparelho ou gire o botão de sintonia para buscar as emissoras históricas no dial.';
        lockedStationId = null;
        return;
      }

      if (status && status.station && strength >= 0.4) {
        statusPill.textContent = strength >= 0.85 ? 'NO AR · SINAL FORTE' : 'SINTONIZANDO...';
        stationName.textContent = status.station.name;
        stationDesc.textContent = status.station.description;

        // dispara-se feedback tátil discreto no instante em que a estação trava no centro
        if (strength >= 0.92 && lockedStationId !== status.station.id) {
          lockedStationId = status.station.id;
          if (navigator.vibrate) navigator.vibrate(10);
        }
      } else {
        statusPill.textContent = 'FORA DE SINTONIA';
        stationName.textContent = 'Buscando sinal...';
        stationDesc.textContent = 'Gire o botão de sintonia ou arraste a agulha pelo dial até localizar uma emissora de Sobral.';
        lockedStationId = null;
      }
    }

    // é garantido que o rádio ligue automaticamente e atualize a interface na primeira interação
    function ensurePoweredOn() {
      if (isOn) return;
      isOn = true;
      let status = null;
      if (engine) {
        engine.setVolume(volume);
        engine.setPower(true);
        status = engine.tune(frequency);
      }
      syncUI(status);
    }

    // é aplicada uma nova frequência dentro da faixa am
    function setFrequency(nextFreq, angleDelta = null) {
      const clamped = Math.max(MIN_FREQ, Math.min(MAX_FREQ, nextFreq));
      const delta = clamped - frequency;
      frequency = clamped;
      tuningAngle += angleDelta !== null ? angleDelta : delta * 1.4;
      const status = engine ? engine.tune(frequency) : null;
      syncUI(status);
    }

    // é aplicado o novo nível de volume entre 0 e 1
    function setVolume(nextVol) {
      volume = Math.max(0, Math.min(1, nextVol));
      const status = engine ? engine.setVolume(volume) : null;
      syncUI(status);
    }

    // alterna-se o estado ligado/desligado do aparelho
    powerBtn.addEventListener('click', () => {
      isOn = !isOn;
      if (engine) {
        engine.setVolume(volume);
        const status = engine.setPower(isOn);
        syncUI(isOn ? engine.tune(frequency) : status);
      } else {
        syncUI(null);
      }
    });

    // é vinculada a interação híbrida de arraste linear com listeners globais seguros
    function bindRotaryKnob(el, onDelta) {
      let dragging = false;
      let activePointerId = null;
      let lastX = 0;
      let lastY = 0;

      const onMove = (e) => {
        if (!dragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
        const dx = e.clientX - lastX;
        const dy = lastY - e.clientY;
        lastX = e.clientX;
        lastY = e.clientY;
        const combined = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
        if (combined !== 0) onDelta(combined);
      };

      const stopDrag = (e) => {
        if (!dragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
        dragging = false;
        activePointerId = null;
        el.classList.remove('is-dragging');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', stopDrag);
        window.removeEventListener('pointercancel', stopDrag);
      };

      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        ensurePoweredOn();
        dragging = true;
        activePointerId = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
        el.classList.add('is-dragging');
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* captura opcional */ }
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerup', stopDrag, { passive: true });
        window.addEventListener('pointercancel', stopDrag, { passive: true });
      });
    }

    bindRotaryKnob(tuningKnob, (deltaPx) => {
      setFrequency(frequency + deltaPx * 2.2, deltaPx * 2.8);
    });

    bindRotaryKnob(volumeKnob, (deltaPx) => {
      setVolume(volume + deltaPx * 0.0055);
    });

    // suporta-se a roda do mouse nos botões no desktop
    tuningKnob.addEventListener('wheel', (e) => {
      e.preventDefault();
      ensurePoweredOn();
      const step = e.deltaY < 0 ? 12 : -12;
      setFrequency(frequency + step);
    }, { passive: false });

    volumeKnob.addEventListener('wheel', (e) => {
      e.preventDefault();
      ensurePoweredOn();
      const step = e.deltaY < 0 ? 0.05 : -0.05;
      setVolume(volume + step);
    }, { passive: false });

    // suporta-se navegação via teclado para acessibilidade
    tuningKnob.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        ensurePoweredOn();
        setFrequency(frequency + 10);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        ensurePoweredOn();
        setFrequency(frequency - 10);
      }
    });

    volumeKnob.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        ensurePoweredOn();
        setVolume(volume + 0.05);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        ensurePoweredOn();
        setVolume(volume - 0.05);
      }
    });

    // permite-se arrastar diretamente a agulha sobre o visor do dial
    function freqFromDialPointer(e) {
      const rect = dialGlass.getBoundingClientRect();
      const usableLeft = rect.left + 14;
      const usableWidth = Math.max(1, rect.width - 28);
      const ratio = Math.max(0, Math.min(1, (e.clientX - usableLeft) / usableWidth));
      return MIN_FREQ + ratio * FREQ_SPAN;
    }

    let dialDragging = false;
    const onDialMove = (e) => {
      if (!dialDragging) return;
      setFrequency(freqFromDialPointer(e));
    };
    const stopDialDrag = () => {
      dialDragging = false;
      window.removeEventListener('pointermove', onDialMove);
      window.removeEventListener('pointerup', stopDialDrag);
      window.removeEventListener('pointercancel', stopDialDrag);
    };

    dialGlass.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.radio-station-pin')) return;
      e.preventDefault();
      ensurePoweredOn();
      dialDragging = true;
      try { dialGlass.setPointerCapture(e.pointerId); } catch (err) { /* captura opcional */ }
      setFrequency(freqFromDialPointer(e));
      window.addEventListener('pointermove', onDialMove, { passive: true });
      window.addEventListener('pointerup', stopDialDrag, { passive: true });
      window.addEventListener('pointercancel', stopDialDrag, { passive: true });
    });

    // permite-se tocar em um marcador para deslizar direto até a emissora
    stationPins.forEach((pin) => {
      pin.addEventListener('click', () => {
        ensurePoweredOn();
        const targetFreq = Number(pin.dataset.freq);
        if (typeof gsap !== 'undefined') {
          const proxy = { f: frequency };
          gsap.to(proxy, {
            f: targetFreq,
            duration: 0.45,
            ease: 'power2.out',
            onUpdate: () => setFrequency(proxy.f)
          });
        } else {
          setFrequency(targetFreq);
        }
      });
    });

    syncUI(engine ? engine.getStatus() : null);
    return root;
  }

  global.buildVintageRadio = buildVintageRadio;
})(window);
