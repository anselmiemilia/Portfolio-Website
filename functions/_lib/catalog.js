// Single source of truth for products sold via the cart/checkout. When a
// new product goes live on the site, add it here too (id must match the
// product page's filename without ".html").

export const CATALOG = {
  'abendrosa-in-marrakesch': {
    name: 'Abendrosa in Marrakesch',
    image: 'https://anselmi.at/assets/kunst/abendrosainmarrakesch/abendrosainmarrakesch.jpg',
    prices: { A4: 2000, A3: 2500 }, // cents
    // 1 A3 sold via a manually created Stripe invoice — that doesn't fire
    // checkout.session.completed with item metadata, so STOCK_KV never
    // counts it. reserved covers it to keep remaining stock accurate.
    // 1 A4 lost in the post (2026-09-26) — a free replacement is being sent,
    // which uses up another physical print without a second sale, so it's
    // reserved here too rather than counted as sold.
    reserved: { A4: 1, A3: 1 }
  },
  'doce-sao-miguel': {
    name: 'Doce São Miguel',
    image: 'https://anselmi.at/assets/kunst/docesaomiguel/docesaomiguel.jpg',
    prices: { A4: 2000, A3: 2500 }, // cents
    // 1 A3 sold manually outside the site (invoice/PayPal) — not counted by
    // STOCK_KV, so reserved covers it to keep remaining stock accurate.
    // Together with the 9 already sold via the site, this sells out the A3
    // edition of 10 (2026-09-27).
    reserved: { A3: 1 }
  },
  'sommer-sonne-baedala': {
    name: 'Sommer, Sonne, Bädala',
    image: 'https://anselmi.at/assets/kunst/sommersonnebaedala/sommersonnebaedala.jpg',
    prices: { A4: 2000 }, // cents — A4 only
    // 1 A4 sold outside the site via PayPal — not counted by STOCK_KV, so
    // reserved covers it to keep remaining stock accurate.
    reserved: { A4: 1 }
  },
  'the-city-of-buses': {
    name: 'The City of Buses',
    image: 'https://anselmi.at/assets/kunst/thecityofbuses/thecityofbuses.jpg',
    prices: { A4: 2000, A3: 2500 }, // cents
    // Edition of 10 (default EDITION_LIMITS.A3, no override needed). A
    // diagnostic on 2026-09-12 (editions.A3 temporarily set to 1000,
    // reserved.A3 to 0, to read STOCK_KV's raw count unclamped) confirmed
    // it was genuinely at 9 — not a runaway counter. The earlier "reserved
    // covers 7 uncounted orders" workaround was needed because the
    // stripe-webhook.js delivery gap meant KV only reflected 2 of the 9;
    // once the idempotency fix (keyed on event.id) was deployed, the
    // remaining redeliveries caught up one at a time and landed correctly
    // instead of being lost or double-counted, so KV now accurately
    // reflects all 9 on its own — no `reserved` offset needed here anymore.
    // A4: 2 sold outside the site entirely (1 Instagram DM, to elspeth,
    // plus 1 via Vinted) — not counted by STOCK_KV, so reserved covers
    // them too. The poppy.ben23 DM sale turned out not to have happened
    // after all, so it's been dropped from this count.
    reserved: { A4: 2 }
  },
  'pink-new-york-city-print': {
    name: 'Pink New York City',
    image: 'https://anselmi.at/assets/kunst/pinknewyorkcity/pinknewyorkcity.jpg',
    prices: { A4: 2000, A3: 2500 }, // cents — pre-order
    // Larger edition than the other prints (default 20/10 from
    // EDITION_LIMITS below) — overrides it per size here. A3 raised from
    // 20 to 30 on 2026-09-05, then to 40 on 2026-09-07.
    editions: { A4: 30, A3: 40 },
    // 4 A3s sold outside the site entirely (physical presales to Nele
    // Holstegge and Lottie Cook, 1 via a manually created Stripe invoice,
    // plus 1 given to a friend) — not counted by STOCK_KV, so `reserved`
    // covers them to keep remaining stock accurate.
    reserved: { A3: 4 }
  },
  'her-little-london': {
    name: 'Her Little London',
    image: 'https://anselmi.at/assets/kunst/herlittlelondon/herlittlelondon.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print — own edition per size instead of the sitewide
    // A4/A3 defaults (see EDITION_LIMITS below), plus a smaller A5 size.
    // A3 raised from 40 to 100 on 2026-09-25 after strong early sell-through.
    editions: { A5: 40, A4: 40, A3: 100 },
    // A5: 7 sold at markets (5 earlier, 2 on 2026-12-13) are not counted by
    // STOCK_KV, but 2 refunded shop orders (#371, #393) still are, so
    // reserved = 7 − 2 = 5 keeps remaining stock at the real 5 left.
    reserved: { A5: 5 }
  },
  'love-in-new-york-city-print': {
    name: 'Love in New York City',
    image: 'https://anselmi.at/assets/kunst/loveinnyc/loveinnyc.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Her Little London.
    editions: { A5: 40, A4: 40, A3: 40 }
  },
  'cafe-central-print': {
    name: 'Café Central',
    image: 'https://anselmi.at/assets/kunst/cafecentral/cafecentral.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print — larger edition of 100 per size.
    editions: { A5: 100, A4: 100, A3: 100 },
    // 1 A3 given to Nadia as a gift — not counted by STOCK_KV, so reserved
    // covers it to keep remaining stock accurate.
    reserved: { A3: 1 }
  },
  'kissing-in-florence': {
    name: 'Kissing in Florence',
    image: 'https://anselmi.at/assets/kunst/kissinginflorence/kissinginflorence.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100, A3: 100 },
    // 1 A4 sold outside the site to Johann Pichler — not counted by STOCK_KV,
    // so reserved covers it to keep remaining stock accurate.
    reserved: { A4: 1 }
  },
  'first-district-print': {
    name: 'First District',
    image: 'https://anselmi.at/assets/kunst/firstdistrict/firstdistrict.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100, A3: 100 }
  },
  'in-barcelona-print': {
    name: 'In Barcelona',
    image: 'https://anselmi.at/assets/kunst/inbarcelona/inbarcelona.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100, A3: 100 },
    // 1 A4 sold outside the site to Johann Pichler — not counted by STOCK_KV,
    // so reserved covers it to keep remaining stock accurate.
    reserved: { A4: 1 }
  },
  'am-dorabira-marktplatz': {
    name: 'Am Dorabira Marktplatz',
    image: 'https://anselmi.at/assets/kunst/amdorabiramarktplatz/amdorabiramarktplatz.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100, A3: 100 }
  },
  'bonjour-paris': {
    name: 'Bonjour Paris',
    image: 'https://anselmi.at/assets/kunst/bonjourparis/bonjourparis.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100, A3: 100 }
  },
  'nyhavn': {
    name: 'Nyhavn',
    image: 'https://anselmi.at/assets/kunst/nyhavn/nyhavn.jpg',
    prices: { A5: 2500 }, // cents — A5 only (for now)
    editions: { A5: 100 }
  },
  'portofino': {
    name: 'Portofino',
    image: 'https://anselmi.at/assets/kunst/portofino/portofino.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100, A3: 100 }
  },
  'feldkircher-aussichten-print': {
    name: 'Feldkircher Aussichten',
    image: 'https://anselmi.at/assets/kunst/feldkircheraussichten/feldkircheraussichten.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100, A3: 100 }
  },
  'on-venice-bridges': {
    name: 'On Venice Bridges',
    image: 'https://anselmi.at/assets/kunst/onvenicebridges/onvenicebridges.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100, A3: 100 }
  },
  'durch-rom-spazieren': {
    name: 'Durch Rom Spazieren',
    image: 'https://anselmi.at/assets/kunst/durchromspazieren/durchromspazieren.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100, A3: 100 }
  },
  'langs-de-amsterdamse-grachten': {
    name: 'Langs de Amsterdamse Grachten',
    image: 'https://anselmi.at/assets/kunst/langsdeamsterdamsegrachten/langsdeamsterdamsegrachten.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100, A3: 100 }
  },
  'laedala-in-genua': {
    name: 'Lädala in Genua',
    image: 'https://anselmi.at/assets/kunst/laedalaingenua/laedalaingenua.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100, A3: 100 }
  },
  // New Fine Art Print, teased on the homepage and released on a schedule.
  // `availableFrom` is enforced in create-checkout-session.js; the product
  // page + teasers count down to it via scripts/launch.js (keep the
  // data-launch-at dates in index.html / kunst.html / the product page in sync).
  'im-pinken-wien': {
    name: 'Im Pinken Wien',
    image: 'https://anselmi.at/assets/kunst/impinkenwien/impinkenwien.jpg',
    availableFrom: '2026-11-07T18:00:00+01:00',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    editions: { A5: 100, A4: 100, A3: 100 }
  },
  // A5-only Fine Art Prints: reuse the existing Basic Print artwork photos,
  // just a separate SKU/edition since these two already have a (sold-out)
  // Basic Print A4/A3 version under a different product id.
  'pink-new-york-city-fineart': {
    name: 'Pink New York City',
    image: 'https://anselmi.at/assets/kunst/pinknycfineart/pinknycfineart.jpg',
    prices: { A5: 2500, A4: 4500, A3: 7500 }, // cents
    editions: { A5: 100, A4: 100, A3: 100 }
  },
  'the-city-of-buses-fineart': {
    name: 'The City of Buses',
    image: 'https://anselmi.at/assets/kunst/thecityofbuses/thecityofbuses.jpg',
    prices: { A5: 2500 }, // cents — A5 only
    editions: { A5: 100 }
  },
  'abendrosa-in-marrakesch-fineart': {
    name: 'Abendrosa in Marrakesch',
    image: 'https://anselmi.at/assets/kunst/abendrosainmarrakesch/abendrosainmarrakesch.jpg',
    prices: { A5: 2500 }, // cents — A5 only
    editions: { A5: 100 }
  },
  'lissabon-fineart': {
    name: 'Lissabon',
    image: 'https://anselmi.at/assets/kunst/lissabon/lissabon.jpg',
    prices: { A5: 2500, A4: 4500 }, // cents — A5 and A4 only
    // Fine Art Giclée print, same edition structure as Café Central.
    editions: { A5: 100, A4: 100 }
  },
  'doce-sao-miguel-fineart': {
    name: 'Doce São Miguel',
    image: 'https://anselmi.at/assets/kunst/docesaomiguel/docesaomiguel.jpg',
    prices: { A5: 2500 }, // cents — A5 only
    editions: { A5: 100 }
  },
  // Three new originals, teased with a countdown until availableFrom.
  // 22.11.2026: Im Pinken Wien (3x verkauft, 2 muessen erstattet werden) and
  // Durch Rom Spazieren and Langs de Amsterdamse Grachten are sold -> removed
  // from the catalog.
  // One-of-a-kind canvases ("Originale" section). Each has a single price
  // under the "Original" pseudo-size instead of A4/A3 — there's only ever
  // one of these, not a print edition.
  //
  // A sold original is removed from CATALOG entirely rather than tracked
  // via `reserved` — there's only ever one unit, so once it's gone it's
  // gone for good (no future restock to reserve against, unlike a print
  // edition). Its product page hardcodes the disabled "Verkauft" button
  // and the overview badge is static, same pattern as Café Central.
  //
  // As of 2026-09-27 every original painted so far has sold — this section
  // is empty until a new one-of-a-kind piece goes up for sale.
};

// Default limited edition per size (not a shared pool across products) —
// matches the "Limitierte Auflage von X Stück" text shown on the product
// pages. A product can override this via its own `editions` field (see
// 'pink-new-york-city-print' above) when its edition size differs.
//
// Original is the pseudo-size for one-of-a-kind canvases (the "Originale"
// section): each is a single unique piece, so its edition is always 1.
export const EDITION_LIMITS = { A4: 20, A3: 10, Original: 1 };
