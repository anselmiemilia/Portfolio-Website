// Weihnachtspause: Bestellungen ab `from` sind Vorbestellungen und werden erst
// ab `until` verschickt. Dieselben Daten stehen in scripts/versandinfo.js
// (Banner, Knopf, Warenkorb) – beide zusammen ändern.
export const SHIPPING_PAUSE = {
  from: '2026-12-19T00:00:00+01:00', // letzte normale Bestellung: 18.12., 23:59
  until: '2027-01-08T00:00:00+01:00',
  label: 'VORBESTELLUNG (Versand ab 8.1.)',
  text: {
    de: 'Weihnachtspause: Das ist eine Vorbestellung – deine Bestellung wird ab 8. Jänner verschickt.',
    en: 'Christmas break: this is a pre-order – your order will ship from 8 January.'
  }
};

export function isShippingPaused(now = Date.now()) {
  return now >= Date.parse(SHIPPING_PAUSE.from) && now < Date.parse(SHIPPING_PAUSE.until);
}
