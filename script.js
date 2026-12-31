(() => {
  'use strict';

  // =========================================================================
  // CONFIGURATION & PERSONALIZATION
  // =========================================================================
  const SENDER_NAME = 'Jailson';
  const TARGET_YEAR = 2027;
  // Local midnight of January 1, 2027 for whoever opens the link
  const REAL_TARGET_TIME = new Date(TARGET_YEAR, 0, 1, 0, 0, 0, 0).getTime();
  // Reference start of Dec 31, 2026 for smooth New Year's Eve progress bar
  const NYE_START_TIME = new Date(2026, 11, 31, 0, 0, 0, 0).getTime();

  const WISHES = {
    saude: {
      color: '#5ef2b6',
      text: '“Que 2027 te traga saúde plena, energia boa todos os dias e leveza para aproveitar cada instante da vida.” — Jailson 🌿'
    },
    amor: {
      color: '#ff7eb3',
      text: '“Que sua casa e seu coração estejam sempre cheios de afeto, abraços sinceros e pessoas que te fazem bem.” — Jailson 💛'
    },
    alegria: {
      color: '#ffd466',
      text: '“Que nunca faltem motivos para dar boas risadas, celebrar pequenas vitórias e guardar memórias felizes em 2027!” — Jailson ☀️'
    },
    conquistas: {
      color: '#76d7ff',
      text: '“Que portas incríveis se abram no seu caminho e que cada sonho seu saia do papel com muita prosperidade!” — Jailson ✨'
    },
    paz: {
      color: '#d8b4fe',
      text: '“Que a paz seja sua companhia constante, acalmando os dias corridos e iluminando cada passo do seu ano novo.” — Jailson 🕊️'
    }
  };

  // Read optional query parameters: ?para=Maria or ?demo=1
  const params = new URLSearchParams(window.location.search);
  const rawRecipient = (params.get('para') || params.get('nome') || '').trim();
  const recipientName = rawRecipient
    ? rawRecipient.replace(/[<>]/g, '').slice(0, 36)
    : '';
  const autoDemo = params.get('demo') === '1';

  // =========================================================================
  // DOM ELEMENTS
  // =========================================================================
  const body = document.body;
  const themeColorMeta = document.getElementById('themeColorMeta');
  const canvas = document.getElementById('skyCanvas');
  const ctx = canvas.getContext('2d');

  const topPillText = document.getElementById('topPillText');
  const soundToggle = document.getElementById('soundToggle');
  const soundLabel = document.getElementById('soundLabel');
  const openShareBtn = document.getElementById('openShareBtn');

  const envelopeScreen = document.getElementById('envelopeScreen');
  const envelopeVisualBtn = document.getElementById('envelopeVisualBtn');
  const openSurpriseBtn = document.getElementById('openSurpriseBtn');
  const envelopeGreeting = document.getElementById('envelopeGreeting');

  const countdownScreen = document.getElementById('countdownScreen');
  const countdownTitle = document.getElementById('countdownTitle');
  const timerCaption = document.getElementById('timerCaption');
  const timerGrid = document.getElementById('timerGrid');
  const unitDays = document.getElementById('unitDays');
  const valDays = document.getElementById('valDays');
  const valHours = document.getElementById('valHours');
  const valMinutes = document.getElementById('valMinutes');
  const valSeconds = document.getElementById('valSeconds');
  const countdownProgress = document.getElementById('countdownProgress');
  const countdownTargetLabel = document.getElementById('countdownTargetLabel');
  const countdownFireworksBtn = document.getElementById('countdownFireworksBtn');
  const countdownCheersBtn = document.getElementById('countdownCheersBtn');
  const countdownWhatsappBtn = document.getElementById('countdownWhatsappBtn');

  const celebrationScreen = document.getElementById('celebrationScreen');
  const celebrationTitle = document.getElementById('celebrationTitle');
  const wishChips = document.querySelectorAll('.wish-chip');
  const wishOutput = document.getElementById('wishOutput');
  const moreFireworksBtn = document.getElementById('moreFireworksBtn');
  const cheersBtn = document.getElementById('cheersBtn');
  const replyWhatsappBtn = document.getElementById('replyWhatsappBtn');
  const backToCountdownBtn = document.getElementById('backToCountdownBtn');

  const flashOverlay = document.getElementById('flashOverlay');
  const dramaticCountdown = document.getElementById('dramaticCountdown');
  const dramaticNumber = document.getElementById('dramaticNumber');
  const toastBanner = document.getElementById('toastBanner');

  const shareModal = document.getElementById('shareModal');
  const closeShareBtn = document.getElementById('closeShareBtn');
  const recipientInput = document.getElementById('recipientInput');
  const whatsappPreviewMsg = document.getElementById('whatsappPreviewMsg');
  const copyLinkBtn = document.getElementById('copyLinkBtn');
  const sendWhatsappBtn = document.getElementById('sendWhatsappBtn');
  const localFileHint = document.getElementById('localFileHint');

  // =========================================================================
  // STATE
  // =========================================================================
  let currentPhase = 'envelope'; // 'envelope' | 'countdown' | 'celebration'
  let targetTimestamp = REAL_TARGET_TIME;
  let isPreviewMode = false;
  let previewDurationMs = 5000;
  let lastSecondShown = -1;
  let lastDramaticSecond = -1;
  let timerInterval = null;
  let toastTimeout = null;
  let cheersCount = 0;

  // =========================================================================
  // PERSONALIZE COPY WITH RECIPIENT NAME (IF PROVIDED IN URL)
  // =========================================================================
  function applyRecipientPersonalization() {
    if (!recipientName) return;
    envelopeGreeting.textContent = `Oi, ${recipientName}! Você recebeu uma surpresa`;
    countdownTitle.textContent = `Que bom ter você aqui, ${recipientName}`;
    celebrationTitle.textContent = `Feliz 2027, ${recipientName}!`;
    topPillText.textContent = `Para ${recipientName} • de ${SENDER_NAME}`;
    document.title = `🎁 Surpresa de ${SENDER_NAME} para ${recipientName} — 2027`;
  }
  applyRecipientPersonalization();

  // =========================================================================
  // GENTLE WEB AUDIO SYNTHESIZER (Zero external audio dependencies)
  // =========================================================================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      soundToggle.classList.toggle('muted', this.muted);
      soundLabel.textContent = this.muted ? 'Mudo' : 'Som';
      if (!this.muted) {
        this.ensureContext();
        this.playSoftChime(659.25, 0.16, 0.06);
      }
    }

    playSoftChime(freq, duration = 0.55, volume = 0.08, delay = 0, type = 'triangle') {
      const ctxAudio = this.ensureContext();
      if (!ctxAudio) return;

      const now = ctxAudio.currentTime + delay;
      const osc = ctxAudio.createOscillator();
      const gain = ctxAudio.createGain();
      const filter = ctxAudio.createBiquadFilter();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctxAudio.destination);

      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    playEnvelopeOpen() {
      // Warm sparkling major-9th arpeggio
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((n, idx) => {
        this.playSoftChime(n, 0.75, 0.065, idx * 0.07, 'triangle');
      });
    }

    playCountdownTick(secondsLeft) {
      const baseFreq = secondsLeft <= 3 ? 880 : 587.33;
      this.playSoftChime(baseFreq, 0.24, secondsLeft <= 3 ? 0.09 : 0.055, 0, 'sine');
    }

    playFireworkPop(volume = 0.085) {
      const ctxAudio = this.ensureContext();
      if (!ctxAudio) return;

      const now = ctxAudio.currentTime;
      const bufferSize = Math.floor(ctxAudio.sampleRate * 0.22);
      const buffer = ctxAudio.createBuffer(1, bufferSize, ctxAudio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.4);
      }

      const noise = ctxAudio.createBufferSource();
      noise.buffer = buffer;

      const filter = ctxAudio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420 + Math.random() * 500, now);
      filter.Q.setValueAtTime(0.9, now);

      const gain = ctxAudio.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctxAudio.destination);
      noise.start(now);

      // Gentle sparkle overtone
      this.playSoftChime(1046.5 + Math.random() * 480, 0.3, volume * 0.3, 0.02, 'sine');
    }

    playMidnightFanfare() {
      // Radiant joyful New Year celebration chord progression
      const chord1 = [523.25, 659.25, 783.99, 1046.5]; // C major
      const chord2 = [587.33, 739.99, 880.0, 1174.66]; // D major lift
      const chord3 = [659.25, 783.99, 987.77, 1318.51, 1567.98]; // Bright celebratory resolve

      chord1.forEach((n, i) => this.playSoftChime(n, 0.9, 0.065, i * 0.055, 'triangle'));
      chord2.forEach((n, i) => this.playSoftChime(n, 0.95, 0.065, 0.42 + i * 0.055, 'triangle'));
      chord3.forEach((n, i) => this.playSoftChime(n, 1.6, 0.075, 0.88 + i * 0.06, 'sine'));

      setTimeout(() => this.playFireworkPop(), 220);
      setTimeout(() => this.playFireworkPop(), 620);
      setTimeout(() => this.playFireworkPop(), 1080);
    }

    playCheers() {
      // Delicate champagne glass clink
      this.playSoftChime(2093, 0.45, 0.06, 0, 'sine');
      this.playSoftChime(2637, 0.52, 0.05, 0.04, 'sine');
      this.playSoftChime(1567.98, 0.65, 0.04, 0.1, 'triangle');
    }
  }

  const sound = new SoundEngine();

  // =========================================================================
  // SKY CANVAS ENGINE (Cozy Stars & Lanterns -> Vibrant 2027 Fireworks & Confetti)
  // =========================================================================
  const sky = {
    width: 0,
    height: 0,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    stars: [],
    lanterns: [],
    rockets: [],
    sparks: [],
    confetti: [],
    celebrationMode: false,
    lastAutoFireworkAt: 0,
    nextNormalFireworkAt: 0,

    init() {
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.seedAmbient();
      const now = performance.now();
      this.lastAutoFireworkAt = now;
      // Start ambient fireworks gently ~1.2s after opening so the sky feels alive right away
      this.nextNormalFireworkAt = now + 1200;
      this.loop();
    },

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      canvas.width = Math.floor(this.width * this.dpr);
      canvas.height = Math.floor(this.height * this.dpr);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    },

    seedAmbient() {
      const starCount = Math.min(115, Math.max(55, Math.floor(this.width / 12)));
      this.stars = Array.from({ length: starCount }, () => ({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: Math.random() * 1.6 + 0.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.008 + Math.random() * 0.02,
        warm: Math.random() > 0.45
      }));

      const lanternCount = Math.min(20, Math.max(11, Math.floor(this.width / 68)));
      this.lanterns = Array.from({ length: lanternCount }, () => this.createLantern(true));
    },

    createLantern(randomY = false) {
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 30 + Math.random() * 60,
        r: 2.2 + Math.random() * 3.8,
        vy: -(0.18 + Math.random() * 0.34),
        vx: (Math.random() - 0.5) * 0.22,
        swayPhase: Math.random() * Math.PI * 2,
        alpha: 0.28 + Math.random() * 0.52,
        hue: 34 + Math.random() * 18
      };
    },

    launchFirework(targetX, targetY, customColor = null) {
      const x = targetX ?? (this.width * (0.14 + Math.random() * 0.72));
      const y = targetY ?? (this.height * (0.14 + Math.random() * 0.38));
      const startX = x + (Math.random() - 0.5) * 90;
      const startY = this.height + 16;

      const palette = [
        '#ffd466', '#ff7eb3', '#70e1ff', '#fff0b3',
        '#ff9e64', '#b794f6', '#6ef2be', '#ff6b8b'
      ];
      const color = customColor || palette[Math.floor(Math.random() * palette.length)];

      this.rockets.push({
        x: startX,
        y: startY,
        tx: x,
        ty: y,
        vx: (x - startX) / 26,
        vy: (y - startY) / 26,
        color,
        life: 0,
        maxLife: 26
      });
    },

    explode(x, y, primaryColor, count = 56) {
      const secondaryPalette = ['#fff6d6', '#ffd466', '#ff85b3', '#7de2ff'];
      const secondary = secondaryPalette[Math.floor(Math.random() * secondaryPalette.length)];
      const isRing = Math.random() > 0.72;

      for (let i = 0; i < count; i++) {
        const angle = isRing
          ? (Math.PI * 2 * i) / count
          : Math.random() * Math.PI * 2;
        const speed = isRing
          ? 2.8 + Math.random() * 1.1
          : 1.2 + Math.random() * 4.8;

        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.962,
          gravity: 0.048,
          alpha: 1,
          decay: 0.012 + Math.random() * 0.014,
          size: 1.6 + Math.random() * 2.3,
          color: i % 3 === 0 ? secondary : primaryColor,
          twinkle: Math.random() > 0.5
        });
      }

      if (this.celebrationMode && Math.random() > 0.35) {
        sound.playFireworkPop(0.085);
      } else if (!this.celebrationMode && currentPhase === 'countdown') {
        sound.playFireworkPop(0.036);
      }
    },

    burstConfetti(amount = 65) {
      const colors = ['#ffd466', '#fff2bf', '#ff7eb3', '#70e1ff', '#ff9e64', '#6ef2be'];
      for (let i = 0; i < amount; i++) {
        const fromCenter = i < amount * 0.45;
        this.confetti.push({
          x: fromCenter ? this.width * 0.5 + (Math.random() - 0.5) * 140 : Math.random() * this.width,
          y: fromCenter ? this.height * 0.38 : -20 - Math.random() * 120,
          vx: fromCenter ? (Math.random() - 0.5) * 7.5 : (Math.random() - 0.5) * 2.2,
          vy: fromCenter ? -(2.2 + Math.random() * 5.2) : 1.4 + Math.random() * 2.4,
          w: 6 + Math.random() * 6,
          h: 4 + Math.random() * 4,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 0.95
        });
      }
    },

    launchSalvo(count = 5) {
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          this.launchFirework();
        }, i * 240);
      }
    },

    loop() {
      ctx.clearRect(0, 0, this.width, this.height);

      // 1) Twinkling stars
      for (const s of this.stars) {
        s.phase += s.speed;
        const alpha = 0.24 + ((Math.sin(s.phase) + 1) * 0.5) * 0.72;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.warm
          ? `rgba(255, 236, 192, ${alpha.toFixed(3)})`
          : `rgba(220, 232, 255, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      // 2) Warm drifting lanterns / golden fireflies
      const speedBoost = body.classList.contains('final-ten') ? 2.6 : (this.celebrationMode ? 1.55 : 1);
      for (let i = 0; i < this.lanterns.length; i++) {
        const l = this.lanterns[i];
        l.swayPhase += 0.015;
        l.y += l.vy * speedBoost;
        l.x += l.vx + Math.sin(l.swayPhase) * 0.22;

        if (l.y < -30) {
          this.lanterns[i] = this.createLantern(false);
          continue;
        }

        const glowRadius = l.r * (this.celebrationMode ? 5.2 : 4.4);
        const grad = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, glowRadius);
        const hue = this.celebrationMode ? (l.hue + 4) : l.hue;
        grad.addColorStop(0, `hsla(${hue}, 100%, 84%, ${l.alpha})`);
        grad.addColorStop(0.45, `hsla(${hue}, 96%, 64%, ${(l.alpha * 0.45).toFixed(3)})`);
        grad.addColorStop(1, `hsla(${hue}, 96%, 58%, 0)`);

        ctx.beginPath();
        ctx.arc(l.x, l.y, glowRadius, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // 3) Auto fireworks:
      //    - In normal mode: random firework every ~3 seconds
      //    - In 2027 celebration mode: intense grand fireworks every ~1.05s
      const nowTs = performance.now();
      if (this.celebrationMode) {
        if (nowTs - this.lastAutoFireworkAt >= 1050) {
          this.lastAutoFireworkAt = nowTs;
          this.launchFirework();
          if (Math.random() > 0.6) {
            setTimeout(() => this.launchFirework(), 260);
          }
        }
      } else if (nowTs >= this.nextNormalFireworkAt) {
        this.nextNormalFireworkAt = nowTs + 3000;
        this.launchFirework();
      }

      // 4) Update & draw rockets
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.life++;

        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fff5cf';
        ctx.fill();

        // Short luminous trail
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - r.vx * 3.2, r.y - r.vy * 3.2);
        ctx.strokeStyle = 'rgba(255, 224, 146, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (r.life >= r.maxLife) {
          this.explode(r.x, r.y, r.color);
          this.rockets.splice(i, 1);
        }
      }

      // 5) Update & draw firework sparks
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          this.sparks.splice(i, 1);
          continue;
        }

        const flicker = p.twinkle ? (0.65 + Math.random() * 0.35) : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha * flicker);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.restore();
      }

      // 6) Update & draw celebratory confetti
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const c = this.confetti[i];
        c.vx *= 0.99;
        c.vy = Math.min(c.vy + 0.065, 3.6);
        c.x += c.vx + Math.sin(c.rotation) * 0.5;
        c.y += c.vy;
        c.rotation += c.vRot;

        if (c.y > this.height + 30) {
          this.confetti.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rotation);
        ctx.globalAlpha = c.alpha;
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
      }

      requestAnimationFrame(() => this.loop());
    }
  };

  // =========================================================================
  // UI HELPERS
  // =========================================================================
  function showToast(message, duration = 2800) {
    toastBanner.textContent = message;
    toastBanner.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastBanner.classList.remove('show');
    }, duration);
  }

  function pad2(num) {
    return String(Math.max(0, Math.floor(num))).padStart(2, '0');
  }

  function setScreen(phase) {
    currentPhase = phase;
    body.classList.remove('phase-envelope', 'phase-countdown', 'phase-celebration');
    body.classList.add(`phase-${phase}`);

    envelopeScreen.hidden = phase !== 'envelope';
    countdownScreen.hidden = phase !== 'countdown';
    celebrationScreen.hidden = phase !== 'celebration';
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // =========================================================================
  // PHASE TRANSITIONS
  // =========================================================================
  function openSurprise() {
    if (envelopeVisualBtn.classList.contains('opening')) return;

    sound.ensureContext();
    sound.playEnvelopeOpen();
    envelopeVisualBtn.classList.add('opening');

    // Burst golden sparks around the envelope
    const rect = envelopeVisualBtn.getBoundingClientRect();
    sky.explode(rect.left + rect.width / 2, rect.top + rect.height / 2, '#ffd466', 32);

    setTimeout(() => {
      if (autoDemo) {
        startPreviewCountdown();
      } else if (Date.now() >= REAL_TARGET_TIME) {
        enterCelebration(false);
      } else {
        enterCountdown();
      }
    }, 680);
  }

  function enterCountdown() {
    isPreviewMode = false;
    targetTimestamp = REAL_TARGET_TIME;
    lastSecondShown = -1;
    lastDramaticSecond = -1;

    sky.celebrationMode = false;
    body.classList.remove('mode-2027', 'final-ten');
    dramaticCountdown.classList.remove('visible');
    themeColorMeta.setAttribute('content', '#0d1024');
    topPillText.textContent = recipientName
      ? `Para ${recipientName} • de ${SENDER_NAME}`
      : `Surpresa de ${SENDER_NAME}`;
    countdownTargetLabel.textContent = `Meia-noite • ${TARGET_YEAR}`;
    timerCaption.textContent = 'Falta pouco para a virada...';

    setScreen('countdown');
    updateCountdown();

    clearInterval(timerInterval);
    timerInterval = setInterval(updateCountdown, 200);
  }

  function startPreviewCountdown() {
    isPreviewMode = true;
    previewDurationMs = 5000;
    targetTimestamp = Date.now() + previewDurationMs + 200;
    lastSecondShown = -1;
    lastDramaticSecond = -1;

    sky.celebrationMode = false;
    body.classList.remove('mode-2027');
    themeColorMeta.setAttribute('content', '#0d1024');
    countdownTargetLabel.textContent = 'Prévia da virada ✨';
    timerCaption.textContent = 'Segura o coração...';

    setScreen('countdown');
    updateCountdown();

    clearInterval(timerInterval);
    timerInterval = setInterval(updateCountdown, 120);
  }

  function updateCountdown() {
    const now = Date.now();
    const diff = targetTimestamp - now;

    if (diff <= 0) {
      clearInterval(timerInterval);
      dramaticCountdown.classList.remove('visible');
      body.classList.remove('final-ten');
      enterCelebration(isPreviewMode);
      return;
    }

    const totalSeconds = Math.ceil(diff / 1000);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    // Hide Days box automatically when < 24 hours remain for an extra bold New Year's Eve display
    if (days === 0) {
      unitDays.hidden = true;
      timerGrid.classList.add('three-col');
    } else {
      unitDays.hidden = false;
      timerGrid.classList.remove('three-col');
      valDays.textContent = pad2(days);
    }

    valHours.textContent = pad2(hours);
    valMinutes.textContent = pad2(minutes);

    if (seconds !== lastSecondShown) {
      lastSecondShown = seconds;
      valSeconds.textContent = pad2(seconds);
      valSeconds.classList.remove('tick');
      void valSeconds.offsetWidth;
      valSeconds.classList.add('tick');
    }

    // Update luminous progress bar
    let pct = 10;
    if (isPreviewMode) {
      pct = Math.min(100, Math.max(4, ((previewDurationMs - diff) / previewDurationMs) * 100));
    } else if (now >= NYE_START_TIME) {
      const span = REAL_TARGET_TIME - NYE_START_TIME;
      pct = Math.min(99.5, Math.max(6, ((now - NYE_START_TIME) / span) * 100));
    }
    countdownProgress.style.width = `${pct.toFixed(1)}%`;

    // Final 10 seconds excitement!
    if (totalSeconds <= 10) {
      body.classList.add('final-ten');
      timerCaption.textContent = 'Prepare o coração... está chegando!';
      dramaticCountdown.classList.add('visible');

      if (totalSeconds !== lastDramaticSecond) {
        lastDramaticSecond = totalSeconds;
        dramaticNumber.textContent = String(totalSeconds);
        dramaticNumber.classList.remove('pulse-pop');
        void dramaticNumber.offsetWidth;
        dramaticNumber.classList.add('pulse-pop');
        sound.playCountdownTick(totalSeconds);

        // Small rising anticipation sparks in the final seconds
        if (totalSeconds <= 3) {
          sky.explode(
            sky.width * (0.25 + Math.random() * 0.5),
            sky.height * (0.2 + Math.random() * 0.2),
            '#ffd466',
            22
          );
        }
      }
    } else {
      body.classList.remove('final-ten');
      dramaticCountdown.classList.remove('visible');
    }
  }

  function enterCelebration(fromPreview) {
    // 1) Radiant golden transition flash
    flashOverlay.classList.remove('burst');
    void flashOverlay.offsetWidth;
    flashOverlay.classList.add('burst');

    // 2) Full visual & atmospheric transformation
    body.classList.add('mode-2027');
    themeColorMeta.setAttribute('content', '#2b0f3b');
    topPillText.textContent = `🎆 Feliz ${TARGET_YEAR} • de ${SENDER_NAME}`;
    backToCountdownBtn.hidden = !(fromPreview && Date.now() < REAL_TARGET_TIME);

    // 3) Activate celebration sky + grand opening salvo + confetti
    sky.celebrationMode = true;
    sky.launchSalvo(6);
    sky.burstConfetti(90);
    sound.playMidnightFanfare();

    // 4) Reveal transformed 2027 screen
    setScreen('celebration');
  }

  // =========================================================================
  // INTERACTIVE CELEBRATION CONTROLS
  // =========================================================================
  wishChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.wish;
      const wish = WISHES[key];
      if (!wish) return;

      wishChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');

      wishOutput.style.opacity = '0';
      setTimeout(() => {
        wishOutput.textContent = wish.text;
        wishOutput.style.opacity = '1';
      }, 150);

      sound.playSoftChime(880, 0.45, 0.06, 0, 'sine');
      sound.playSoftChime(1174.66, 0.55, 0.05, 0.08, 'triangle');
      sky.launchFirework(
        sky.width * (0.2 + Math.random() * 0.6),
        sky.height * (0.15 + Math.random() * 0.28),
        wish.color
      );
    });
  });

  function triggerFireworksSalvo() {
    sound.ensureContext();
    sky.launchSalvo(4);
    sky.burstConfetti(42);
    showToast(
      currentPhase === 'celebration'
        ? '🎆 Mais brilho para o seu 2027!'
        : '🎆 Fogos no céu rumo a 2027!'
    );
  }

  function triggerCheers() {
    cheersCount++;
    sound.ensureContext();
    sound.playCheers();
    sky.burstConfetti(48);
    sky.explode(sky.width * 0.5, sky.height * 0.26, '#ffe599', 40);
    const toastMsg = cheersCount === 1
      ? (currentPhase === 'celebration'
          ? `🥂 Tim-tim! Um brinde a um 2027 incrível com ${SENDER_NAME}!`
          : `🥂 Tim-tim! Um brinde à chegada de 2027 com ${SENDER_NAME}!`)
      : `🥂 Brinde nº ${cheersCount}! Saúde, paz e muitas alegrias em 2027!`;
    showToast(toastMsg, 3200);
  }

  function openWhatsappHug() {
    const isCelebration = currentPhase === 'celebration';
    const closing = isCelebration
      ? 'Feliz 2027 pra você também! 🎆🥂✨'
      : 'Que venha 2027! 🎆🥂✨';
    const replyText = recipientName
      ? `Oi ${SENDER_NAME}! Aqui é ${recipientName} 💛 Acabei de abrir sua surpresa de Ano Novo e amei! ${closing}`
      : `Oi ${SENDER_NAME}! 💛 Acabei de abrir sua surpresa de Ano Novo e amei demais! ${closing}`;
    const url = `https://wa.me/?text=${encodeURIComponent(replyText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  moreFireworksBtn.addEventListener('click', triggerFireworksSalvo);
  cheersBtn.addEventListener('click', triggerCheers);
  replyWhatsappBtn.addEventListener('click', openWhatsappHug);

  countdownFireworksBtn.addEventListener('click', triggerFireworksSalvo);
  countdownCheersBtn.addEventListener('click', triggerCheers);
  countdownWhatsappBtn.addEventListener('click', openWhatsappHug);

  // Tap anywhere on the sky (during countdown or celebration) to launch custom fireworks
  document.addEventListener('pointerdown', (e) => {
    if (currentPhase !== 'celebration' && currentPhase !== 'countdown') return;
    if (!shareModal.hidden) return;
    if (e.target.closest('button, a, input, .glass-card, .modal-card')) return;

    sound.ensureContext();
    sky.explode(e.clientX, e.clientY, null, 48);
    sound.playFireworkPop(0.08);
  });

  // =========================================================================
  // SHARE / PERSONALIZE WHATSAPP LINK MODAL
  // =========================================================================
  function buildShareData() {
    const name = recipientInput.value.trim();
    const isLocal = window.location.protocol === 'file:';
    const baseUrl = window.location.href.split('?')[0].split('#')[0];
    const finalUrl = name
      ? `${baseUrl}?para=${encodeURIComponent(name)}`
      : baseUrl;

    const greeting = name ? `Oi, ${name}!` : 'Oi!';
    const message = isLocal
      ? `${greeting} Preparei uma surpresa de Ano Novo especial pra você 🎁✨ (cole aqui o seu link publicado)`
      : `${greeting} Preparei uma surpresa de Ano Novo especial pra você 🎁✨ Abre aqui antes da virada:\n${finalUrl}`;

    return { finalUrl, message, isLocal };
  }

  function refreshSharePreview() {
    const { message, isLocal } = buildShareData();
    whatsappPreviewMsg.textContent = message;
    localFileHint.hidden = !isLocal;
  }

  function openShareModal() {
    recipientInput.value = recipientName || '';
    refreshSharePreview();
    shareModal.hidden = false;
    setTimeout(() => recipientInput.focus(), 60);
  }

  function closeShareModal() {
    shareModal.hidden = true;
  }

  openShareBtn.addEventListener('click', openShareModal);
  closeShareBtn.addEventListener('click', closeShareModal);
  shareModal.addEventListener('click', (e) => {
    if (e.target === shareModal) closeShareModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !shareModal.hidden) closeShareModal();
  });
  recipientInput.addEventListener('input', refreshSharePreview);

  copyLinkBtn.addEventListener('click', async () => {
    const { finalUrl, isLocal } = buildShareData();
    if (isLocal) {
      showToast('Publique o site para gerar um link clicável no WhatsApp ✨', 3400);
      return;
    }
    try {
      await navigator.clipboard.writeText(finalUrl);
      showToast('📋 Link surpresa copiado! Agora é só colar no WhatsApp.');
    } catch {
      showToast('Selecione e copie o link na prévia acima ✨');
    }
  });

  sendWhatsappBtn.addEventListener('click', () => {
    const { message } = buildShareData();
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  });

  // =========================================================================
  // MAIN EVENT BINDINGS & INIT
  // =========================================================================
  openSurpriseBtn.addEventListener('click', openSurprise);
  envelopeVisualBtn.addEventListener('click', openSurprise);
  soundToggle.addEventListener('click', () => sound.toggleMute());
  backToCountdownBtn.addEventListener('click', enterCountdown);

  // Initialize animated sky immediately
  sky.init();
})();
