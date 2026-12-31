(() => {
  'use strict';

  // =========================================================================
  // CONFIGURATION & NAME PARAMETER (?n=Jailson / ?para=...)
  // =========================================================================
  const DEFAULT_NAME = 'Jailson';
  const TARGET_YEAR = 2027;
  const REAL_TARGET_TIME = new Date(TARGET_YEAR, 0, 1, 0, 0, 0, 0).getTime();

  const params = new URLSearchParams(window.location.search);
  const rawName = (params.get('n') || params.get('nome') || params.get('para') || '').trim();
  let senderName = rawName
    ? rawName.replace(/[-_+]+/g, ' ').replace(/[<>]/g, '').trim().slice(0, 40)
    : DEFAULT_NAME;
  if (!senderName) senderName = DEFAULT_NAME;

  const isDemoMode = params.get('demo') === '1';

  // =========================================================================
  // DOM ELEMENTS
  // =========================================================================
  const body = document.body;
  const canvas = document.getElementById('fireworksCanvas');
  const ctx = canvas.getContext('2d');

  const curtainOverlay = document.getElementById('curtainOverlay');
  const openDoorBtn = document.getElementById('openDoorBtn');
  const soundToggle = document.getElementById('soundToggle');
  const soundIcon = document.getElementById('soundIcon');
  const toastBanner = document.getElementById('toastBanner');
  const flashOverlay = document.getElementById('flashOverlay');
  const dramaticCountdown = document.getElementById('dramaticCountdown');
  const dramaticNumber = document.getElementById('dramaticNumber');

  const leftRailTrack = document.getElementById('leftRailTrack');
  const rightRailTrack = document.getElementById('rightRailTrack');

  const colorfulNameEl = document.getElementById('colorfulName');
  const closingSignatureEl = document.getElementById('closingSignature');
  const countdownBox = document.getElementById('countdownBox');
  const midnightBanner = document.getElementById('midnightBanner');
  const poemHighlight = document.getElementById('poemHighlight');
  const cdDays = document.getElementById('cdDays');
  const cdHours = document.getElementById('cdHours');
  const cdMins = document.getElementById('cdMins');
  const cdSecs = document.getElementById('cdSecs');

  const fireworksBtn = document.getElementById('fireworksBtn');
  const cheersBtn = document.getElementById('cheersBtn');
  const shareWhatsappMainBtn = document.getElementById('shareWhatsappMainBtn');
  const nameBarForm = document.getElementById('nameBarForm');
  const customNameInput = document.getElementById('customNameInput');

  // =========================================================================
  // STATE
  // =========================================================================
  let doorsOpened = false;
  let celebrationMode = false;
  let targetTimestamp = REAL_TARGET_TIME;
  let timerId = null;
  let lastDramaticSec = -1;
  let toastTimer = null;
  let cheersCount = 0;

  // =========================================================================
  // RENDER COLORFUL 3D SENDER NAME & SIDE MARQUEE ICONS
  // =========================================================================
  function renderSenderName(name) {
    senderName = name.trim() || DEFAULT_NAME;
    colorfulNameEl.innerHTML = '';
    colorfulNameEl.setAttribute('aria-label', senderName);

    const words = senderName.split(/\s+/);
    let colorIdx = 0;

    words.forEach((word, wIdx) => {
      const wordWrap = document.createElement('span');
      wordWrap.style.display = 'inline-block';
      wordWrap.style.margin = '0 6px';

      for (const ch of word) {
        const span = document.createElement('span');
        span.className = `char c-${colorIdx % 8}`;
        span.textContent = ch;
        wordWrap.appendChild(span);
        colorIdx++;
      }

      colorfulNameEl.appendChild(wordWrap);
      if (wIdx < words.length - 1 && words.length <= 2) {
        colorfulNameEl.appendChild(document.createTextNode(' '));
      }
    });

    closingSignatureEl.textContent = senderName;
    document.title = `${senderName} deseja a você um Feliz Ano Novo ${TARGET_YEAR} 🎆`;
  }

  function buildSideRails() {
    // Festive universal celebration icons (no feminine/floral clutter)
    const icons = ['🎉', '🎆', '⭐', '🎁', '🥂', '🎊', '✨', '🏆', '🎈', '🍾'];
    const doubled = [...icons, ...icons, ...icons, ...icons];

    const fillTrack = (el, list) => {
      el.innerHTML = '';
      list.forEach((icon) => {
        const span = document.createElement('span');
        span.textContent = icon;
        el.appendChild(span);
      });
    };

    fillTrack(leftRailTrack, doubled);
    fillTrack(rightRailTrack, [...doubled].reverse());
  }

  renderSenderName(senderName);
  buildSideRails();

  // =========================================================================
  // WEB AUDIO FIREWORKS & CELEBRATION SOUND ENGINE
  // =========================================================================
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggle() {
      this.muted = !this.muted;
      soundIcon.textContent = this.muted ? '🔇' : '🔊';
      if (!this.muted) {
        this.ensure();
        this.tone(784, 0.16, 0.06);
      }
    }

    tone(freq, dur = 0.4, vol = 0.07, delay = 0, type = 'triangle') {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    playDoorOpen() {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
        this.tone(n, 0.55, 0.075, i * 0.07, 'triangle');
      });
    }

    playFireworkBurst(volume = 0.085) {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;

      // Crisp firework crackle burst
      const len = Math.floor(ac.sampleRate * 0.28);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.1);
        const crackle = Math.random() > 0.85 ? 1.5 : 0.7;
        ch[i] = (Math.random() * 2 - 1) * env * crackle;
      }

      const src = ac.createBufferSource();
      src.buffer = buf;

      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(380 + Math.random() * 520, now);
      filter.Q.setValueAtTime(0.75, now);

      const gain = ac.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
    }

    playTick(sec) {
      this.tone(sec <= 3 ? 987.77 : 659.25, 0.22, sec <= 3 ? 0.095 : 0.06, 0, 'sine');
    }

    playCheers() {
      this.tone(2093, 0.42, 0.065, 0, 'sine');
      this.tone(2637, 0.48, 0.055, 0.04, 'sine');
    }

    playMidnightFanfare() {
      const seq = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      seq.forEach((n, i) => this.tone(n, 0.95, 0.08, i * 0.08, 'triangle'));
      setTimeout(() => this.playFireworkBurst(0.11), 200);
      setTimeout(() => this.playFireworkBurst(0.11), 540);
      setTimeout(() => this.playFireworkBurst(0.11), 900);
    }
  }

  const sfx = new SoundFX();

  // =========================================================================
  // FULL-SCREEN FIREWORKS + CONFETTI ENGINE (Canvas)
  // =========================================================================
  const fw = {
    w: 0,
    h: 0,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    rockets: [],
    sparks: [],
    confetti: [],
    nextAutoAt: 0,

    init() {
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.nextAutoAt = performance.now() + 900;
      this.loop();
    },

    resize() {
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      canvas.width = Math.floor(this.w * this.dpr);
      canvas.height = Math.floor(this.h * this.dpr);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    },

    launch(tx, ty, colorOverride = null) {
      const x = tx ?? this.w * (0.12 + Math.random() * 0.76);
      const y = ty ?? this.h * (0.12 + Math.random() * 0.42);
      const startX = x + (Math.random() - 0.5) * 110;
      const startY = this.h + 10;

      // Vivid, bold fireworks palette
      const palette = [
        '#00e5ff', '#ffd700', '#ff5252', '#00e676',
        '#448aff', '#ff9100', '#b388ff', '#fff176'
      ];
      const color = colorOverride || palette[Math.floor(Math.random() * palette.length)];

      this.rockets.push({
        x: startX,
        y: startY,
        vx: (x - startX) / 24,
        vy: (y - startY) / 24,
        color,
        life: 0,
        maxLife: 24
      });
    },

    explode(x, y, color, count = 68, playSound = true) {
      const palette = ['#00e5ff', '#ffd700', '#ff5252', '#00e676', '#448aff', '#ff9100'];
      const mainColor = color || palette[Math.floor(Math.random() * palette.length)];
      const secondary = '#fff9c4';
      const isDoubleRing = Math.random() > 0.65;

      for (let i = 0; i < count; i++) {
        const angle = isDoubleRing
          ? (Math.PI * 2 * i) / count
          : Math.random() * Math.PI * 2;
        const speed = isDoubleRing
          ? (i % 2 === 0 ? 4.4 : 2.5) + Math.random() * 0.7
          : 1.4 + Math.random() * 5.2;

        this.sparks.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.956,
          gravity: 0.055,
          alpha: 1,
          decay: 0.013 + Math.random() * 0.014,
          size: 1.8 + Math.random() * 2.2,
          color: i % 4 === 0 ? secondary : mainColor
        });
      }

      if (playSound && doorsOpened) {
        sfx.playFireworkBurst(celebrationMode ? 0.095 : 0.055);
      }
    },

    burstConfetti(amount = 65) {
      const colors = ['#ffd700', '#00e5ff', '#00e676', '#ff9100', '#2979ff', '#ff5252'];
      for (let i = 0; i < amount; i++) {
        const fromCenter = i < amount * 0.45;
        this.confetti.push({
          x: fromCenter ? this.w * 0.5 + (Math.random() - 0.5) * 120 : Math.random() * this.w,
          y: fromCenter ? this.h * 0.35 : -20 - Math.random() * 110,
          vx: fromCenter ? (Math.random() - 0.5) * 8 : (Math.random() - 0.5) * 2.4,
          vy: fromCenter ? -(2.5 + Math.random() * 5) : 1.5 + Math.random() * 2.6,
          w: 7 + Math.random() * 6,
          h: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.24,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    },

    salvo(count = 5) {
      for (let i = 0; i < count; i++) {
        setTimeout(() => this.launch(), i * 210);
      }
    },

    loop() {
      // Smooth motion trail fade on black/celebration sky
      ctx.fillStyle = celebrationMode ? 'rgba(4, 10, 24, 0.22)' : 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(0, 0, this.w, this.h);

      // Auto fireworks once doors open:
      // - Normal pre-midnight mode: random firework every 3 seconds
      // - 2027 Midnight mode: intense nonstop grand finale every ~0.95s
      const now = performance.now();
      if (doorsOpened && now >= this.nextAutoAt) {
        if (celebrationMode) {
          this.nextAutoAt = now + 950;
          this.launch();
          if (Math.random() > 0.55) {
            setTimeout(() => this.launch(), 240);
          }
        } else {
          this.nextAutoAt = now + 3000;
          this.launch();
        }
      }

      // Update rockets
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        const prevX = r.x;
        const prevY = r.y;
        r.x += r.vx;
        r.y += r.vy;
        r.life++;

        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(r.x, r.y);
        ctx.strokeStyle = '#ffd740';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        if (r.life >= r.maxLife) {
          this.explode(r.x, r.y, r.color);
          this.rockets.splice(i, 1);
        }
      }

      // Update sparks with glowing streak trails (classic vivid fireworks look!)
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.px = p.x;
        p.py = p.y;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          this.sparks.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();
      }

      // Update confetti
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const c = this.confetti[i];
        c.vx *= 0.99;
        c.vy = Math.min(c.vy + 0.07, 3.8);
        c.x += c.vx + Math.sin(c.rot) * 0.5;
        c.y += c.vy;
        c.rot += c.vRot;

        if (c.y > this.h + 24) {
          this.confetti.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
      }

      requestAnimationFrame(() => this.loop());
    }
  };

  // =========================================================================
  // TOAST FEEDBACK
  // =========================================================================
  function showToast(msg, duration = 2900) {
    toastBanner.textContent = msg;
    toastBanner.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBanner.classList.remove('show');
    }, duration);
  }

  // =========================================================================
  // COUNTDOWN & FULL MIDNIGHT 2027 TRANSFORMATION
  // =========================================================================
  function startTimer() {
    if (isDemoMode) {
      targetTimestamp = Date.now() + 5200;
    } else {
      targetTimestamp = REAL_TARGET_TIME;
    }

    updateCountdown();
    clearInterval(timerId);
    timerId = setInterval(updateCountdown, 150);
  }

  function updateCountdown() {
    const diff = targetTimestamp - Date.now();

    if (diff <= 0) {
      clearInterval(timerId);
      dramaticCountdown.classList.remove('visible');
      triggerMidnight2027();
      return;
    }

    const totalSec = Math.ceil(diff / 1000);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    cdDays.textContent = String(days);
    cdHours.textContent = String(hours);
    cdMins.textContent = String(mins);
    cdSecs.textContent = String(secs);

    // Final 10 seconds excitement (only after doors are opened)
    if (doorsOpened && totalSec <= 10) {
      dramaticCountdown.classList.add('visible');
      if (totalSec !== lastDramaticSec) {
        lastDramaticSec = totalSec;
        dramaticNumber.textContent = String(totalSec);
        dramaticNumber.classList.remove('pop');
        void dramaticNumber.offsetWidth;
        dramaticNumber.classList.add('pop');
        sfx.playTick(totalSec);
        if (totalSec <= 3) {
          fw.launch();
        }
      }
    } else {
      dramaticCountdown.classList.remove('visible');
    }
  }

  function triggerMidnight2027() {
    if (celebrationMode) return;
    celebrationMode = true;

    // 1) Radiant flash burst
    flashOverlay.classList.remove('burst');
    void flashOverlay.offsetWidth;
    flashOverlay.classList.add('burst');

    // 2) Visual & atmosphere transformation
    body.classList.add('mode-2027');
    countdownBox.hidden = true;
    midnightBanner.hidden = false;
    poemHighlight.textContent = '🎆 FELIZ 2027! QUE SEJA UM ANO INCRÍVEL! 🥂✨';

    // 3) Grand finale fireworks + confetti + fanfare
    fw.salvo(7);
    fw.burstConfetti(105);
    sfx.playMidnightFanfare();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // =========================================================================
  // OPEN GREEN DOUBLE DOORS
  // =========================================================================
  function openDoors() {
    if (doorsOpened) return;
    doorsOpened = true;

    sfx.ensure();
    sfx.playDoorOpen();

    curtainOverlay.classList.add('opened');
    body.classList.remove('curtain-closed');

    // Immediate celebratory welcome fireworks burst as doors slide open
    fw.salvo(3);
    fw.nextAutoAt = performance.now() + 3000;

    setTimeout(() => {
      curtainOverlay.hidden = true;
    }, 1750);

    startTimer();
  }

  openDoorBtn.addEventListener('click', openDoors);
  curtainOverlay.addEventListener('click', (e) => {
    if (e.target === curtainOverlay || e.target.closest('.door-panel')) {
      openDoors();
    }
  });

  // =========================================================================
  // INTERACTIVE CONTROLS & WHATSAPP VIRAL SHARING
  // =========================================================================
  soundToggle.addEventListener('click', () => sfx.toggle());

  fireworksBtn.addEventListener('click', () => {
    sfx.ensure();
    fw.salvo(4);
    fw.burstConfetti(38);
    showToast('🎆 Feliz Ano Novo 2027!');
  });

  cheersBtn.addEventListener('click', () => {
    cheersCount++;
    sfx.ensure();
    sfx.playCheers();
    fw.burstConfetti(48);
    fw.explode(fw.w * 0.5, fw.h * 0.25, '#ffd700', 55, true);
    const msg = cheersCount === 1
      ? `🥂 Tim-tim! Feliz Ano Novo 2027 com ${senderName}!`
      : `🥂 Brinde nº ${cheersCount}! Saúde, paz e vitórias em 2027!`;
    showToast(msg, 3000);
  });

  function buildWhatsappShareUrl(nameToShare) {
    const cleanBase = window.location.href.split('?')[0].split('#')[0];
    const isDefault = nameToShare.toLowerCase() === DEFAULT_NAME.toLowerCase();
    const slug = encodeURIComponent(nameToShare.trim().replace(/\s+/g, '-'));
    const link = isDefault ? cleanBase : `${cleanBase}?n=${slug}`;

    const text =
      `🤗😇 *Você viu isso??*\n` +
      `*Eu sou ${nameToShare}* 👌\n` +
      `💁 *Abra isso!* 👇👇🏻\n` +
      `${link}`;

    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  shareWhatsappMainBtn.addEventListener('click', () => {
    window.open(buildWhatsappShareUrl(senderName), '_blank', 'noopener,noreferrer');
  });

  // Viral bottom bar: lets anyone type their own name & customize the card!
  nameBarForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const entered = customNameInput.value.trim();
    if (!entered) {
      customNameInput.focus();
      showToast('Digite seu nome primeiro 👆');
      return;
    }

    renderSenderName(entered);
    customNameInput.value = '';
    customNameInput.blur();

    // Update URL cleanly without reloading so sharing uses the new name
    const slug = encodeURIComponent(entered.replace(/\s+/g, '-'));
    const newUrl = `${window.location.pathname}?n=${slug}`;
    try {
      window.history.replaceState({}, '', newUrl);
    } catch {
      // Ignore if running on file://
    }

    sfx.ensure();
    fw.salvo(4);
    fw.burstConfetti(50);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`✨ Pronto! Agora está no nome de ${entered}. Toque em Compartilhar no WhatsApp!`, 3600);
  });

  // Tap anywhere in the sky to launch custom fireworks!
  document.addEventListener('pointerdown', (e) => {
    if (!doorsOpened) return;
    if (e.target.closest('button, input, form, a')) return;
    sfx.ensure();
    fw.explode(e.clientX, e.clientY, null, 60, true);
  });

  // Start fireworks engine
  fw.init();
})();
