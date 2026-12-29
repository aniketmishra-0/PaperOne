/* PaperOne Floating OneAI Widget (Image upload, Drag & Drop, Copy/Paste, Live Camera) */
(function () {
  if (window.OneAIWidget) return;

  const STORE_KEY = 'paperone_oneai_history_v1';
  const MAX_IMAGES = 4;
  const MAX_IMAGE_SIDE = 1280;
  const MAX_MSG_STORE = 30;
  const DEFAULT_IMAGE_PROMPT = 'Solve this question image step-by-step with exact formulas.';

  const SVG = {
    x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    expand: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    shrink: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>',
    trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
    image: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>',
    camera: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',
    paste: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>',
    copy: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
    check: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    retry: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    send: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    flip: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/><path d="M13 5h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5"/><path d="m14 9 3-3-3-3"/><path d="m10 15-3 3 3 3"/></svg>',
  };

  let messages = [];
  let pendingImages = [];
  let busy = false;
  let expanded = false;
  let openState = false;
  let camStream = null;
  let camFacing = 'environment';
  let statusTimer = null;
  let dragDepth = 0;

  // Load persisted history safely (never stores giant base64 strings in localStorage)
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        messages = parsed
          .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
          .slice(-MAX_MSG_STORE);
      }
    }
  } catch {}

  function saveHistory() {
    try {
      const trimmed = messages.slice(-MAX_MSG_STORE).map((m) => ({
        role: m.role,
        content: m.content,
        error: !!m.error,
        // Keep a flag if images were sent so UI stays informative without blowing localStorage quota
        imageCount: Array.isArray(m.images) ? m.images.length : m.imageCount || 0,
      }));
      localStorage.setItem(STORE_KEY, JSON.stringify(trimmed));
    } catch {}
  }

  function detectExam() {
    try {
      const p = new URLSearchParams(location.search).get('exam');
      if (p) return p.toUpperCase();
      if (typeof window.selectedExam === 'string' && window.selectedExam) {
        return window.selectedExam.toUpperCase();
      }
      const saved = localStorage.getItem('softprep_cohort');
      if (saved) return saved.toUpperCase();
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.endsWith(':softprep_cohort')) {
          const v = localStorage.getItem(k);
          if (v) return v.toUpperCase();
        }
      }
    } catch {}
    return 'JEE';
  }

  function isDarkMode() {
    const html = document.documentElement;
    if (html.classList.contains('theme-dark')) return true;
    if (html.classList.contains('theme-light')) return false;
    const page = document.querySelector('.page');
    if (page) return page.classList.contains('dark');
    try {
      const mode = localStorage.getItem('softprep_theme_mode');
      if (mode === 'dark') return true;
      if (mode === 'light') return false;
    } catch {}
    return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function isHindi() {
    try {
      if (document.documentElement.lang === 'hi') return true;
      const page = document.querySelector('.page');
      if (page && page.getAttribute('lang') === 'hi') return true;
      return localStorage.getItem('softprep_lang') === 'hi';
    } catch {
      return false;
    }
  }

  function esc(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function formatMath(raw) {
    return String(raw)
      .replaceAll('\\[', '')
      .replaceAll('\\]', '')
      .replaceAll('\\(', '')
      .replaceAll('\\)', '')
      .replace(/\\(?:var)?epsilon_0/g, 'ε₀')
      .replaceAll('\\pi', 'π')
      .replaceAll('\\theta', 'θ')
      .replaceAll('\\alpha', 'α')
      .replaceAll('\\beta', 'β')
      .replaceAll('\\gamma', 'γ')
      .replaceAll('\\Delta', 'Δ')
      .replaceAll('\\delta', 'δ')
      .replaceAll('\\sigma', 'σ')
      .replaceAll('\\omega', 'ω')
      .replaceAll('\\lambda', 'λ')
      .replaceAll('\\mu', 'μ')
      .replaceAll('\\infty', '∞')
      .replaceAll('\\oint', '∮')
      .replaceAll('\\int', '∫')
      .replaceAll('\\sum', '∑')
      .replaceAll('\\sqrt', '√')
      .replaceAll('\\cdot', '·')
      .replaceAll('\\times', '×')
      .replaceAll('\\pm', '±')
      .replaceAll('\\leq', '≤')
      .replaceAll('\\geq', '≥')
      .replaceAll('\\neq', '≠')
      .replaceAll('\\approx', '≈')
      .replaceAll('\\Rightarrow', '⇒')
      .replaceAll('\\rightarrow', '→')
      .replace(/\\vec\{([^}]+)\}/g, '$1⃗')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
      .replaceAll('^2', '²')
      .replaceAll('^3', '³')
      .replaceAll('^n', 'ⁿ')
      .replaceAll('$', '');
  }

  function renderRichText(text) {
    const clean = formatMath(text);
    const lines = clean.split('\n');
    let html = '';
    let inList = false;

    const inline = (line) => {
      let s = esc(line);
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
      return s;
    };

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        continue;
      }
      const bullet = trimmed.match(/^[-*•]\s+(.+)$/);
      if (bullet) {
        if (!inList) {
          html += '<ul>';
          inList = true;
        }
        html += '<li>' + inline(bullet[1]) + '</li>';
      } else {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        html += '<p>' + inline(trimmed) + '</p>';
      }
    }
    if (inList) html += '</ul>';
    return html || '<p></p>';
  }

  // Ensure stylesheet is loaded even if injected dynamically
  if (!document.querySelector('link[href^="/oneai-widget.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/oneai-widget.css';
    document.head.appendChild(link);
  }

  const root = document.createElement('div');
  root.id = 'oneai-float-root';
  root.innerHTML = `
    <button id="oneai-fab" type="button" aria-label="Open OneAI floating assistant" title="OneAI">
      <img src="/oneai.png" alt="" />
      <span class="oa-fab-label">OneAI</span>
      <span class="oa-fab-dot" aria-hidden="true"></span>
    </button>

    <section id="oneai-panel" role="dialog" aria-modal="false" aria-label="OneAI assistant">
      <div id="oneai-dropzone" aria-hidden="true">
        ${SVG.image}
        <span>Drop image here</span>
      </div>

      <header class="oa-head">
        <img class="oa-avatar" src="/oneai.png" alt="" />
        <div class="oa-head-info">
          <div class="oa-title-row">
            <span class="oa-title">OneAI</span>
            <span class="oa-exam-pill" id="oneai-exam-pill">JEE</span>
          </div>
          <div class="oa-sub" id="oneai-sub">Type, paste, upload or snap a question</div>
        </div>
        <button class="oa-icon-btn" id="oneai-expand-btn" type="button" title="Expand panel" aria-label="Expand panel">${SVG.expand}</button>
        <button class="oa-icon-btn" id="oneai-clear-btn" type="button" title="Clear chat" aria-label="Clear chat">${SVG.trash}</button>
        <button class="oa-icon-btn" id="oneai-close-btn" type="button" title="Close OneAI" aria-label="Close OneAI">${SVG.x}</button>
      </header>

      <div class="oa-messages" id="oneai-messages" aria-live="polite"></div>
      <div id="oneai-status" role="status"></div>

      <div class="oa-composer">
        <div class="oa-previews" id="oneai-previews"></div>
        <div class="oa-input-box">
          <textarea
            id="oneai-input"
            rows="1"
            maxlength="2500"
            placeholder="Ask a doubt, paste screenshot (Ctrl+V), or snap..."
            aria-label="Ask OneAI"
          ></textarea>
          <div class="oa-toolbar">
            <button class="oa-tool-btn" id="oneai-img-btn" type="button" title="Upload image" aria-label="Upload image">
              ${SVG.image}<span>Image</span>
            </button>
            <button class="oa-tool-btn" id="oneai-cam-btn" type="button" title="Capture with camera" aria-label="Open camera">
              ${SVG.camera}<span>Camera</span>
            </button>
            <button class="oa-tool-btn" id="oneai-paste-btn" type="button" title="Paste text or image" aria-label="Paste from clipboard">
              ${SVG.paste}<span>Paste</span>
            </button>
            <div class="oa-toolbar-spacer"></div>
            <button id="oneai-send" type="button" aria-label="Send message">
              ${SVG.send}<span>Ask</span>
            </button>
          </div>
        </div>
        <div class="oa-hint">Supports text, images, Ctrl/Cmd+V paste, drag & drop, and camera</div>
      </div>

      <div id="oneai-camera" aria-label="Camera capture">
        <div class="oa-cam-top">
          <strong>Snap question</strong>
          <button class="oa-cam-btn" id="oneai-cam-close" type="button" aria-label="Close camera" style="width:36px;height:36px;">${SVG.x}</button>
        </div>
        <div class="oa-cam-stage">
          <video id="oneai-cam-video" playsinline autoplay muted></video>
          <div id="oneai-cam-fallback">
            <p id="oneai-cam-msg">Camera preview unavailable. Allow camera permission or pick a photo directly.</p>
            <button type="button" class="oa-cam-fallback-btn" id="oneai-cam-pick">Take / Choose Photo</button>
          </div>
        </div>
        <div class="oa-cam-bar" id="oneai-cam-bar">
          <button class="oa-cam-btn" id="oneai-cam-flip" type="button" title="Switch camera" aria-label="Switch camera">${SVG.flip}</button>
          <button class="oa-cam-shutter" id="oneai-cam-snap" type="button" title="Capture photo" aria-label="Capture photo"></button>
          <button class="oa-cam-btn" id="oneai-cam-gallery" type="button" title="Pick from files" aria-label="Pick image from files">${SVG.image}</button>
        </div>
      </div>

      <input id="oneai-file-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden />
      <input id="oneai-cam-file-input" type="file" accept="image/*" capture="environment" hidden />
    </section>

    <div id="oneai-lightbox" role="dialog" aria-modal="true" aria-label="Image preview">
      <button type="button" id="oneai-lightbox-close" aria-label="Close preview">×</button>
      <img id="oneai-lightbox-img" alt="Preview" />
    </div>
  `;

  function mount() {
    if (!document.body) {
      document.addEventListener('DOMContentLoaded', mount, { once: true });
      return;
    }
    if (!document.getElementById('oneai-float-root')) {
      document.body.appendChild(root);
    }
    bindEvents();
    syncTheme();
    syncCopy();
    renderPreviews();
    renderMessages();
    updateSendState();

    // Auto-open if redirected from legacy /study/oneai with ?open=oneai
    try {
      const url = new URL(location.href);
      if (url.searchParams.get('open') === 'oneai') {
        url.searchParams.delete('open');
        history.replaceState(null, '', url.pathname + url.search + url.hash);
        open();
      }
    } catch {}
  }

  const q = (id) => document.getElementById(id);

  function showStatus(msg, warn = false) {
    const el = q('oneai-status');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('oa-warn', warn);
    el.classList.add('oa-show');
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => el.classList.remove('oa-show'), 2800);
  }

  function syncTheme() {
    root.classList.toggle('oa-dark', isDarkMode());
  }

  function syncCopy() {
    const hi = isHindi();
    const pill = q('oneai-exam-pill');
    if (pill) pill.textContent = detectExam();
    const sub = q('oneai-sub');
    if (sub) sub.textContent = hi ? 'लिखें, पेस्ट करें, इमेज या कैमरा जोड़ें' : 'Type, paste, upload or snap a question';
    const inp = q('oneai-input');
    if (inp) {
      inp.placeholder = hi
        ? 'सवाल लिखें, स्क्रीनशॉट पेस्ट करें (Ctrl+V), या फोटो लें...'
        : 'Ask a doubt, paste screenshot (Ctrl+V), or snap...';
    }
  }

  function updateSendState() {
    const btn = q('oneai-send');
    const inp = q('oneai-input');
    if (!btn || !inp) return;
    const hasContent = inp.value.trim().length > 0 || pendingImages.length > 0;
    btn.disabled = busy || !hasContent;
  }

  function autoResizeInput() {
    const inp = q('oneai-input');
    if (!inp) return;
    inp.style.height = 'auto';
    inp.style.height = Math.min(112, Math.max(24, inp.scrollHeight)) + 'px';
  }

  function renderPreviews() {
    const wrap = q('oneai-previews');
    if (!wrap) return;
    wrap.innerHTML = '';
    pendingImages.forEach((src, i) => {
      const box = document.createElement('div');
      box.className = 'oa-thumb';
      const img = document.createElement('img');
      img.src = src;
      img.alt = 'Attached image ' + (i + 1);
      img.onclick = () => openLightbox(src);
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.setAttribute('aria-label', 'Remove image ' + (i + 1));
      rm.textContent = '×';
      rm.onclick = (e) => {
        e.stopPropagation();
        pendingImages.splice(i, 1);
        renderPreviews();
        updateSendState();
      };
      box.append(img, rm);
      wrap.append(box);
    });
  }

  function copyText(text, btn) {
    const done = () => {
      if (btn) {
        btn.classList.add('oa-copied');
        btn.innerHTML = SVG.check + '<span>Copied</span>';
        setTimeout(() => {
          btn.classList.remove('oa-copied');
          btn.innerHTML = SVG.copy + '<span>Copy</span>';
        }, 1600);
      } else {
        showStatus('Copied to clipboard');
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, cb) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      cb();
    } catch {
      showStatus('Could not copy text', true);
    }
    ta.remove();
  }

  function renderMessages() {
    const list = q('oneai-messages');
    if (!list) return;
    list.innerHTML = '';

    if (!messages.length && !busy) {
      const hi = isHindi();
      const empty = document.createElement('div');
      empty.className = 'oa-empty';
      const chips = hi
        ? ['गॉस का नियम समझाओ', '2x² + 5x + 3 = 0 हल करो', 'SI और CI का अंतर शॉर्टकट']
        : ["Explain Gauss's Law briefly", 'Electric field inside hollow sphere?', '2-year CI − SI shortcut'];
      empty.innerHTML = `
        <img src="/oneai.png" alt="" />
        <h4>${hi ? 'OneAI से कुछ भी पूछें' : 'Ask OneAI anything'}</h4>
        <p>${hi ? 'टेक्स्ट लिखें, स्क्रीनशॉट पेस्ट करें, इमेज अपलोड करें या सीधे कैमरे से फोटो लें।' : 'Type a doubt, paste a screenshot, drop an image, or snap a photo with your camera.'}</p>
        <div class="oa-chips"></div>
      `;
      const chipsWrap = empty.querySelector('.oa-chips');
      chips.forEach((label) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'oa-chip';
        b.textContent = label;
        b.onclick = () => {
          q('oneai-input').value = label;
          autoResizeInput();
          updateSendState();
          send();
        };
        chipsWrap.append(b);
      });
      list.append(empty);
      return;
    }

    messages.forEach((m, idx) => {
      const row = document.createElement('div');
      row.className = 'oa-msg ' + (m.role === 'user' ? 'oa-user' : 'oa-assistant') + (m.error ? ' oa-error' : '');

      if (m.role === 'user' && Array.isArray(m.images) && m.images.length) {
        const imgsWrap = document.createElement('div');
        imgsWrap.className = 'oa-msg-imgs';
        m.images.forEach((src) => {
          const im = document.createElement('img');
          im.src = src;
          im.alt = 'Question attachment';
          im.onclick = () => openLightbox(src);
          imgsWrap.append(im);
        });
        row.append(imgsWrap);
      } else if (m.role === 'user' && m.imageCount > 0) {
        const note = document.createElement('div');
        note.style.cssText = 'font-size:11px;color:var(--oa-muted);padding:0 4px;';
        note.textContent = m.imageCount === 1 ? '📷 1 image attached' : `📷 ${m.imageCount} images attached`;
        row.append(note);
      }

      const bubble = document.createElement('div');
      bubble.className = 'oa-bubble';
      if (m.role === 'assistant' && !m.error) {
        bubble.innerHTML = renderRichText(m.content);
      } else {
        bubble.style.whiteSpace = 'pre-wrap';
        bubble.textContent = m.content;
      }
      row.append(bubble);

      const actions = document.createElement('div');
      actions.className = 'oa-msg-actions';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'oa-action-btn';
      copyBtn.innerHTML = SVG.copy + '<span>Copy</span>';
      copyBtn.onclick = () => copyText(m.content, copyBtn);
      actions.append(copyBtn);

      if (m.role === 'assistant' && m.error && idx === messages.length - 1) {
        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'oa-action-btn';
        retryBtn.innerHTML = SVG.retry + '<span>Retry</span>';
        retryBtn.onclick = () => retryLast();
        actions.append(retryBtn);
      }
      row.append(actions);
      list.append(row);
    });

    if (busy) {
      const row = document.createElement('div');
      row.className = 'oa-msg oa-assistant';
      const bubble = document.createElement('div');
      bubble.className = 'oa-bubble oa-typing';
      bubble.setAttribute('aria-label', 'OneAI is thinking');
      bubble.innerHTML = '<span></span><span></span><span></span>';
      row.append(bubble);
      list.append(row);
    }

    list.scrollTop = list.scrollHeight;
  }

  function compressImageFromSource(imgEl) {
    let w = imgEl.naturalWidth || imgEl.videoWidth || imgEl.width;
    let h = imgEl.naturalHeight || imgEl.videoHeight || imgEl.height;
    if (!w || !h) return null;
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(w, h));
    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(imgEl, 0, 0, w, h);
    let url = canvas.toDataURL('image/jpeg', 0.84);
    if (url.length > 4800000) {
      url = canvas.toDataURL('image/jpeg', 0.65);
    }
    return url;
  }

  function addImageFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showStatus('Only image files are supported', true);
      return Promise.resolve(false);
    }
    if (pendingImages.length >= MAX_IMAGES) {
      showStatus(`Maximum ${MAX_IMAGES} images per question`, true);
      return Promise.resolve(false);
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => {
        showStatus('Could not read image', true);
        resolve(false);
      };
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => {
          showStatus('Unsupported image format', true);
          resolve(false);
        };
        img.onload = () => {
          const dataUrl = compressImageFromSource(img);
          if (!dataUrl || pendingImages.length >= MAX_IMAGES) {
            resolve(false);
            return;
          }
          pendingImages.push(dataUrl);
          renderPreviews();
          updateSendState();
          resolve(true);
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  async function addFiles(fileList) {
    let added = 0;
    for (const file of Array.from(fileList || [])) {
      if (pendingImages.length >= MAX_IMAGES) break;
      if (await addImageFile(file)) added++;
    }
    if (added > 0) {
      showStatus(added === 1 ? 'Image attached' : `${added} images attached`);
    }
  }

  async function handlePasteButton() {
    if (navigator.clipboard && navigator.clipboard.read) {
      try {
        const items = await navigator.clipboard.read();
        let addedImg = 0;
        let pastedText = '';
        for (const item of items) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType && pendingImages.length < MAX_IMAGES) {
            const blob = await item.getType(imgType);
            const ok = await addImageFile(new File([blob], 'pasted.png', { type: imgType }));
            if (ok) addedImg++;
          } else if (item.types.includes('text/plain')) {
            const blob = await item.getType('text/plain');
            pastedText += await blob.text();
          }
        }
        if (pastedText.trim()) insertIntoInput(pastedText);
        if (addedImg > 0 || pastedText.trim()) {
          if (addedImg > 0) showStatus(addedImg === 1 ? 'Screenshot pasted' : `${addedImg} images pasted`);
          return;
        }
      } catch {}
    }
    if (navigator.clipboard && navigator.clipboard.readText) {
      try {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          insertIntoInput(text);
          showStatus('Text pasted');
          return;
        }
      } catch {}
    }
    q('oneai-input')?.focus();
    showStatus('Press Ctrl+V / Cmd+V to paste text or images', true);
  }

  function insertIntoInput(text) {
    const inp = q('oneai-input');
    if (!inp) return;
    const start = inp.selectionStart ?? inp.value.length;
    const end = inp.selectionEnd ?? inp.value.length;
    const val = inp.value;
    inp.value = (val.slice(0, start) + text + val.slice(end)).slice(0, 2500);
    const pos = Math.min(inp.value.length, start + text.length);
    inp.setSelectionRange(pos, pos);
    autoResizeInput();
    updateSendState();
    inp.focus();
  }

  function stopCamera() {
    if (camStream) {
      camStream.getTracks().forEach((t) => t.stop());
      camStream = null;
    }
    const video = q('oneai-cam-video');
    if (video) video.srcObject = null;
  }

  function closeCamera() {
    stopCamera();
    q('oneai-camera')?.classList.remove('oa-cam-open');
  }

  async function openCamera() {
    if (pendingImages.length >= MAX_IMAGES) {
      showStatus(`Maximum ${MAX_IMAGES} images per question`, true);
      return;
    }
    const cam = q('oneai-camera');
    const video = q('oneai-cam-video');
    const fallback = q('oneai-cam-fallback');
    const snap = q('oneai-cam-snap');
    const flip = q('oneai-cam-flip');
    if (!cam || !video || !fallback) return;

    stopCamera();
    cam.classList.add('oa-cam-open');
    fallback.classList.remove('oa-show');
    video.style.display = 'block';
    if (snap) snap.style.visibility = 'visible';
    if (flip) flip.style.visibility = 'visible';

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      video.style.display = 'none';
      if (snap) snap.style.visibility = 'hidden';
      if (flip) flip.style.visibility = 'hidden';
      const msg = q('oneai-cam-msg');
      if (msg) msg.textContent = 'Live camera is not supported in this browser. Take or pick a photo instead.';
      fallback.classList.add('oa-show');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: camFacing }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      if (!cam.classList.contains('oa-cam-open')) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      camStream = stream;
      video.srcObject = stream;
      await video.play().catch(() => {});
    } catch (err) {
      video.style.display = 'none';
      if (snap) snap.style.visibility = 'hidden';
      if (flip) flip.style.visibility = 'hidden';
      const msg = q('oneai-cam-msg');
      if (msg) {
        msg.textContent =
          err && err.name === 'NotAllowedError'
            ? 'Camera permission denied. Allow access in browser settings or pick a photo.'
            : 'No camera detected or unavailable. Take or pick a photo from your device.';
      }
      fallback.classList.add('oa-show');
    }
  }

  function capturePhoto() {
    const video = q('oneai-cam-video');
    if (!video || !camStream || !video.videoWidth) {
      showStatus('Camera is still starting…', true);
      return;
    }
    const dataUrl = compressImageFromSource(video);
    if (!dataUrl) {
      showStatus('Could not capture photo', true);
      return;
    }
    pendingImages.push(dataUrl);
    renderPreviews();
    updateSendState();
    closeCamera();
    showStatus('Photo captured');
    q('oneai-input')?.focus();
  }

  function openLightbox(src) {
    const lb = q('oneai-lightbox');
    const img = q('oneai-lightbox-img');
    if (!lb || !img) return;
    img.src = src;
    lb.classList.add('oa-show');
  }

  function closeLightbox() {
    q('oneai-lightbox')?.classList.remove('oa-show');
  }

  async function requestReply(apiMessages, images) {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        exam: detectExam(),
        messages: apiMessages,
        images: images && images.length ? images : undefined,
      }),
    });
    let data = {};
    try {
      data = await res.json();
    } catch {}
    if (!res.ok || !data.reply) {
      throw new Error(data.error || 'OneAI is unavailable right now. Please try again.');
    }
    return data.reply;
  }

  async function send() {
    if (busy) return;
    const inp = q('oneai-input');
    const rawText = inp ? inp.value.trim() : '';
    const imgs = pendingImages.slice();
    if (!rawText && !imgs.length) return;

    const text = rawText || DEFAULT_IMAGE_PROMPT;
    const userMsg = { role: 'user', content: text, images: imgs, imageCount: imgs.length };
    messages.push(userMsg);
    if (inp) {
      inp.value = '';
      autoResizeInput();
    }
    pendingImages = [];
    renderPreviews();

    busy = true;
    updateSendState();
    renderMessages();
    saveHistory();

    try {
      const apiMessages = messages
        .filter((m) => !m.error)
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content }));
      const reply = await requestReply(apiMessages, imgs);
      messages.push({ role: 'assistant', content: reply });
    } catch (err) {
      messages.push({
        role: 'assistant',
        content: (err && err.message) || 'OneAI is unavailable right now. Please try again.',
        error: true,
      });
    } finally {
      busy = false;
      saveHistory();
      renderMessages();
      updateSendState();
    }
  }

  async function retryLast() {
    if (busy || !messages.length) return;
    if (messages[messages.length - 1].role === 'assistant' && messages[messages.length - 1].error) {
      messages.pop();
    }
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    busy = true;
    updateSendState();
    renderMessages();
    try {
      const apiMessages = messages
        .filter((m) => !m.error)
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content }));
      const reply = await requestReply(apiMessages, lastUser.images || []);
      messages.push({ role: 'assistant', content: reply });
    } catch (err) {
      messages.push({
        role: 'assistant',
        content: (err && err.message) || 'OneAI is unavailable right now. Please try again.',
        error: true,
      });
    } finally {
      busy = false;
      saveHistory();
      renderMessages();
      updateSendState();
    }
  }

  function clearChat() {
    if (!messages.length) return;
    messages = [];
    saveHistory();
    renderMessages();
    showStatus('Chat cleared');
  }

  function open(initialPrompt) {
    openState = true;
    root.classList.add('oa-open');
    syncTheme();
    syncCopy();
    if (typeof initialPrompt === 'string' && initialPrompt.trim()) {
      const inp = q('oneai-input');
      if (inp) {
        inp.value = initialPrompt.trim();
        autoResizeInput();
        updateSendState();
      }
    }
    setTimeout(() => q('oneai-input')?.focus(), 60);
  }

  function close() {
    closeCamera();
    closeLightbox();
    openState = false;
    root.classList.remove('oa-open');
  }

  function toggle() {
    if (openState) close();
    else open();
  }

  function bindEvents() {
    q('oneai-fab').onclick = () => open();
    q('oneai-close-btn').onclick = () => close();
    q('oneai-clear-btn').onclick = () => clearChat();
    q('oneai-expand-btn').onclick = () => {
      expanded = !expanded;
      root.classList.toggle('oa-expanded', expanded);
      const expandBtn = q('oneai-expand-btn');
      expandBtn.innerHTML = expanded ? SVG.shrink : SVG.expand;
      const expandLabel = expanded ? 'Shrink panel' : 'Expand panel';
      expandBtn.title = expandLabel;
      expandBtn.setAttribute('aria-label', expandLabel);
    };

    const inp = q('oneai-input');
    inp.addEventListener('input', () => {
      autoResizeInput();
      updateSendState();
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        send();
      }
    });

    q('oneai-send').onclick = () => send();
    q('oneai-img-btn').onclick = () => q('oneai-file-input').click();
    q('oneai-cam-btn').onclick = () => openCamera();
    q('oneai-paste-btn').onclick = () => handlePasteButton();

    q('oneai-file-input').addEventListener('change', (e) => {
      addFiles(e.target.files);
      e.target.value = '';
    });
    q('oneai-cam-file-input').addEventListener('change', (e) => {
      addFiles(e.target.files);
      e.target.value = '';
      closeCamera();
    });

    // Camera controls
    q('oneai-cam-close').onclick = () => closeCamera();
    q('oneai-cam-snap').onclick = () => capturePhoto();
    q('oneai-cam-flip').onclick = () => {
      camFacing = camFacing === 'environment' ? 'user' : 'environment';
      openCamera();
    };
    q('oneai-cam-gallery').onclick = () => {
      closeCamera();
      q('oneai-file-input').click();
    };
    q('oneai-cam-pick').onclick = () => q('oneai-cam-file-input').click();

    // Lightbox controls
    q('oneai-lightbox-close').onclick = () => closeLightbox();
    q('oneai-lightbox').onclick = (e) => {
      if (e.target === e.currentTarget) closeLightbox();
    };

    // Global paste handler when OneAI panel is open (supports screenshots & copied images)
    const panel = q('oneai-panel');
    document.addEventListener('paste', (e) => {
      if (!openState) return;
      const dt = e.clipboardData;
      if (!dt) return;
      const imgFiles = [];
      for (const item of Array.from(dt.items || [])) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) imgFiles.push(f);
        }
      }
      if (!imgFiles.length && dt.files && dt.files.length) {
        for (const f of Array.from(dt.files)) {
          if (f.type.startsWith('image/')) imgFiles.push(f);
        }
      }
      if (imgFiles.length) {
        e.preventDefault();
        addFiles(imgFiles);
      }
    });

    // Drag & drop images onto floating panel
    panel.addEventListener('dragenter', (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
      e.preventDefault();
      dragDepth++;
      panel.classList.add('oa-dragging');
    });
    panel.addEventListener('dragover', (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });
    panel.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) panel.classList.remove('oa-dragging');
    });
    panel.addEventListener('drop', (e) => {
      e.preventDefault();
      dragDepth = 0;
      panel.classList.remove('oa-dragging');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        addFiles(e.dataTransfer.files);
      }
    });

    // Escape closes lightbox -> camera -> panel
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (q('oneai-lightbox')?.classList.contains('oa-show')) {
        closeLightbox();
      } else if (q('oneai-camera')?.classList.contains('oa-cam-open')) {
        closeCamera();
      } else if (openState) {
        close();
      }
    });

    // Keep theme in sync automatically when toggling dark/light mode anywhere
    try {
      const mo = new MutationObserver(() => syncTheme());
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'lang'] });
      const page = document.querySelector('.page');
      if (page) mo.observe(page, { attributes: true, attributeFilter: ['class', 'lang'] });
      document.addEventListener('click', () => setTimeout(syncTheme, 60));
      if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme);
      }
    } catch {}
  }

  window.OneAIWidget = {
    open,
    close,
    toggle,
    clear: clearChat,
    isOpen: () => openState,
    send: (prompt) => {
      open(prompt);
      send();
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();
