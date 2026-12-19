export const SITE_NAME = 'netpaylab';

// Interface strings per language. Page content is written per page.
export const T = {
  en: {
    locale: 'en_US', home: 'Home', how: 'How the calculation works', example: 'Worked example', faq: 'FAQ', sources: 'Official sources',
    updated: 'Page updated', rulesVerified: 'Rules verified on', note: 'Note', embed: 'Embed this calculator',
    embedNote: 'Free to use on your site. Copy this code:', copy: 'Copy code', copied: 'Copied ✓', related: 'Related calculators',
    footer: 'Free calculators. Calculations run in your browser. No cookies.', about: 'About', privacy: 'Privacy', terms: 'Terms',
    affiliate: 'Affiliate link: if you sign up, we may earn a commission at no extra cost to you.',
  },
  it: {
    locale: 'it_IT', home: 'Home', how: 'Come funziona il calcolo', example: 'Esempio svolto', faq: 'Domande frequenti', sources: 'Fonti ufficiali',
    updated: 'Pagina aggiornata il', rulesVerified: 'Regole verificate il', note: 'Nota', embed: 'Incorpora questo calcolatore',
    embedNote: 'Gratis sul tuo sito. Copia questo codice:', copy: 'Copia codice', copied: 'Copiato ✓', related: 'Altri calcolatori',
    footer: 'Calcolatori gratuiti. I calcoli avvengono nel tuo browser. Nessun cookie.', about: 'Chi siamo', privacy: 'Privacy', terms: 'Termini',
    affiliate: 'Link di affiliazione: se ti iscrivi potremmo ricevere una commissione, senza costi in più per te.',
  },
};

export const COUNTRIES = [
  { code: 'it', name: 'Italia', lang: 'it', tools: [
    { href: '/it/stipendio-netto/', label: 'Calcolo stipendio netto 2026 (da RAL a netto mensile)' },
  ] },
];
export const COMING = ['Italia: tasse regime forfettario 2027', 'España: sueldo neto 2027', 'Nederland: 30% → 27% ruling 2027'];
