// módulo responsável pela linha tracejada orgânica guiada pelo scroll
(function (global) {
  const MOBILE_BREAKPOINT = 768;
  const RESIZE_DEBOUNCE_MS = 160;
  const PATH_SAMPLES = 220;
  const INITIAL_VIEWPORT_LEAD = 0.62;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // é criado um elemento svg com atributos informados
  function createSvgElement(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, String(value)));
    return el;
  }

  // são coletados os pontos-âncora relativos ao container principal
  function collectAnchorPoints(container, isMobile) {
    const containerRect = container.getBoundingClientRect();
    const width = container.clientWidth;
    const height = container.scrollHeight;
    const sections = Array.from(container.querySelectorAll('section, footer'));

    // define-se a alternância orgânica entre esquerda e direita em qualquer largura de tela
    const desktopColumns = [0.22, 0.14, 0.86, 0.16, 0.84, 0.14, 0.86, 0.5];
    const mobileColumns = [0.18, 0.88, 0.12, 0.9, 0.1, 0.88, 0.12, 0.5];
    const columns = isMobile ? mobileColumns : desktopColumns;

    const points = [{ x: width * columns[0], y: 0 }];

    sections.forEach((section, index) => {
      const rect = section.getBoundingClientRect();
      const top = Math.max(0, rect.top - containerRect.top);
      const ratio = columns[(index + 1) % columns.length];

      // posiciona-se a curva principal na transição entre seções e margens laterais
      points.push({ x: width * ratio, y: top + rect.height * (isMobile ? 0.36 : 0.5) });

      // insere-se um ponto intermediário no lado oposto em seções altas para manter o movimento fluido
      if (rect.height > (isMobile ? 640 : 900)) {
        const oppositeRatio = ratio < 0.5
          ? (isMobile ? 0.88 : 0.82)
          : (isMobile ? 0.12 : 0.18);
        points.push({ x: width * oppositeRatio, y: top + rect.height * (isMobile ? 0.78 : 0.84) });
      }
    });

    points.push({ x: width * 0.5, y: height });
    return points;
  }

  // é gerado um caminho suave com curvas bézier cúbicas entre os pontos-âncora
  function buildCubicPath(points) {
    if (points.length < 2) return '';
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const deltaY = curr.y - prev.y;
      const cp1Y = prev.y + deltaY * 0.45;
      const cp2Y = curr.y - deltaY * 0.45;

      d += ` C ${prev.x.toFixed(1)} ${cp1Y.toFixed(1)}, ${curr.x.toFixed(1)} ${cp2Y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
    }

    return d;
  }

  // é inicializada a linha tracejada orgânica acoplada ao container e ao svg
  function initScrollThread(containerSelector, svgSelector) {
    const container = document.querySelector(containerSelector);
    const svg = document.querySelector(svgSelector);
    if (!container || !svg) return null;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let maskPath = null;
    let tipCircle = null;
    let totalLength = 0;
    let containerHeight = 0;
    let lengthSamples = [];
    let revealTween = null;
    let themeTriggers = [];
    let rafId = null;
    let currentProgress = 0;
    let targetProgress = 0;
    let resizeTimer = null;
    let lastSizeKey = '';

    // é gerada a tabela de amostragem para mapear coordenada y em comprimento real do traço
    function buildLengthLookup() {
      lengthSamples = [];
      if (!maskPath || totalLength <= 0) return;
      for (let i = 0; i <= PATH_SAMPLES; i++) {
        const len = (totalLength * i) / PATH_SAMPLES;
        const pt = maskPath.getPointAtLength(len);
        lengthSamples.push({ y: pt.y, len });
      }
    }

    // é obtido por busca binária o comprimento do caminho correspondente à altura alvo
    function getLengthAtY(targetY) {
      if (!lengthSamples.length) return 0;
      if (targetY <= lengthSamples[0].y) return lengthSamples[0].len;
      const last = lengthSamples[lengthSamples.length - 1];
      if (targetY >= last.y) return last.len;

      let low = 0;
      let high = lengthSamples.length - 1;
      while (low < high - 1) {
        const mid = (low + high) >> 1;
        if (lengthSamples[mid].y <= targetY) low = mid;
        else high = mid;
      }

      const a = lengthSamples[low];
      const b = lengthSamples[high];
      const span = b.y - a.y || 1;
      const ratio = (targetY - a.y) / span;
      return a.len + (b.len - a.len) * ratio;
    }

    // é atualizado o traço visível e a ponta circular mantendo o avanço na zona de leitura
    function applyProgress(progress) {
      if (!maskPath || !tipCircle || totalLength <= 0) return;
      const clamped = Math.max(0, Math.min(1, progress));
      const maxScroll = Math.max(0, containerHeight - window.innerHeight);
      const scrollY = clamped * maxScroll;
      const viewportLead = INITIAL_VIEWPORT_LEAD + clamped * (1 - INITIAL_VIEWPORT_LEAD);
      const targetY = Math.min(containerHeight, scrollY + window.innerHeight * viewportLead);
      const drawnLength = getLengthAtY(targetY);

      maskPath.style.strokeDashoffset = String(Math.max(0, totalLength - drawnLength));

      const point = maskPath.getPointAtLength(drawnLength);
      tipCircle.setAttribute('cx', point.x.toFixed(1));
      tipCircle.setAttribute('cy', point.y.toFixed(1));
      tipCircle.style.opacity = drawnLength < totalLength - 2 ? '1' : '0';
    }

    // é aplicado o tema claro ou escuro à linha conforme a seção ativa
    function setThreadTheme(theme) {
      svg.dataset.theme = theme === 'dark' ? 'dark' : 'light';
    }

    // são removidos triggers e animações anteriores antes de reconstruir
    function cleanupAnimations() {
      if (revealTween) {
        if (revealTween.scrollTrigger) revealTween.scrollTrigger.kill();
        revealTween.kill();
        revealTween = null;
      }
      themeTriggers.forEach((trigger) => trigger.kill());
      themeTriggers = [];
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    // são configurados os gatilhos de troca de cor para seções escuras
    function bindThemeTriggers() {
      if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
      const darkSections = container.querySelectorAll('[data-theme="dark"], .on-dark');

      darkSections.forEach((section) => {
        const trigger = ScrollTrigger.create({
          trigger: section,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => setThreadTheme('dark'),
          onEnterBack: () => setThreadTheme('dark'),
          onLeave: () => setThreadTheme('light'),
          onLeaveBack: () => setThreadTheme('light')
        });
        themeTriggers.push(trigger);
      });
    }

    // é sincronizado o desenho da máscara com o scroll via gsap ou fallback lerp
    function bindScrollAnimation() {
      if (reducedMotionQuery.matches) {
        maskPath.style.strokeDashoffset = '0';
        tipCircle.style.opacity = '0';
        return;
      }

      const maxScroll = Math.max(1, containerHeight - window.innerHeight);
      const initialProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      applyProgress(initialProgress);

      if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        const state = { progress: initialProgress };
        revealTween = gsap.to(state, {
          progress: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: container,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.6,
            onUpdate: (self) => applyProgress(self.progress)
          }
        });
        bindThemeTriggers();
        ScrollTrigger.refresh();
        return;
      }

      // aplica-se interpolação linear em 60fps caso gsap não esteja disponível
      currentProgress = initialProgress;
      const syncScrollProgress = () => {
        targetProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
        currentProgress += (targetProgress - currentProgress) * 0.12;
        applyProgress(currentProgress);
        rafId = requestAnimationFrame(syncScrollProgress);
      };
      rafId = requestAnimationFrame(syncScrollProgress);
    }

    // é reconstruído o svg com as dimensões reais do container
    function rebuild(force = false) {
      const width = container.clientWidth;
      containerHeight = container.scrollHeight;
      const sizeKey = `${width}x${containerHeight}`;
      if (!force && sizeKey === lastSizeKey) return;
      lastSizeKey = sizeKey;

      cleanupAnimations();

      const isMobile = window.innerWidth < MOBILE_BREAKPOINT;
      const points = collectAnchorPoints(container, isMobile);
      const pathData = buildCubicPath(points);

      svg.setAttribute('width', String(width));
      svg.setAttribute('height', String(containerHeight));
      svg.setAttribute('viewBox', `0 0 ${width} ${containerHeight}`);
      svg.innerHTML = '';

      const defs = createSvgElement('defs');
      const mask = createSvgElement('mask', {
        id: 'scroll-thread-mask',
        maskUnits: 'userSpaceOnUse',
        x: 0,
        y: 0,
        width,
        height: containerHeight
      });

      // é montado o caminho branco contínuo que revela os tracinhos via máscara
      maskPath = createSvgElement('path', {
        id: 'scroll-thread-mask-path',
        d: pathData,
        fill: 'none',
        stroke: '#ffffff',
        'stroke-width': isMobile ? 5 : 6,
        'stroke-linecap': 'round'
      });

      mask.appendChild(maskPath);
      defs.appendChild(mask);
      svg.appendChild(defs);

      const visiblePath = createSvgElement('path', {
        id: 'scroll-thread-line',
        class: 'scroll-thread-line',
        d: pathData,
        fill: 'none',
        'stroke-dasharray': isMobile ? '5 7' : '6 8',
        'stroke-linecap': 'round',
        mask: 'url(#scroll-thread-mask)'
      });

      tipCircle = createSvgElement('circle', {
        id: 'scroll-thread-tip',
        class: 'scroll-thread-tip',
        r: isMobile ? 3.2 : 4,
        cx: points[0].x.toFixed(1),
        cy: points[0].y.toFixed(1)
      });

      svg.appendChild(visiblePath);
      svg.appendChild(tipCircle);

      // é calculado o comprimento total do caminho svg e sua tabela de alturas
      totalLength = maskPath.getTotalLength();
      maskPath.style.strokeDasharray = `${totalLength}`;
      maskPath.style.strokeDashoffset = reducedMotionQuery.matches ? '0' : `${totalLength}`;
      buildLengthLookup();

      bindScrollAnimation();
    }

    // é agendado o recálculo com debounce para evitar excesso de trabalho no resize
    function scheduleRebuild() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => rebuild(false), RESIZE_DEBOUNCE_MS);
    }

    const resizeObserver = new ResizeObserver(scheduleRebuild);
    resizeObserver.observe(container);
    window.addEventListener('resize', scheduleRebuild, { passive: true });
    window.addEventListener('orientationchange', () => rebuild(true), { passive: true });
    reducedMotionQuery.addEventListener('change', () => rebuild(true));

    rebuild(true);

    return {
      refresh: () => rebuild(true),
      destroy: () => {
        cleanupAnimations();
        resizeObserver.disconnect();
        window.removeEventListener('resize', scheduleRebuild);
      }
    };
  }

  global.initScrollThread = initScrollThread;
})(window);
