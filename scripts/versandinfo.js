// Christmas shipping notices. 1) Order deadlines: a slim bar at the bottom of every page and a
// per-country line in the cart drawer. Always shown in English AND German,
// one below the other, regardless of the language switch.
//
// To change dates or wording, edit CONFIG below — nothing else needs touching.
// Every cut-off is "end of that day, Vienna time" (+01:00 in December).
// A country drops out of the bar once its date has passed; the whole bar
// disappears after HIDE_AFTER.
//
// 2) Christmas break (CONFIG.pause): a running banner at the top of every page.
// Before `from` it announces the break; from `from` until `until` it says the
// break is on, "In den Warenkorb" becomes "Vorbestellen" and the cart says when
// the order ships. After `until` it all disappears by itself. Same dates as
// functions/_lib/pause.js.
(function () {
  var CONFIG = {
    pause: {
      from: '2026-12-19T00:00:00+01:00', // last normal order: 18 Dec, 23:59
      until: '2027-01-08T00:00:00+01:00',
      before: {
        de: 'Bestelle bis 18. Dezember und deine Prints werden noch verschickt – dann geht Atelier Anselmi in eine kleine Weihnachtspause. Alle Bestellungen danach machen sich ab 8. Jänner auf den Weg zu dir.',
        en: 'Order by 18 December and your prints will still be shipped – then Atelier Anselmi takes a little Christmas break. All later orders will be on their way to you from 8 January.'
      },
      during: {
        de: 'Atelier Anselmi ist gerade in der Weihnachtspause – deine Bestellung macht sich ab 8. Jänner auf den Weg zu dir.',
        en: 'Atelier Anselmi is on its Christmas break – your order will be on its way to you from 8 January.'
      },
      button: { // under the "Vorbestellen" button
        de: 'Atelier Anselmi ist gerade in der Weihnachtspause – deine Bestellung wird ab 8. Jänner verschickt.',
        en: 'Atelier Anselmi is on its Christmas break – your order will ship from 8 January.'
      },
      cart: {
        de: 'Weihnachtspause: Vorbestellung – Versand ab 8. Jänner.',
        en: 'Christmas break: pre-order – ships from 8 January.'
      },
      popup: { // after "Zur Kasse" in the cart; must be confirmed with "Verstanden"
        de: {
          title: 'Weihnachtspause',
          text: 'Atelier Anselmi ist gerade in der Weihnachtspause. Deine Bestellung ist eine Vorbestellung und wird erst ab 8. Jänner verschickt.',
          ok: 'Verstanden',
          back: 'Zurück'
        },
        en: {
          title: 'Christmas break',
          text: 'Atelier Anselmi is on its Christmas break. Your order is a pre-order and will only ship from 8 January.',
          ok: 'Got it',
          back: 'Back'
        }
      }
    },
    hideAfter: '2026-12-24T00:00:00+01:00',
    storageKey: 'ea_xmas_ship_v1',
    zones: {
      AT:       { until: '2026-12-13T23:59:59+01:00', en: 'Austria',     de: 'Österreich',  enDay: '13 Dec', deDay: '13.12.' },
      DE:       { until: '2026-12-06T23:59:59+01:00', en: 'Germany',     de: 'Deutschland', enDay: '6 Dec',  deDay: '6.12.' },
      EU_OTHER: { until: '2026-12-02T23:59:59+01:00', en: 'rest of EU',  de: 'übrige EU',   enDay: '2 Dec',  deDay: '2.12.' }
    },
    // Bar order: latest deadline first.
    barOrder: ['AT', 'DE', 'EU_OTHER']
  };

  function ms(iso) { return Date.parse(iso); }
  function over() { return Date.now() >= ms(CONFIG.hideAfter); }
  function open(z) { return Date.now() <= ms(CONFIG.zones[z].until); }
  function paused() { return Date.now() >= ms(CONFIG.pause.from) && Date.now() < ms(CONFIG.pause.until); }

  // ---- Bar text -----------------------------------------------------------
  function barLines() {
    var zones = CONFIG.barOrder.filter(open);
    if (!zones.length || over()) return null;
    // Non-breaking spaces inside each entry, so "rest of EU 6 Dec" always
    // moves to the next line as a whole instead of being split.
    function glue(s) { return s.replace(/ /g, ' '); }
    // Each language: a headline, followed by all countries in one go
    // ("Austria 13 Dec · Germany 11 Dec · rest of EU 6 Dec").
    function split(headline, key, dayKey) {
      var entries = zones.map(function (z) { return glue(CONFIG.zones[z][key] + ' ' + CONFIG.zones[z][dayKey]); });
      return { a: headline, b: entries.join(' · ') };
    }
    return {
      en: split('Order for Christmas by:', 'en', 'enDay'),
      de: split('Bestellschluss für Weihnachten:', 'de', 'deDay'),
      note: {
        en: 'No guarantee – the earlier, the better.',
        de: 'Ohne Gewähr – je früher, desto besser.'
      }
    };
  }

  // ---- Cart text (zone values as used by cart.js) --------------------------
  function cartNote(zone) {
    if (paused()) return CONFIG.pause.cart;
    if (over()) return null;
    if (zone === 'GB') {
      return {
        en: 'UK: delivery before Christmas cannot be guaranteed (customs).',
        de: 'UK: Ankunft vor Weihnachten nicht garantiert (Zoll).'
      };
    }
    var z = CONFIG.zones[zone];
    if (!z) return null; // no zone chosen yet, or pickup
    if (open(zone)) {
      return {
        en: 'Order by ' + z.enDay + ' – should arrive before Christmas.',
        de: 'Bestellung bis ' + z.deDay + ' – kommt voraussichtlich vor Weihnachten an.'
      };
    }
    return {
      en: 'The Christmas order deadline for this country has passed – arrival before Christmas cannot be guaranteed.',
      de: 'Der Bestellschluss für Weihnachten ist für dieses Land vorbei – Ankunft vor Weihnachten nicht mehr garantiert.'
    };
  }

  // ---- Pre-order popup (called by cart.js before going to checkout) ----------
  // Outside the break `proceed` runs straight away. During the break a dialog
  // asks the customer to confirm the January shipping first.
  function confirmPreorder(proceed) {
    if (!paused()) { proceed(); return; }
    var txt = CONFIG.pause.popup[window.i18n && window.i18n.getLang() === 'en' ? 'en' : 'de'];
    var lastFocus = document.activeElement;

    var backdrop = document.createElement('div');
    backdrop.className = 'pause-popup-backdrop';
    var box = document.createElement('div');
    box.className = 'pause-popup';
    box.setAttribute('role', 'alertdialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'pause-popup-title');
    box.setAttribute('aria-describedby', 'pause-popup-text');
    var h = document.createElement('h2');
    h.id = 'pause-popup-title';
    h.textContent = txt.title;
    var p = document.createElement('p');
    p.id = 'pause-popup-text';
    p.textContent = txt.text;
    var ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'produkt-kaufen-btn pause-popup-ok';
    ok.textContent = txt.ok;
    var back = document.createElement('button');
    back.type = 'button';
    back.className = 'pause-popup-back';
    back.textContent = txt.back;
    box.appendChild(h);
    box.appendChild(p);
    box.appendChild(ok);
    box.appendChild(back);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
    ok.focus();

    function done(confirmed) {
      document.removeEventListener('keydown', onKey, true);
      backdrop.remove();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
      if (confirmed) proceed();
    }
    // Escape closes only the popup, not the cart behind it; Tab stays inside.
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(false); }
      else if (e.key === 'Tab') {
        e.preventDefault();
        (document.activeElement === ok ? back : ok).focus();
      }
    }
    document.addEventListener('keydown', onKey, true);
    ok.addEventListener('click', function () { done(true); });
    back.addEventListener('click', function () { done(false); });
    backdrop.addEventListener('click', function (e) { if (e.target === backdrop) done(false); });
  }

  window.AtelierXmas = { cartNote: cartNote, confirmPreorder: confirmPreorder };

  // ---- Styles ---------------------------------------------------------------
  var css =
    '.xmas-bar{position:fixed;left:0;right:0;bottom:0;z-index:90;' +
      'display:flex;align-items:center;justify-content:center;' +
      'padding:.45rem 2.6rem calc(.45rem + env(safe-area-inset-bottom)) 1rem;' +
      // Cream yellow of the Wild im West star (#fff9dc), burgundy text.
      'background:#fff9dc;color:var(--burgunder,#651122);border-top:1px solid rgba(101,17,34,.25);' +
      'font-family:var(--font-body,monospace);font-size:.72rem;line-height:1.45;text-align:center}' +
    // English and German side by side, each: deadline line + small note.
    '.xmas-bar-cols{display:flex;justify-content:center;gap:.25rem 3rem}' +
    '.xmas-bar-note{display:block;font-size:.9em;opacity:.8}' +
    '.xmas-bar-close{position:absolute;top:50%;right:.6rem;transform:translateY(-50%);' +
      'background:none;border:0;color:inherit;font-size:1.3rem;line-height:1;padding:.4rem .6rem;cursor:pointer}' +
    '.xmas-bar-close:hover{color:var(--rosa,#d69ba5)}' +
    '.cart-xmas-note{font-size:.72rem;margin:-.5rem 0 1.25rem;white-space:pre-line}' +
    '.pause-bar{position:fixed;top:0;left:0;right:0;z-index:103;overflow:hidden;' +
      'padding:.55rem 0;background:var(--rosa,#d69ba5);color:var(--burgunder,#651122);' +
      'box-shadow:0 3px 12px rgba(101,17,34,.18);' +
      'font-family:var(--font-body,monospace);font-size:.75rem;line-height:1.4;letter-spacing:.04em}' +
    '.pause-bar-track{display:flex;width:max-content;animation:pause-run 40s linear infinite}' +
    '.pause-bar:hover .pause-bar-track{animation-play-state:paused}' +
    '.pause-bar-group{display:flex;justify-content:space-around;min-width:100vw;white-space:nowrap}' +
    '.pause-bar-group span{padding:0 1.25rem}' +
    '@keyframes pause-run{to{transform:translateX(-50%)}}' +
    // No motion wanted: show both texts standing still, wrapped.
    '@media (prefers-reduced-motion:reduce){.pause-bar-track{animation:none;width:auto}' +
      '.pause-bar-group{flex-direction:column;min-width:0;width:100%;white-space:normal;text-align:center}' +
      '.pause-bar-group[aria-hidden],.pause-bar-group span[aria-hidden]{display:none}}' +
    // Gone again if the stock check turns the button into "Ausverkauft".
    '.produkt-kaufen-btn:disabled+.pause-note{display:none}' +
    '.pause-note{font-weight:700}' +
    'body.has-pause{padding-top:var(--pause-h,0px)}' +
    'body.has-pause header{top:var(--pause-h,0px)}' +
    '@media (min-width:769px){body.has-pause .produkt-gallery{top:calc(8rem + var(--pause-h,0px))}}' +
    '@media (max-width:768px){.pause-bar{font-size:.68rem;padding:.45rem 0}}' +
    '.pause-popup-backdrop{position:fixed;inset:0;z-index:300;background:rgba(101,17,34,.45);' +
      'display:flex;align-items:center;justify-content:center;padding:1.25rem}' +
    '.pause-popup{background:var(--buttergelb,#fff9dc);color:var(--burgunder,#651122);max-width:24rem;width:100%;' +
      'border-radius:6px;padding:2rem 1.75rem 1.5rem;text-align:center;box-shadow:0 12px 40px rgba(101,17,34,.3);' +
      'font-family:var(--font-body,monospace)}' +
    '.pause-popup h2{margin:0 0 .9rem;font-size:1.3rem}' +
    '.pause-popup p{margin:0 0 1.5rem;font-size:.9rem;line-height:1.55}' +
    '.pause-popup-ok{width:100%;padding-left:1rem;padding-right:1rem}' +
    '.pause-popup-back{display:block;margin:.9rem auto 0;background:none;border:none;color:inherit;' +
      'font-family:inherit;font-size:.8rem;text-decoration:underline;cursor:pointer}' +
    '@media (max-width:768px){.xmas-bar{font-size:.66rem;padding-left:.75rem}.xmas-bar-cols{flex-direction:column}}' +
    '@media (max-width:480px){.xmas-bar{padding-right:2rem;font-size:.6rem}}';

  function addStyle() {
    var s = document.createElement('style');
    s.textContent = css;
    document.head.appendChild(s);
  }

  // ---- Bar ------------------------------------------------------------------
  function dismissed() {
    try { return localStorage.getItem(CONFIG.storageKey) === '1'; } catch (e) { return false; }
  }

  function buildBar() {
    var lines = barLines();
    if (!lines || dismissed()) return;
    var bar = document.createElement('div');
    bar.className = 'xmas-bar';
    bar.setAttribute('role', 'note');
    var text = document.createElement('div');
    text.className = 'xmas-bar-cols';
    ['en', 'de'].forEach(function (l) {
      var p = document.createElement('p');
      p.lang = l;
      var deadline = document.createElement('strong');
      deadline.textContent = lines[l].b;
      var note = document.createElement('span');
      note.className = 'xmas-bar-note';
      note.textContent = lines.note[l];
      p.appendChild(document.createTextNode(lines[l].a + ' '));
      p.appendChild(deadline);
      p.appendChild(note);
      text.appendChild(p);
    });
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'xmas-bar-close';
    close.setAttribute('aria-label', 'Close / Schließen');
    close.innerHTML = '&times;';
    close.addEventListener('click', function () {
      bar.remove();
      try { localStorage.setItem(CONFIG.storageKey, '1'); } catch (e) { /* private mode: just hide for now */ }
    });
    bar.appendChild(text);
    bar.appendChild(close);
    document.body.appendChild(bar);
  }

  // ---- Christmas break --------------------------------------------------------
  // Running banner above the (fixed) header; header and page move down by its
  // height. The text is in the track twice so the loop has no seam.
  function buildTopBanner(texts) {
    var el = document.createElement('div');
    el.className = 'pause-bar';
    el.setAttribute('role', 'note');
    var track = document.createElement('div');
    track.className = 'pause-bar-track';
    var group = document.createElement('div');
    group.className = 'pause-bar-group';
    ['de', 'en'].forEach(function (l) {
      var span = document.createElement('span');
      span.lang = l;
      span.textContent = texts[l];
      group.appendChild(span);
      var star = document.createElement('span');
      star.setAttribute('aria-hidden', 'true');
      star.textContent = '✦';
      group.appendChild(star);
    });
    var copy = group.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.appendChild(group);
    track.appendChild(copy);
    el.appendChild(track);
    document.body.appendChild(el);
    document.body.classList.add('has-pause');
    function measure() {
      document.documentElement.style.setProperty('--pause-h', el.offsetHeight + 'px');
      // Same reading speed on every screen: about 60px per second.
      track.style.animationDuration = Math.round(group.offsetWidth / 60) + 's';
    }
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    window.addEventListener('resize', measure);
  }

  // Only buttons that would add to the cart; sold-out ones keep their label.
  function relabelBuyButtons() {
    document.querySelectorAll('.produkt-kaufen-btn[data-i18n="produkt.inDenWarenkorb"]').forEach(function (btn) {
      if (btn.disabled) return;
      btn.setAttribute('data-i18n', 'produkt.vorbestellen');
      btn.textContent = window.i18n ? window.i18n.t('produkt.vorbestellen') : 'Vorbestellen';

      var note = document.createElement('p');
      note.className = 'produkt-verfuegbar-hinweis pause-note';
      function setText() {
        note.textContent = CONFIG.pause.button[window.i18n && window.i18n.getLang() === 'en' ? 'en' : 'de'];
      }
      setText();
      document.addEventListener('langchange', setText);
      btn.insertAdjacentElement('afterend', note);
    });
  }

  function init() {
    if (paused()) {
      buildTopBanner(CONFIG.pause.during);
      relabelBuyButtons();
    } else if (Date.now() < ms(CONFIG.pause.from)) {
      buildTopBanner(CONFIG.pause.before);
    }
    buildBar();
  }

  addStyle();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
