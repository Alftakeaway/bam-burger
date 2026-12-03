/* ============================================================================
   BAM! — store.js
   Stato applicativo + persistenza. Nessun accesso al DOM: qui vivono solo dati.
   Espone un piccolo store osservabile (get / set / subscribe).
   ========================================================================== */
(function (window) {
  'use strict';

  const BAM = window.BAM;
  const cfg = BAM.config;

  const listeners = new Set();
  const toCents = (v) => Math.round((Number(v) || 0) * 100);
  const toEuro = (c) => Math.round(c) / 100;

  /* -------------------------------------------------------------------------
     Stato iniziale
     ---------------------------------------------------------------------- */
  const defaultBuilder = { patty: 'single', cheese: 'cheddar', extras: [], sauce: 'bam' };

  const state = {
    cart: [],
    split: 2,
    filter: 'all',
    query: '',
    builder: { ...defaultBuilder, extras: [] }
  };

  /* -------------------------------------------------------------------------
     Persistenza (solo carrello e divisone conto)
     ---------------------------------------------------------------------- */
  function safeParse(raw) {
    try { return JSON.parse(raw); } catch { return null; }
  }

  function normalizeLine(line) {
    if (!line || typeof line !== 'object') return null;
    const price = Number(line.price);
    const qty = Math.round(Number(line.qty));
    if (!line.key || !line.name || !Number.isFinite(price) || price < 0) return null;
    if (!Number.isFinite(qty) || qty < 1) return null;
    return {
      key: String(line.key),
      id: line.id ? String(line.id) : null,
      name: String(line.name),
      price: toEuro(toCents(price)),
      qty: Math.min(qty, 99),
      combo: Boolean(line.combo),
      detail: line.detail ? String(line.detail) : '',
      custom: Boolean(line.custom)
    };
  }

  function hydrate() {
    let saved = null;
    try { saved = safeParse(window.localStorage.getItem(cfg.storageKey)); } catch { /* storage bloccato */ }
    if (!saved) return;

    if (Array.isArray(saved.cart)) {
      state.cart = saved.cart.map(normalizeLine).filter(Boolean);
    }
    const split = Math.round(Number(saved.split));
    if (Number.isFinite(split)) state.split = Math.min(Math.max(split, 1), 10);
  }

  function persist() {
    try {
      window.localStorage.setItem(cfg.storageKey, JSON.stringify({
        cart: state.cart,
        split: state.split
      }));
    } catch { /* modalità privata: si continua senza persistenza */ }
  }

  /* -------------------------------------------------------------------------
     Notifica
     ---------------------------------------------------------------------- */
  function emit(reason) {
    listeners.forEach((fn) => {
      try { fn(state, reason); } catch (err) { console.error('[BAM] listener', err); }
    });
  }

  /* -------------------------------------------------------------------------
     Prezzi
     ---------------------------------------------------------------------- */
  function lineCents(line) {
    return toCents(line.price) + (line.combo ? toCents(cfg.comboPrice) : 0);
  }

  function totals() {
    let cents = 0;
    let count = 0;
    state.cart.forEach((line) => {
      cents += lineCents(line) * line.qty;
      count += line.qty;
    });
    return { cents, total: toEuro(cents), count };
  }

  /* -------------------------------------------------------------------------
     Carrello
     ---------------------------------------------------------------------- */
  let customSeq = 0;

  function addMenuItem(item) {
    const existing = state.cart.find((l) => l.id === item.id && !l.custom);
    if (existing) {
      existing.qty = Math.min(existing.qty + 1, 99);
    } else {
      state.cart.push({
        key: 'item:' + item.id,
        id: item.id,
        name: item.name,
        price: item.price,
        qty: 1,
        combo: false,
        detail: '',
        custom: false
      });
    }
    persist();
    emit('cart:add');
  }

  function addCustom(payload) {
    customSeq += 1;
    state.cart.push({
      key: 'custom:' + Date.now() + ':' + customSeq,
      id: null,
      name: payload.name,
      price: toEuro(toCents(payload.price)),
      qty: 1,
      combo: false,
      detail: payload.detail || '',
      custom: true
    });
    persist();
    emit('cart:add-custom');
  }

  function setQty(key, qty) {
    const line = state.cart.find((l) => l.key === key);
    if (!line) return;
    const next = Math.round(qty);
    if (next <= 0) {
      state.cart = state.cart.filter((l) => l.key !== key);
    } else {
      line.qty = Math.min(next, 99);
    }
    persist();
    emit('cart:qty');
  }

  function changeQty(key, delta) {
    const line = state.cart.find((l) => l.key === key);
    if (!line) return;
    setQty(key, line.qty + delta);
  }

  function removeLine(key) {
    state.cart = state.cart.filter((l) => l.key !== key);
    persist();
    emit('cart:remove');
  }

  function toggleCombo(key) {
    const line = state.cart.find((l) => l.key === key);
    if (!line) return;
    line.combo = !line.combo;
    persist();
    emit('cart:combo');
  }

  function clearCart() {
    state.cart = [];
    persist();
    emit('cart:clear');
  }

  /* -------------------------------------------------------------------------
     Builder
     ---------------------------------------------------------------------- */
  function setBuilder(groupId, value, multi) {
    const group = BAM.builderGroups.find((g) => g.id === groupId);
    if (!group) return;

    if (multi) {
      const list = state.builder.extras;
      const idx = list.indexOf(value);
      if (idx > -1) list.splice(idx, 1);
      else list.push(value);
    } else {
      state.builder[groupId] = value;
    }
    emit('builder');
  }

  function builderOption(groupId, value) {
    const group = BAM.builderGroups.find((g) => g.id === groupId);
    return group ? group.options.find((o) => o.value === value) : null;
  }

  function builderCents() {
    let cents = toCents(cfg.basePrice);
    BAM.builderGroups.forEach((group) => {
      if (group.multi) {
        state.builder.extras.forEach((value) => {
          const opt = group.options.find((o) => o.value === value);
          if (opt) cents += toCents(opt.price);
        });
      } else {
        const opt = group.options.find((o) => o.value === state.builder[group.id]);
        if (opt) cents += toCents(opt.price);
      }
    });
    return cents;
  }

  function builderLayers() {
    const meta = BAM.layerMeta;
    const layers = [{ type: 'bun', label: meta.bun.label }];

    const patty = builderOption('patty', state.builder.patty);
    const pattyCount = { single: 1, double: 2, triple: 3 }[state.builder.patty] || 1;
    const pattyLabel = meta.patty.label + (pattyCount > 1 ? ' ×' + pattyCount : '');
    layers.push({ type: 'patty', label: pattyLabel });

    if (state.builder.cheese !== 'none') {
      const cheese = builderOption('cheese', state.builder.cheese);
      layers.push({ type: 'cheese', label: cheese ? cheese.label : 'Formaggio' });
    }

    state.builder.extras.forEach((value) => {
      const opt = builderOption('extras', value);
      if (opt) layers.push({ type: 'extras', label: opt.label });
    });

    const sauce = builderOption('sauce', state.builder.sauce);
    if (sauce) layers.push({ type: 'sauce', label: sauce.label });

    return layers;
  }

  function builderName() {
    const short = BAM.shortNames;
    return 'Custom ' + short.patty[state.builder.patty] + ' · ' + short.cheese[state.builder.cheese];
  }

  function builderDetail() {
    const parts = [];
    state.builder.extras.forEach((value) => {
      const opt = builderOption('extras', value);
      if (opt) parts.push(opt.label);
    });
    const sauce = builderOption('sauce', state.builder.sauce);
    if (sauce) parts.push(sauce.label);
    return parts.join(' · ');
  }

  /* -------------------------------------------------------------------------
     API pubblica
     ---------------------------------------------------------------------- */
  BAM.store = {
    getState: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setFilter(filter) { state.filter = filter; emit('filter'); },
    setQuery(query) { state.query = query; emit('query'); },
    setSplit(n) {
      state.split = Math.min(Math.max(Math.round(n) || 1, 1), 10);
      persist();
      emit('split');
    },
    addMenuItem,
    addCustom,
    changeQty,
    setQty,
    removeLine,
    toggleCombo,
    clearCart,
    setBuilder,
    totals,
    lineCents,
    builderCents,
    builderLayers,
    builderName,
    builderDetail,
    toCents,
    toEuro
  };

  hydrate();
})(window);
