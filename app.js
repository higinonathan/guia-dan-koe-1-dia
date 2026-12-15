'use strict';

(() => {
  const STORAGE_KEY = 'guia-dan-koe-1-dia-v2';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function loadState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  }

  function saveState(patch) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...loadState(), ...patch }));
    } catch {}
  }

  // Toast
  const toastEl = $('#toast');
  let toastTimer;
  function showToast(msg) {
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.add('visible');
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2200);
  }

  // Clipboard
  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {}
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }

  // Theme Toggle
  const btnTheme = $('#btn-theme');
  const themeIcon = $('#theme-icon use');
  const themeLabel = $('#theme-label');
  const themeColorMeta = $('meta[name="theme-color"]');

  function applyTheme(theme, persist = false) {
    const mode = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = mode;
    if (themeColorMeta) themeColorMeta.content = mode === 'dark' ? '#141311' : '#f5f3ef';
    if (themeIcon) themeIcon.setAttribute('href', mode === 'dark' ? '#i-sun' : '#i-moon');
    if (themeLabel) themeLabel.textContent = mode === 'dark' ? 'Claro' : 'Escuro';
    if (persist) saveState({ theme: mode });
  }

  applyTheme(document.documentElement.dataset.theme || loadState().theme || 'light', false);
  btnTheme.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
    showToast(next === 'dark' ? 'Modo escuro ativado.' : 'Modo claro ativado.');
  });

  // Lightbox
  const imageDialog = $('#image-dialog');
  const imageDialogImg = $('#image-dialog-img');
  const imageDialogTitle = $('#image-dialog-title');

  $$('[data-lightbox-img]').forEach((el) => {
    el.addEventListener('click', () => {
      imageDialogImg.src = el.dataset.lightboxImg;
      imageDialogImg.alt = el.dataset.lightboxCaption || '';
      imageDialogTitle.textContent = el.dataset.lightboxCaption || 'Ilustração editorial';
      imageDialog.showModal();
    });
  });

  $('#image-dialog-close').addEventListener('click', () => imageDialog.close());
  imageDialog.addEventListener('click', (e) => {
    if (e.target === imageDialog) imageDialog.close();
  });

  // Persistent Protocol & Map Fields
  const fields = $$('[data-field]');
  const saved = loadState().fields || {};
  fields.forEach((f) => {
    if (typeof saved[f.dataset.field] === 'string') f.value = saved[f.dataset.field];
    f.addEventListener('input', () => {
      const next = { ...(loadState().fields || {}), [f.dataset.field]: f.value };
      saveState({ fields: next });
    });
  });

  $('#btn-copy-map').addEventListener('click', async () => {
    const mapFields = $$('#mapa .q-card');
    const lines = mapFields.map((card) => {
      const q = card.querySelector('label').textContent.trim();
      const a = card.querySelector('textarea').value.trim() || '(em aberto)';
      return `- ${q}\n  ${a}`;
    });
    const ok = await copyText(`# Meu Mapa do Jogo (Dan Koe · Protocolo de 1 Dia)\n\n${lines.join('\n\n')}`);
    showToast(ok ? 'Mapa do Jogo copiado!' : 'Não foi possível copiar automaticamente.');
  });

  $('#btn-clear-map').addEventListener('click', () => {
    if (!confirm('Deseja limpar todas as respostas preenchidas neste guia?')) return;
    fields.forEach((f) => { f.value = ''; });
    saveState({ fields: {} });
    showToast('Respostas limpas.');
  });

  // Scroll Progress & Active TOC
  const scrollBar = $('#scroll-progress');
  const sections = $$('[data-section]');
  let raf = 0;

  function onScroll() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const r = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      scrollBar.style.transform = `scaleX(${r})`;

      let active = sections[0];
      for (const sec of sections) {
        if (sec.getBoundingClientRect().top < 170) active = sec;
      }
      $$('[data-toc]').forEach((link) => {
        if (link.dataset.toc === active.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
