// Italy: annual and monthly net pay of a private-sector employee (lavoratore dipendente), full year, only employment income.
// All numbers come from data/it/<year>.json (each with its official source). Pure functions, no DOM.

const r2 = (x) => Math.round(x * 100) / 100;

/** Employee INPS contributions: base rate on the whole RAL + extra 1% above the "prima fascia" (when the base rate is below 10%). */
export function contributiInps(ral, rules, ratePct = rules.inps.rate_pct) {
  const base = ral * ratePct / 100;
  const extra = ratePct < 10 ? Math.max(0, ral - rules.inps.prima_fascia) * rules.inps.extra_rate_pct / 100 : 0;
  return base + extra;
}

/** Gross IRPEF on taxable income using the progressive brackets. */
export function irpefLorda(imponibile, brackets) {
  let tax = 0, prev = 0;
  for (const b of brackets) {
    const top = b.up_to ?? Infinity;
    if (imponibile > prev) tax += (Math.min(imponibile, top) - prev) * b.rate_pct / 100;
    prev = top;
  }
  return tax;
}

/** Detrazione per lavoro dipendente (art. 13 TUIR), full year. */
export function detrazioneLavoro(R, d, tempoDeterminato = false) {
  let x;
  if (R <= d.t1) x = Math.max(d.base1, tempoDeterminato ? d.min_td : d.min);
  else if (R <= d.t2) x = d.base2 + d.extra2 * (d.t2 - R) / (d.t2 - d.t1);
  else if (R <= d.t3) x = d.base2 * (d.t3 - R) / (d.t3 - d.t2);
  else x = 0;
  if (R > d.bonus65_from && R <= d.bonus65_to) x += d.bonus65;
  return x;
}

/** Cuneo fiscale: tax-free sum for low incomes, or extra deduction for middle incomes (from 2025). */
export function cuneo(R, redditoLavoro, c) {
  if (R <= c.somma_up_to) {
    const band = c.somma_bands.find((b) => redditoLavoro <= b.up_to) ?? c.somma_bands.at(-1);
    return { somma: redditoLavoro * band.rate_pct / 100, detrazione: 0 };
  }
  if (R <= c.det_full_to) return { somma: 0, detrazione: c.det_amount };
  if (R <= c.det_zero_at) return { somma: 0, detrazione: c.det_amount * (c.det_zero_at - R) / (c.det_zero_at - c.det_full_to) };
  return { somma: 0, detrazione: 0 };
}

/** Trattamento integrativo (ex bonus 100 €): only the case of income up to the first threshold, full year. */
export function trattamentoIntegrativo(R, lorda, detLavoro, t) {
  if (R > t.up_to) return 0;
  return lorda > detLavoro - t.capienza_reduction ? t.amount : 0;
}

/**
 * Regional surcharge for one region (MEF table + the "disposizioni particolari" that do not depend on family).
 * region: { brackets, low_income?: [{up_to, rate_pct}], detrazioni?: [{above, up_to, amount}], detrazione_lineare?: {from, per, amount} }
 * low_income: if taxable income is at most up_to, the rate applies to the whole income instead of the brackets.
 */
export function addizionaleRegionale(R, region) {
  const low = (region.low_income || []).find((l) => R <= l.up_to);
  let tax = low ? R * low.rate_pct / 100 : irpefLorda(R, region.brackets);
  for (const d of region.detrazioni || []) if (R > (d.above ?? 0) && R <= d.up_to) tax -= d.amount;
  const dl = region.detrazione_lineare;
  if (dl && R > dl.from) tax -= Math.min(dl.amount, dl.amount * (R - dl.from) / dl.per);
  return Math.max(0, tax);
}

/**
 * Full calculation.
 * @param {object} input { ral, mensilita (12|13|14), inpsRatePct?, region: {brackets,...} | regionalePct, comunalePct, tempoDeterminato? }
 * Surcharges apply to taxable income and only when net IRPEF is due (MEF, disciplina del tributo).
 * @param {object} rules data/it/<year>.json
 */
export function nettoItalia(input, rules) {
  const { ral, mensilita = 13, regionalePct = 0, comunalePct = 0, tempoDeterminato = false } = input;
  if (!(ral > 0)) throw new Error('RAL must be positive');
  const inps = contributiInps(ral, rules, input.inpsRatePct ?? rules.inps.rate_pct);
  const imponibile = Math.max(0, ral - inps);
  const R = imponibile; // reddito complessivo: only this job's income
  const lorda = irpefLorda(imponibile, rules.irpef.brackets);
  const detLavoro = detrazioneLavoro(R, rules.detrazione_lavoro, tempoDeterminato);
  const cu = cuneo(R, imponibile, rules.cuneo);
  const detrazioni = detLavoro + cu.detrazione;
  const irpefNetta = Math.max(0, lorda - detrazioni);
  const ti = trattamentoIntegrativo(R, lorda, detLavoro, rules.trattamento_integrativo);
  const dovuta = irpefNetta > 0;
  const region = input.region ?? { brackets: [{ up_to: null, rate_pct: regionalePct }] };
  const regionale = dovuta ? addizionaleRegionale(imponibile, region) : 0;
  const comunale = dovuta ? imponibile * comunalePct / 100 : 0;
  const netto = imponibile - irpefNetta - regionale - comunale + cu.somma + ti;
  return {
    ral, inps: r2(inps), imponibile: r2(imponibile), irpefLorda: r2(lorda),
    detrazioneLavoro: r2(detLavoro), detrazioneCuneo: r2(cu.detrazione), sommaCuneo: r2(cu.somma),
    trattamentoIntegrativo: r2(ti), irpefNetta: r2(irpefNetta), regionale: r2(regionale), comunale: r2(comunale),
    nettoAnnuo: r2(netto), nettoMensile: r2(netto / mensilita), mensilita,
    aliquotaMedia: r2((ral - netto) / ral * 100),
  };
}
