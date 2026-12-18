(function () {
  // Kill switch: flip to false to instantly hide the cart icon/drawer
  // everywhere and show "Bald verfügbar" instead of a working buy button
  // (matching functions/api/create-checkout-session.js's own kill switch).
  window.SHOP_ENABLED = true;

  var STORAGE_KEY = 'ea_cart';
  var SHIPPING_ZONE_KEY = 'ea_cart_shipping_zone';
  // The site is served from GitHub Pages (anselmi.at); only this one
  // endpoint runs on Cloudflare Pages, since GitHub Pages can't run server
  // code. That makes this a cross-origin request — see the matching CORS
  // headers in functions/api/create-checkout-session.js.
  var CHECKOUT_ENDPOINT = 'https://atelier-anselmi.pages.dev/api/create-checkout-session';

  function readCart() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function itemKey(item) {
    return item.id + '::' + item.size;
  }

  // Live stock, fetched once on load (see fetchStock() below). The cart is
  // a UX convenience only here too — create-checkout-session.js re-checks
  // the real value right before a Stripe session is created, so a
  // stale/missing fetch here can't oversell anything, it just means the
  // qty stepper won't grey out until the authoritative check at checkout.
  var stockCache = null;

  function remainingForItem(id, size) {
    return (stockCache && stockCache[id] && typeof stockCache[id][size] === 'number')
      ? stockCache[id][size]
      : null;
  }

  function fetchStock() {
    fetch('https://atelier-anselmi.pages.dev/api/stock')
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (stock) {
        if (!stock) return;
        stockCache = stock;
        renderDrawer();
      })
      .catch(function () { /* qty cap just won't show, checkout still enforces it */ });
  }

  var VALID_ZONES = ['AT', 'DE', 'EU_OTHER', 'GB', 'PICKUP_1129', 'PICKUP_1213', 'CA'];

  // Kanada: alle Prints, von den Originalen nur das Amsterdam-Original (Mirror
  // von canShipToCanada() in functions/_lib/shippingRates.js; der Server
  // erzwingt es, das Dropdown blendet die Option nur aus).
  var CANADA_ORIGINAL_IDS = ['langs-de-amsterdamse-grachten-original'];
  function canadaAllowed(items) {
    items = items || readCart();
    return items.length > 0 && items.every(function (i) {
      return i.size !== 'Original' || CANADA_ORIGINAL_IDS.indexOf(i.id) !== -1;
    });
  }

  // Versandkosten in Euro, nur zur Anzeige im Dropdown. Mirror von COUNTRIES in
  // functions/_lib/shippingRates.js – bei Preisänderungen beide anpassen
  // (verrechnet wird immer, was dort steht).
  var SHIPPING_RATES = {
    AT:       { PM45: 5.21,  ORIGINAL: 15 },
    DE:       { PM45: 12.62, ORIGINAL: 20 },
    EU_OTHER: { PM45: 16.54, ORIGINAL: 25 },
    GB:       { PM45: 12.40, A3: 17.25, ORIGINAL: 22.55 },
    CA:       { PM45: 19.40, A3: 27.90, ORIGINAL: 42.13 }
  };

  // Das größte Format im Warenkorb bestimmt den Tarif (wie requiredShippingFormat
  // in functions/api/create-checkout-session.js).
  function shippingPrice(zone, items) {
    var format = items.some(function (i) { return i.size === 'Original'; }) ? 'ORIGINAL'
      : items.some(function (i) { return i.size === 'A3'; }) ? 'A3' : 'PM45';
    var rate = SHIPPING_RATES[zone];
    return format in rate ? rate[format] : rate.PM45;
  }

  function updateZoneLabels(items) {
    if (!shippingZoneSelect) return;
    var names = {
      '': t('cart.versandland.placeholder', 'Bitte wählen …'),
      AT: t('cart.versandland.at', 'Österreich'),
      DE: t('cart.versandland.de', 'Deutschland'),
      EU_OTHER: t('cart.versandland.eu', 'Übrige EU'),
      GB: 'UK', // der volle Name wäre mit Preis am Handy abgeschnitten
      PICKUP_1129: t('cart.abholung.1129', 'Abholung Wild im West – 29.11.'),
      PICKUP_1213: t('cart.abholung.1213', 'Abholung Wild im West – 13.12.'),
      CA: t('cart.versandland.ca', 'Kanada')
    };
    Array.prototype.forEach.call(shippingZoneSelect.options, function (opt) {
      var label = names[opt.value];
      if (items.length && SHIPPING_RATES[opt.value]) {
        label += ' · € ' + shippingPrice(opt.value, items).toFixed(2).replace('.', ',');
      }
      opt.textContent = label;
    });
  }

  function isPickup(zone) { return zone === 'PICKUP_1129' || zone === 'PICKUP_1213'; }

  // Last moment to order each pickup date. Mirror of `until` in
  // functions/_lib/pickup.js — keep both in sync; the server is what really
  // enforces it, this only hides the option in the cart once it has passed.
  var PICKUP_UNTIL = {
    PICKUP_1129: '2026-11-28T19:00:00+01:00',
    PICKUP_1213: '2026-12-12T18:00:00+01:00'
  };
  function pickupClosed(zone) {
    return !!PICKUP_UNTIL[zone] && Date.now() > Date.parse(PICKUP_UNTIL[zone]);
  }

  function getShippingZone() {
    try {
      var zone = localStorage.getItem(SHIPPING_ZONE_KEY);
      if (pickupClosed(zone)) return '';
      return VALID_ZONES.indexOf(zone) !== -1 ? zone : '';
    } catch (e) {
      return '';
    }
  }

  function setShippingZone(zone) {
    try {
      if (VALID_ZONES.indexOf(zone) !== -1) localStorage.setItem(SHIPPING_ZONE_KEY, zone);
      else localStorage.removeItem(SHIPPING_ZONE_KEY);
    } catch (e) { /* ignore */ }
  }

  function formatPrice(n) {
    return Number.isInteger(n) ? ('€ ' + n + ',–') : ('€ ' + n.toFixed(2).replace('.', ','));
  }

  function count(items) {
    return (items || readCart()).reduce(function (sum, i) { return sum + i.qty; }, 0);
  }

  function total(items) {
    return (items || readCart()).reduce(function (sum, i) { return sum + i.qty * i.price; }, 0);
  }

  function writeCart(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    renderBadge(items);
    renderDrawer(items);
    document.dispatchEvent(new CustomEvent('cartchange', { detail: { items: items } }));
  }

  function add(item) {
    var items = readCart();
    var key = itemKey(item);
    var existing = items.filter(function (i) { return itemKey(i) === key; })[0];
    var desiredQty = (existing ? existing.qty : 0) + (item.qty || 1);
    var remaining = remainingForItem(item.id, item.size);
    var finalQty = remaining !== null ? Math.min(desiredQty, remaining) : desiredQty;
    if (existing) {
      existing.qty = finalQty;
    } else {
      items.push({
        id: item.id,
        name: item.name,
        size: item.size,
        price: item.price,
        image: item.image,
        qty: finalQty,
        preorder: !!item.preorder
      });
    }
    writeCart(items);
    open();
  }

  function updateQty(key, delta) {
    var items = readCart();
    var item = items.filter(function (i) { return itemKey(i) === key; })[0];
    if (!item) return;
    var newQty = item.qty + delta;
    if (delta > 0) {
      var remaining = remainingForItem(item.id, item.size);
      if (remaining !== null) newQty = Math.min(newQty, remaining);
    }
    item.qty = newQty;
    if (item.qty <= 0) {
      items = items.filter(function (i) { return itemKey(i) !== key; });
    }
    writeCart(items);
  }

  function removeItem(key) {
    writeCart(readCart().filter(function (i) { return itemKey(i) !== key; }));
  }

  function clear() {
    writeCart([]);
  }

  // ---------- DOM ----------

  var toggleEl, badgeEl, drawerEl, overlayEl, itemsEl, totalEl, checkoutBtn, emptyEl, errorEl, shippingZoneSelect;

  function t(key, fallback) {
    if (window.i18n && window.i18n.t) {
      var val = window.i18n.t(key);
      if (val) return val;
    }
    return fallback;
  }

  function buildToggle() {
    var header = document.querySelector('header');
    if (!header) return;
    toggleEl = document.createElement('button');
    toggleEl.type = 'button';
    toggleEl.className = 'cart-toggle';
    toggleEl.setAttribute('aria-label', t('cart.oeffnen', 'Warenkorb öffnen'));
    toggleEl.innerHTML =
      '<span class="cart-icon" aria-hidden="true"></span>' +
      '<span class="cart-count">0</span>';
    toggleEl.addEventListener('click', toggle);
    header.appendChild(toggleEl);
    badgeEl = toggleEl.querySelector('.cart-count');
  }

  function buildDrawer() {
    overlayEl = document.createElement('div');
    overlayEl.className = 'cart-overlay';
    overlayEl.addEventListener('click', close);

    drawerEl = document.createElement('aside');
    drawerEl.className = 'cart-drawer';
    drawerEl.setAttribute('aria-hidden', 'true');
    drawerEl.inert = true;
    drawerEl.innerHTML =
      '<div class="cart-drawer-header">' +
        '<h2></h2>' +
        '<button type="button" class="cart-close">&times;</button>' +
      '</div>' +
      '<div class="cart-items"></div>' +
      '<p class="cart-empty"></p>' +
      '<div class="cart-footer">' +
        '<div class="cart-total-row"><span class="cart-total-label"></span><span class="cart-total-value">€ 0,–</span></div>' +
        '<p class="cart-shipping-note"></p>' +
        '<div class="cart-shipping-zone">' +
          '<label class="cart-shipping-zone-label" for="cartShippingZone"></label>' +
          '<select id="cartShippingZone" class="cart-shipping-zone-select">' +
            '<option value=""></option>' +
            '<option value="AT"></option>' +
            '<option value="DE"></option>' +
            '<option value="EU_OTHER"></option>' +
            '<option value="GB"></option>' +
            '<option value="PICKUP_1129"></option>' +
            '<option value="PICKUP_1213"></option>' +
            '<option value="CA"></option>' +
          '</select>' +
        '</div>' +
        '<p class="cart-xmas-note"></p>' +
        '<p class="cart-preorder-note"></p>' +
        '<button type="button" class="cart-checkout-btn produkt-kaufen-btn"></button>' +
        '<p class="cart-error"></p>' +
      '</div>';

    document.body.appendChild(overlayEl);
    document.body.appendChild(drawerEl);

    itemsEl = drawerEl.querySelector('.cart-items');
    emptyEl = drawerEl.querySelector('.cart-empty');
    totalEl = drawerEl.querySelector('.cart-total-value');
    checkoutBtn = drawerEl.querySelector('.cart-checkout-btn');
    errorEl = drawerEl.querySelector('.cart-error');
    shippingZoneSelect = drawerEl.querySelector('.cart-shipping-zone-select');

    drawerEl.querySelector('.cart-close').addEventListener('click', close);
    checkoutBtn.addEventListener('click', checkout);
    shippingZoneSelect.value = getShippingZone();
    shippingZoneSelect.addEventListener('change', function () {
      setShippingZone(shippingZoneSelect.value);
      errorEl.textContent = '';
      updateShippingNote();
    });

    updateTexts();
  }

  function updateTexts() {
    if (toggleEl) toggleEl.setAttribute('aria-label', t('cart.oeffnen', 'Warenkorb öffnen'));
    if (!drawerEl) return;
    drawerEl.querySelector('.cart-drawer-header h2').textContent = t('cart.titel', 'Warenkorb');
    drawerEl.querySelector('.cart-close').setAttribute('aria-label', t('cart.schliessen', 'Schließen'));
    emptyEl.textContent = t('cart.leer', 'Dein Warenkorb ist leer.');
    drawerEl.querySelector('.cart-total-label').textContent = t('cart.zwischensumme', 'Zwischensumme');
    drawerEl.querySelector('.cart-shipping-zone-label').textContent = t('cart.versandland', 'Versand / Abholung');
    var zoneOptions = shippingZoneSelect.querySelectorAll('option');
    // Once the order deadline has passed the pickup date is no longer offered.
    zoneOptions[5].hidden = zoneOptions[5].disabled = pickupClosed('PICKUP_1129');
    zoneOptions[6].hidden = zoneOptions[6].disabled = pickupClosed('PICKUP_1213');
    updateCanadaOption();
    if (pickupClosed(shippingZoneSelect.value)) shippingZoneSelect.value = '';
    updateShippingNote();
    if (!checkoutBtn.disabled) {
      checkoutBtn.textContent = t('cart.zurKasse', 'Zur Kasse');
    }
    renderDrawer();
  }

  // Kanada nur anbieten (und auswählbar lassen), solange nichts im Warenkorb
  // liegt, das nicht dorthin versendet wird.
  function updateCanadaOption(items) {
    if (!shippingZoneSelect) return;
    var opt = shippingZoneSelect.querySelector('option[value="CA"]');
    if (!opt) return;
    var ok = canadaAllowed(items);
    opt.hidden = opt.disabled = !ok;
    if (!ok && shippingZoneSelect.value === 'CA') {
      shippingZoneSelect.value = '';
      setShippingZone('');
      updateShippingNote();
    }
  }

  // "zzgl. Versand" bei Versand, bei Abholung: kostenlos + Vorauszahlung.
  function updateShippingNote() {
    if (!drawerEl) return;
    var note = drawerEl.querySelector('.cart-shipping-note');
    var zone = getShippingZone();
    note.textContent = zone === 'PICKUP_1129'
      ? t('cart.abholhinweis.1129', 'Abholung ohne Versandkosten – Bezahlung vorab online. Vorbestellen bis 28.11., 19 Uhr.')
      : zone === 'PICKUP_1213'
        ? t('cart.abholhinweis.1213', 'Abholung ohne Versandkosten – Bezahlung vorab online. Vorbestellen bis 12.12., 18 Uhr.')
      : isPickup(zone)
        ? t('cart.abholhinweis', 'Abholung ohne Versandkosten – Bezahlung vorab online')
        : zone === 'CA'
          ? t('cart.versandhinweis.ca', 'zzgl. Versand. Zoll, Steuern und Einfuhrabgaben für Kanada sind nicht im Preis enthalten und können bei der Einfuhr für dich anfallen.')
          : zone === 'GB'
            ? t('cart.versandhinweis.uk', 'zzgl. Versand. Zoll, Steuern und Einfuhrabgaben für das Vereinigte Königreich sind nicht im Preis enthalten und können bei der Einfuhr für dich anfallen.')
            : t('cart.versandhinweis', 'zzgl. Versand');

    // Christmas shipping line (EN + DE, see scripts/versandinfo.js).
    var xmasEl = drawerEl.querySelector('.cart-xmas-note');
    var xmas = window.AtelierXmas ? window.AtelierXmas.cartNote(getShippingZone()) : null;
    xmasEl.textContent = xmas ? xmas.en + '\n' + xmas.de : '';
    xmasEl.style.display = xmas ? '' : 'none';
  }

  function renderBadge(items) {
    if (!badgeEl) return;
    var c = count(items);
    badgeEl.textContent = c;
    badgeEl.classList.toggle('visible', c > 0);
  }

  function renderDrawer(items) {
    if (!itemsEl) return;
    items = items || readCart();
    updateCanadaOption(items);
    updateZoneLabels(items);
    itemsEl.innerHTML = '';
    emptyEl.style.display = items.length ? 'none' : 'block';
    checkoutBtn.style.display = items.length ? '' : 'none';
    drawerEl.querySelector('.cart-total-row').style.display = items.length ? '' : 'none';
    drawerEl.querySelector('.cart-shipping-note').style.display = items.length ? '' : 'none';
    if (items.length) updateShippingNote();
    else drawerEl.querySelector('.cart-xmas-note').style.display = 'none';

    var preorderNoteEl = drawerEl.querySelector('.cart-preorder-note');
    var hasPreorder = items.some(function (i) { return i.preorder; });
    var hasInStock = items.some(function (i) { return !i.preorder; });
    if (hasPreorder && hasInStock) {
      preorderNoteEl.textContent = t('cart.vorbestellHinweis', 'Enthält eine Vorbestellung – die gesamte Bestellung wird gemeinsam zum Liefertermin der Vorbestellung (Ende August) verschickt.');
      preorderNoteEl.style.display = 'block';
    } else {
      preorderNoteEl.style.display = 'none';
    }

    items.forEach(function (item) {
      var key = itemKey(item);
      var remaining = remainingForItem(item.id, item.size);
      var atMax = remaining !== null && item.qty >= remaining;
      var row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML =
        '<img src="' + item.image + '" alt="" class="cart-item-img">' +
        '<div class="cart-item-info">' +
          '<p class="cart-item-name">' + item.name + '</p>' +
          '<p class="cart-item-size">' + item.size + '</p>' +
          '<div class="cart-item-qty">' +
            '<button type="button" class="cart-qty-btn" data-action="dec" aria-label="-">&minus;</button>' +
            '<span>' + item.qty + '</span>' +
            '<button type="button" class="cart-qty-btn" data-action="inc" aria-label="+"' +
              (atMax ? ' disabled title="' + t('cart.maxErreicht', 'Maximal verfügbare Menge erreicht') + '"' : '') +
            '>+</button>' +
          '</div>' +
        '</div>' +
        '<div class="cart-item-right">' +
          '<p class="cart-item-price">' + formatPrice(item.price * item.qty) + '</p>' +
          '<button type="button" class="cart-item-remove" aria-label="' + t('cart.entfernen', 'Entfernen') + '">&times;</button>' +
        '</div>';

      row.querySelector('[data-action="dec"]').addEventListener('click', function () { updateQty(key, -1); });
      row.querySelector('[data-action="inc"]').addEventListener('click', function () { updateQty(key, 1); });
      row.querySelector('.cart-item-remove').addEventListener('click', function () { removeItem(key); });

      itemsEl.appendChild(row);
    });

    totalEl.textContent = formatPrice(total(items));
  }

  function open() {
    if (!drawerEl) return;
    drawerEl.classList.add('open');
    overlayEl.classList.add('open');
    drawerEl.setAttribute('aria-hidden', 'false');
    drawerEl.inert = false;
  }

  function close() {
    if (!drawerEl) return;
    drawerEl.classList.remove('open');
    overlayEl.classList.remove('open');
    drawerEl.setAttribute('aria-hidden', 'true');
    drawerEl.inert = true;
  }

  function toggle() {
    if (drawerEl && drawerEl.classList.contains('open')) close(); else open();
  }

  function checkout() {
    var items = readCart();
    if (!items.length) return;
    errorEl.textContent = '';

    // The shipping zone decides which single shipping rate the server offers
    // Stripe — required so nobody can pick a cheaper zone than where the
    // order is actually going.
    var zone = getShippingZone();
    if (!zone) {
      errorEl.textContent = t('cart.versandland.fehlt', 'Bitte wähle Versandland oder Abholung aus.');
      if (shippingZoneSelect) shippingZoneSelect.focus();
      return;
    }

    // During the Christmas break the customer first confirms in a popup that
    // the order only ships in January (scripts/versandinfo.js).
    if (window.AtelierXmas && window.AtelierXmas.confirmPreorder) {
      window.AtelierXmas.confirmPreorder(function () { startCheckout(items, zone); });
    } else {
      startCheckout(items, zone);
    }
  }

  function startCheckout(items, zone) {
    checkoutBtn.disabled = true;
    var originalText = checkoutBtn.textContent;
    checkoutBtn.textContent = t('cart.wirdGeladen', 'Einen Moment …');

    fetch(CHECKOUT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map(function (i) { return { id: i.id, size: i.size, qty: i.qty }; }),
        shippingZone: zone,
        lang: window.i18n ? window.i18n.getLang() : 'de'
      })
    })
      .then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok || !data.url) throw new Error((data && data.error) || 'checkout-failed');
          return data;
        });
      })
      .then(function (data) {
        window.location.href = data.url;
      })
      .catch(function (err) {
        errorEl.textContent = (err && err.message && err.message !== 'checkout-failed')
          ? err.message
          : t('cart.fehler', 'Der Checkout konnte nicht gestartet werden. Bitte versuche es erneut oder schreib mir eine E-Mail.');
        checkoutBtn.disabled = false;
        checkoutBtn.textContent = originalText;
      });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });

  document.addEventListener('langchange', function () {
    updateTexts();
    if (!window.SHOP_ENABLED) updateComingSoonLabels();
  });

  // While the shop is disabled, any grid that actually lists real products
  // (has links in it — the empty "Shop Originals" placeholder doesn't) gets
  // swapped for the same "coming soon" placeholder used elsewhere on the site.
  function updateComingSoonLabels() {
    var label = t('produkt.baldVerfuegbar', 'Bald verfügbar');
    document.querySelectorAll('[data-shop-placeholder]').forEach(function (el) {
      el.textContent = label;
    });
  }

  function hideProductGrids() {
    document.querySelectorAll('.shop-prints-grid').forEach(function (grid) {
      if (!grid.querySelector('a')) return;
      var placeholder = document.createElement('div');
      placeholder.className = 'coming-soon';
      placeholder.setAttribute('data-shop-placeholder', '');
      grid.replaceWith(placeholder);
    });
    // "Shop Now" / "Kunst kaufen" CTAs on the homepage banner — same idea,
    // shouldn't invite a purchase that isn't possible yet.
    document.querySelectorAll('[data-i18n="home.prints.banner.cta"], [data-i18n="home.prints.cta"]').forEach(function (el) {
      el.removeAttribute('data-i18n');
      el.setAttribute('data-shop-placeholder', '');
    });
    updateComingSoonLabels();
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!window.SHOP_ENABLED) {
      hideProductGrids();
      return;
    }
    buildToggle();
    buildDrawer();
    renderBadge();
    renderDrawer();
    fetchStock();
  });

  window.cart = {
    add: add,
    updateQty: updateQty,
    remove: removeItem,
    clear: clear,
    open: open,
    close: close,
    count: count,
    total: total
  };
})();
