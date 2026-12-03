/* ============================================================================
   BAM! — app.js
   Livello 3: rendering e interazioni. Legge dai dati, parla con lo store,
   scrive nel DOM. Un solo dispatcher di azioni per tutta la pagina.
   ========================================================================== */
(function (window, document) {
  'use strict';

  const BAM = window.BAM;
  const cfg = BAM.config;
  const store = BAM.store;

  /* -------------------------------------------------------------------------
     Helper
     ---------------------------------------------------------------------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // Formato "€9,50": simbolo prima, virgola decimale (coerente con la grafica)
  const amount = new Intl.NumberFormat(cfg.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const eur = (n) => '€' + amount.format(Number(n) || 0);
  const eurCents = (c) => eur((Number(c) || 0) / 100);

  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (str) => String(str == null ? '' : str).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

  const icon = (id, cls = 'icon') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"></use></svg>`;

  const isoLocal = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };


  /* -------------------------------------------------------------------------
     Stato di apertura (calcolato, non dichiarato)
     ---------------------------------------------------------------------- */
  function renderStatus() {
    const label = $('#openStatus');
    const dot = $('#statusDot');
    if (!label || !dot) return;

    const now = new Date();
    const hours = cfg.hours[now.getDay()] || [12, 23];
    const time = now.getHours() + now.getMinutes() / 60;
    const hh = (value) => `${String(Math.floor(value) % 24).padStart(2, '0')}:00`;

    if (time >= hours[0] && time < hours[1]) {
      label.textContent = `Aperto fino alle ${hh(hours[1])}`;
      dot.classList.remove('is-closed');
    } else if (time < hours[0]) {
      label.textContent = `Apre oggi alle ${hh(hours[0])}`;
      dot.classList.add('is-closed');
    } else {
      const tomorrow = new Date(now.getTime() + 86400000);
      const nextOpen = (cfg.hours[tomorrow.getDay()] || [12, 23])[0];
      label.textContent = `Chiuso · apre domani alle ${hh(nextOpen)}`;
      dot.classList.add('is-closed');
    }
  }

  /* -------------------------------------------------------------------------
     Toast
     ---------------------------------------------------------------------- */
  let toastTimer = 0;

  function toast(message, kind = 'ok') {
    const el = $('#toast');
    if (!el) return;
    const glyph = kind === 'alert' ? 'i-alert' : kind === 'cart' ? 'i-basket' : 'i-check';
    el.innerHTML = `${icon(glyph)}<span>${esc(message)}</span>`;
    el.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove('is-visible'), 2400);
  }

  /* -------------------------------------------------------------------------
     Fascia delle promesse
     ---------------------------------------------------------------------- */
  function buildClaims() {
    const host = $('#claims');
    if (!host || !BAM.claims) return;
    host.innerHTML = BAM.claims
      .map((claim) => `<span class="claim-item">${esc(claim)}</span>`)
      .join('');
  }

  /* -------------------------------------------------------------------------
     Menu: filtri, lista, conteggio
     ---------------------------------------------------------------------- */
  function renderChips() {
    const active = store.getState().filter;
    $('#filterChips').innerHTML = BAM.categories.map((cat) => {
      const count = cat.id === 'all'
        ? BAM.menu.length
        : BAM.menu.filter((item) => item.tags.includes(cat.id)).length;
      return `<button type="button" class="chip" data-action="filter" data-filter="${cat.id}" aria-pressed="${cat.id === active}">
        ${esc(cat.label)}<span class="chip-count">${count}</span>
      </button>`;
    }).join('');
  }

  function syncChips() {
    const active = store.getState().filter;
    $$('#filterChips .chip').forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.filter === active));
    });
  }

  function tagFor(item) {
    if (item.tags.includes('drop')) return 'Drop';
    if (item.tags.includes('best')) return 'Best seller';
    if (item.tags.includes('spicy')) return 'Piccante';
    if (item.tags.includes('veggie')) return 'Veggie';
    return '';
  }

  function itemTemplate(item) {
    const haystack = `${item.name} ${item.desc} ${item.ingredients}`.toLowerCase();
    const tag = tagFor(item);
    return `
      <article class="menu-item" data-tags="${esc(item.tags.join(' '))}" data-search="${esc(haystack)}">
        <div class="mi-head">
          <h4 class="mi-name">${esc(item.name)}</h4>
          ${tag ? `<span class="mi-tag">${esc(tag)}</span>` : ''}
          <span class="mi-leader" aria-hidden="true"></span>
          <span class="mi-price">${eur(item.price)}</span>
          <button type="button" class="mi-add" data-action="add-item" data-id="${esc(item.id)}"
                  aria-label="Aggiungi ${esc(item.name)} al vassoio">
            ${icon('i-plus')}
          </button>
        </div>
        <p class="mi-desc">${esc(item.desc)}</p>
      </article>`;
  }

  function renderMenu() {
    $('#menuGroups').innerHTML = BAM.menuGroups.map((group) => {
      const items = BAM.menu.filter((item) => item.group === group.id);
      if (!items.length) return '';
      return `
        <section class="menu-group" data-group="${group.id}">
          <h3 class="menu-group-title">${esc(group.label)}</h3>
          ${items.map(itemTemplate).join('')}
        </section>`;
    }).join('');
  }

  function applyFilters() {
    const { filter, query } = store.getState();
    const q = query.trim().toLowerCase();
    let visible = 0;

    $$('#menuGroups .menu-item').forEach((item) => {
      const tags = item.dataset.tags.split(' ');
      const matchesFilter = filter === 'all' || tags.includes(filter);
      const matchesQuery = !q || item.dataset.search.includes(q);
      const show = matchesFilter && matchesQuery;
      item.hidden = !show;
      if (show) visible += 1;
    });

    $$('#menuGroups .menu-group').forEach((group) => {
      const anyVisible = Array.from(group.querySelectorAll('.menu-item')).some((item) => !item.hidden);
      group.hidden = !anyVisible;
    });

    $('#emptyState').hidden = visible > 0;
    $('#menuCount').textContent = (q || filter !== 'all')
      ? `${visible} ${visible === 1 ? 'piatto' : 'piatti'}`
      : '';
  }

  /* -------------------------------------------------------------------------
     Builder
     ---------------------------------------------------------------------- */
  function renderBuilder() {
    const builder = store.getState().builder;

    $('#builderSteps').innerHTML = BAM.builderGroups.map((group) => {
      const options = group.options.map((opt) => {
        const active = group.multi
          ? builder.extras.includes(opt.value)
          : builder[group.id] === opt.value;
        const note = opt.note ? ` <small>${esc(opt.note)}</small>` : '';
        return `<button type="button" class="opt${active ? ' is-active' : ''}" data-action="builder"
                  data-group="${group.id}" data-value="${esc(opt.value)}" aria-pressed="${active}">
                  ${esc(opt.label)}${note}
                </button>`;
      }).join('');

      return `
        <div class="builder-step">
          <div class="bs-head">
            <span class="bs-title">${esc(group.title)}</span>
            <span class="bs-hint">${esc(group.hint)}</span>
          </div>
          <div class="opt-grid" data-group="${group.id}" role="group" aria-label="${esc(group.title)}">${options}</div>
        </div>`;
    }).join('');
  }

  function syncBuilder() {
    const builder = store.getState().builder;

    BAM.builderGroups.forEach((group) => {
      $$(`#builderSteps .opt[data-group="${group.id}"]`).forEach((btn) => {
        const active = group.multi
          ? builder.extras.includes(btn.dataset.value)
          : builder[group.id] === btn.dataset.value;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    });

    $('#builderPrice').textContent = eurCents(store.builderCents());

    $('#builderStack').innerHTML = store.builderLayers().map((layer) => {
      const color = (BAM.layerMeta[layer.type] || {}).color || 'var(--c-cheddar)';
      return `<li style="--dot:${color}">${esc(layer.label)}</li>`;
    }).join('');
  }

  /* -------------------------------------------------------------------------
     Prenotazione
     ---------------------------------------------------------------------- */
  function fillTimeSlots() {
    const dayInput = $('#bDay');
    const select = $('#bTime');
    const now = new Date();
    const nowHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const isToday = dayInput.value === isoLocal(now);

    const options = cfg.booking.slots
      .map((slot) => ({ slot, disabled: isToday && slot <= nowHM }))
      .filter((entry) => !entry.disabled);

    if (!options.length) {
      select.innerHTML = '<option value="">Nessun tavolo oggi</option>';
      return;
    }

    select.innerHTML = options
      .map((entry) => `<option value="${entry.slot}">${entry.slot}</option>`)
      .join('');
  }

  function setupBooking() {
    const dayInput = $('#bDay');
    const form = $('#bookingForm');

    const today = new Date();
    const tomorrow = new Date(today.getTime() + 86400000);

    dayInput.min = isoLocal(today);
    dayInput.value = isoLocal(tomorrow);
    fillTimeSlots();
    dayInput.addEventListener('change', fillTimeSlots);

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const name = $('#bName').value.trim();
      const day = dayInput.value;
      const time = $('#bTime').value;

      if (!day) {
        toast('Scegli un giorno', 'alert');
        dayInput.focus();
        return;
      }
      if (!time) {
        toast('Per oggi non ci sono più tavoli: scegli domani', 'alert');
        dayInput.focus();
        return;
      }
      if (!name) {
        toast('Scrivi il tuo nome', 'alert');
        $('#bName').focus();
        return;
      }

      const people = $('#bPeople').value;
      const area = $('#bArea').value;
      const dateLabel = new Date(`${day}T12:00:00`).toLocaleDateString(cfg.locale, {
        weekday: 'long', day: 'numeric', month: 'long'
      });

      const summary = `${name} · ${people} ${Number(people) === 1 ? 'persona' : 'persone'} · ${dateLabel} alle ${time} · ${area}`;
      const waText = `Ciao BAM! Confermo la prenotazione: ${summary}.`;
      const confirm = $('#bookingConfirm');

      confirm.hidden = false;
      confirm.innerHTML = `
        <strong>Prenotazione confermata</strong>
        ${esc(summary)}
        <a class="bc-wa" href="https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener">
          Avvisaci su WhatsApp ${icon('i-arrow')}
        </a>`;

      toast('Tavolo prenotato, ci vediamo lì');
      $('#bName').value = '';
      $('#bPhone').value = '';
    });
  }

  /* -------------------------------------------------------------------------
     Carrello
     ---------------------------------------------------------------------- */
  function lineTemplate(line) {
    const lineTotal = store.lineCents(line) * line.qty;

    return `
      <div class="tray-item">
        <div>
          <p class="ti-name">${esc(line.name)}</p>
          ${line.detail ? `<p class="ti-detail">${esc(line.detail)}</p>` : ''}
          <label class="switch">
            <input type="checkbox" data-combo="${esc(line.key)}" ${line.combo ? 'checked' : ''} />
            <span class="switch-track"><span class="switch-thumb"></span></span>
            <span>Menu combo <em>+${eur(cfg.comboPrice)}</em></span>
          </label>
          <button type="button" class="ti-remove" data-action="remove-line" data-key="${esc(line.key)}"
                  aria-label="Rimuovi ${esc(line.name)} dal vassoio">
            ${icon('i-trash')}
          </button>
        </div>
        <div class="ti-right">
          <div class="qty-ctrl">
            <button type="button" data-action="qty" data-key="${esc(line.key)}" data-delta="-1"
                    aria-label="Riduci quantità di ${esc(line.name)}">${icon('i-minus')}</button>
            <span class="q">${line.qty}</span>
            <button type="button" data-action="qty" data-key="${esc(line.key)}" data-delta="1"
                    aria-label="Aumenta quantità di ${esc(line.name)}">${icon('i-plus')}</button>
          </div>
          <span class="ti-price">${eurCents(lineTotal)}</span>
        </div>
      </div>`;
  }

  function upsellTemplate(state) {
    const suggestions = BAM.menu
      .filter((item) => item.group === 'sides' || item.group === 'drinks')
      .filter((item) => !state.cart.some((line) => line.id === item.id))
      .slice(0, 3);

    if (!suggestions.length) return '';

    return `
      <div class="tray-upsell">
        <h3>Aggiungi anche</h3>
        <ul>
          ${suggestions.map((item) => `
            <li>
              <span class="tu-name">${esc(item.name)} <em>${eur(item.price)}</em></span>
              <button type="button" class="tu-add" data-action="add-item" data-id="${esc(item.id)}"
                      aria-label="Aggiungi ${esc(item.name)}">${icon('i-plus')}</button>
            </li>`).join('')}
        </ul>
      </div>`;
  }

  function orderText() {
    const { cart } = store.getState();
    const lines = ['Nuovo ordine BAM!', ''];

    cart.forEach((line) => {
      const combo = line.combo ? ' (Combo + Fries & Drink)' : '';
      lines.push(`${line.qty}× ${line.name}${combo} — ${eurCents(store.lineCents(line) * line.qty)}`);
      if (line.detail) lines.push(`   ↳ ${line.detail}`);
    });

    lines.push('', `Totale: ${eurCents(store.totals().cents)}`, '', 'Ritiro asporto / da confermare');
    return lines.join('\n');
  }

  function renderCart() {
    const state = store.getState();
    const totals = store.totals();
    const hasItems = state.cart.length > 0;

    $$('[data-cart-count]').forEach((el) => {
      el.textContent = totals.count;
      el.hidden = totals.count === 0;
      el.classList.toggle('is-visible', totals.count > 0);
    });
    $$('[data-cart-total]').forEach((el) => { el.textContent = eur(totals.total); });

    const body = $('#drawerBody');
    const activeAction = document.activeElement && document.activeElement.dataset
      ? document.activeElement.dataset.action
      : null;
    const activeKey = document.activeElement && document.activeElement.dataset
      ? document.activeElement.dataset.key
      : null;

    if (hasItems) {
      body.innerHTML = state.cart.map(lineTemplate).join('') + upsellTemplate(state);
    } else {
      body.innerHTML = `
        <div class="tray-empty">
          ${icon('i-basket')}
          <p>Il tuo vassoio è vuoto.<br>Aggiungi qualcosa di croccante.</p>
        </div>`;
    }

    // Ripristina il focus sul controllo appena usato (dopo il re-render)
    if (activeAction && activeKey) {
      const again = document.querySelector(`[data-action="${activeAction}"][data-key="${CSS.escape(activeKey)}"]`);
      if (again) again.focus({ preventScroll: true });
    }

    const baseCents = state.cart.reduce((sum, line) => sum + store.toCents(line.price) * line.qty, 0);
    const comboCount = state.cart.filter((line) => line.combo).reduce((n, line) => n + line.qty, 0);
    const rows = [];

    if (comboCount > 0) {
      rows.push(`<div class="row"><span>Subtotale</span><span>${eurCents(baseCents)}</span></div>`);
      rows.push(`<div class="row"><span>Combo ×${comboCount}</span><span>${eurCents(totals.cents - baseCents)}</span></div>`);
    }
    rows.push(`<div class="row total"><span>Totale</span><strong>${eurCents(totals.cents)}</strong></div>`);
    $('#trayTotals').innerHTML = rows.join('');

    const split = $('#splitBill');
    split.hidden = !hasItems;
    if (hasItems) {
      const range = $('#splitRange');
      $('#splitCount').textContent = state.split;
      range.value = state.split;
      range.style.setProperty('--fill', (((state.split - 1) / 9) * 100).toFixed(1) + '%');
      $('#splitResult').textContent = eur(totals.total / state.split);
    }

    const wa = $('#whatsappBtn');
    if (hasItems) {
      wa.href = `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(orderText())}`;
      wa.setAttribute('aria-disabled', 'false');
      wa.classList.remove('is-disabled');
    } else {
      wa.href = '#';
      wa.setAttribute('aria-disabled', 'true');
      wa.classList.add('is-disabled');
    }

    const copyBtn = $('[data-action="copy-order"]');
    if (copyBtn) {
      copyBtn.disabled = !hasItems;
      copyBtn.classList.toggle('is-disabled', !hasItems);
    }
  }

  /* -------------------------------------------------------------------------
     Drawer
     ---------------------------------------------------------------------- */
  let lastFocused = null;

  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

  function openDrawer() {
    const drawer = $('#drawer');
    if (drawer.classList.contains('is-open')) return;

    lastFocused = document.activeElement;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    $('#drawerOverlay').classList.add('is-open');
    document.body.classList.add('is-locked');
    $$('[data-action="open-cart"]').forEach((btn) => btn.setAttribute('aria-expanded', 'true'));

    ['#main', '.footer', '#navbar'].forEach((sel) => {
      const el = $(sel);
      if (el) el.inert = true;
    });

    window.setTimeout(() => {
      const first = drawer.querySelector(FOCUSABLE);
      if (first) first.focus({ preventScroll: true });
    }, 80);
  }

  function closeDrawer() {
    const drawer = $('#drawer');
    if (!drawer.classList.contains('is-open')) return;

    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    $('#drawerOverlay').classList.remove('is-open');
    document.body.classList.remove('is-locked');
    $$('[data-action="open-cart"]').forEach((btn) => btn.setAttribute('aria-expanded', 'false'));

    ['#main', '.footer', '#navbar'].forEach((sel) => {
      const el = $(sel);
      if (el) el.inert = false;
    });

    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus({ preventScroll: true });
    }
  }

  function trapFocus(event) {
    if (event.key !== 'Tab') return;
    const drawer = $('#drawer');
    if (!drawer.classList.contains('is-open')) return;

    const items = $$(FOCUSABLE, drawer).filter((el) => el.offsetParent !== null);
    if (!items.length) return;

    const first = items[0];
    const last = items[items.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* -------------------------------------------------------------------------
     Copia negli appunti
     ---------------------------------------------------------------------- */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* fallback sotto */ }

    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }

  /* -------------------------------------------------------------------------
     Azioni (delega unica)
     ---------------------------------------------------------------------- */
  const actions = {
    'add-item'(el) {
      const item = BAM.menu.find((entry) => entry.id === el.dataset.id);
      if (!item) return;
      store.addMenuItem(item);
      el.classList.add('is-pulsing');
      window.setTimeout(() => el.classList.remove('is-pulsing'), 520);
      toast('Aggiunto al vassoio', 'cart');
    },

    'open-cart'() { openDrawer(); },
    'close-cart'() { closeDrawer(); },

    filter(el) {
      store.setFilter(el.dataset.filter);
      syncChips();
      applyFilters();
    },

    'clear-search'() {
      const input = $('#menuSearch');
      input.value = '';
      $('.search-clear').hidden = true;
      store.setQuery('');
      applyFilters();
      input.focus();
    },

    builder(el) {
      const group = BAM.builderGroups.find((g) => g.id === el.dataset.group);
      if (!group) return;
      store.setBuilder(el.dataset.group, el.dataset.value, group.multi);
    },

    'add-custom'() {
      store.addCustom({
        name: store.builderName(),
        price: store.builderCents() / 100,
        detail: store.builderDetail()
      });
      toast('Il tuo burger è nel vassoio', 'cart');
    },

    qty(el) {
      store.changeQty(el.dataset.key, Number(el.dataset.delta));
    },

    'remove-line'(el) {
      store.removeLine(el.dataset.key);
      toast('Rimosso dal vassoio');
    },

    async 'copy-order'() {
      if (!store.getState().cart.length) return;
      const ok = await copyText(orderText());
      toast(ok ? 'Ordine copiato: incollalo dove vuoi' : 'Copia non disponibile', ok ? 'ok' : 'alert');
    },

    async copy(el) {
      const ok = await copyText(el.dataset.copy || '');
      toast(ok ? 'Indirizzo copiato' : 'Copia non disponibile', ok ? 'ok' : 'alert');
    }
  };

  /* -------------------------------------------------------------------------
     Eventi
     ---------------------------------------------------------------------- */
  function wireEvents() {
    document.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;
      const handler = actions[target.dataset.action];
      if (handler) handler(target, event);
    });

    document.addEventListener('change', (event) => {
      const combo = event.target.closest('[data-combo]');
      if (combo) store.toggleCombo(combo.dataset.combo);
    });

    const search = $('#menuSearch');
    const clear = $('.search-clear');
    let timer = 0;

    search.addEventListener('input', () => {
      const value = search.value;
      clear.hidden = value.length === 0;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        store.setQuery(value);
        applyFilters();
      }, 140);
    });

    search.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && search.value) {
        event.stopPropagation();
        search.value = '';
        clear.hidden = true;
        store.setQuery('');
        applyFilters();
      }
    });

    $('#splitRange').addEventListener('input', (event) => {
      store.setSplit(event.target.value);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeDrawer();
      trapFocus(event);
    });

    $('.nav-logo').addEventListener('click', (event) => {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    $('#year').textContent = new Date().getFullYear();
  }

  /* -------------------------------------------------------------------------
     Effetti: nav attiva, progress
     ---------------------------------------------------------------------- */
  function setupNavState() {
    const ids = ['menu', 'builder', 'prenota'];
    const sections = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!sections.length || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const hash = `#${entry.target.id}`;
        $$('.nav-link[data-nav]').forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === hash);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach((section) => observer.observe(section));
  }

  function setupProgress() {
    const bar = $('#scrollProgress');
    let ticking = false;

    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const pct = max > 0 ? (doc.scrollTop / max) * 100 : 0;
      bar.style.width = pct.toFixed(2) + '%';
    };

    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => { ticking = false; update(); });
    }, { passive: true });

    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* -------------------------------------------------------------------------
     Init
     ---------------------------------------------------------------------- */
  function init() {
    buildClaims();
    renderChips();
    renderMenu();
    renderBuilder();
    setupBooking();
    syncBuilder();

    store.subscribe((state, reason) => {
      if (reason === 'builder') syncBuilder();
      if (reason && reason.indexOf('cart') === 0) renderCart();
      if (reason === 'split') renderCart();
    });

    renderCart();
    applyFilters();
    renderStatus();
    window.setInterval(renderStatus, 60000);
    wireEvents();
    setupNavState();
    setupProgress();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window, document);
