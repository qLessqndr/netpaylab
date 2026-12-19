import { describe, it, expect } from 'vitest';
import rules from '../data/it/2026.json';
import regioni from '../data/it/addizionali-regionali-2026.json';
import { irpefLorda, detrazioneLavoro, cuneo, nettoItalia, addizionaleRegionale } from '../src/lib/it/stipendio.js';
const R = (id) => regioni.regions.find((r) => r.id === id);

const B = rules.irpef.brackets;

describe('IRPEF 2026 brackets (Agenzia Entrate page)', () => {
  it('matches the official cumulative amounts', () => {
    expect(irpefLorda(28000, B)).toBeCloseTo(6440, 6);
    // AdE: above 50,000 EUR the tax is 13,700 EUR + 43% of the excess
    expect(irpefLorda(50000, B)).toBeCloseTo(13700, 6);
    expect(irpefLorda(60000, B)).toBeCloseTo(13700 + 0.43 * 10000, 6);
  });
});

describe('detrazione lavoro dipendente (circolare 4/E 2025 table)', () => {
  const d = rules.detrazione_lavoro;
  it('applies each band', () => {
    expect(detrazioneLavoro(10000, d)).toBe(1955);
    expect(detrazioneLavoro(15000, d)).toBe(1955);
    expect(detrazioneLavoro(28000, d)).toBeCloseTo(1910 + 65, 6);
    expect(detrazioneLavoro(21500, d)).toBeCloseTo(1910 + 1190 * 0.5, 6);
    expect(detrazioneLavoro(26000, d) - (1910 + 1190 * 2000 / 13000)).toBeCloseTo(65, 6);
    expect(detrazioneLavoro(35001, d)).toBeCloseTo(1910 * 14999 / 22000, 6);
    expect(detrazioneLavoro(39000, d)).toBeCloseTo(1910 * 0.5, 6);
    expect(detrazioneLavoro(50001, d)).toBe(0);
  });
});

describe('cuneo fiscale (legge 207/2024 c. 4-9)', () => {
  const c = rules.cuneo;
  it('gives the tax-free sum up to 20,000 EUR with the right percentage', () => {
    expect(cuneo(8000, 8000, c).somma).toBeCloseTo(8000 * 0.071, 6);
    expect(cuneo(12000, 12000, c).somma).toBeCloseTo(12000 * 0.053, 6);
    expect(cuneo(20000, 20000, c).somma).toBeCloseTo(20000 * 0.048, 6);
  });
  it('gives the extra deduction from 20,000 to 40,000 EUR', () => {
    expect(cuneo(20001, 20001, c)).toEqual({ somma: 0, detrazione: 1000 });
    expect(cuneo(32000, 32000, c).detrazione).toBe(1000);
    expect(cuneo(36000, 36000, c).detrazione).toBeCloseTo(500, 6);
    expect(cuneo(40000, 40000, c).detrazione).toBe(0);
  });
});

describe('net pay, hand-checked cases (no regional/municipal surcharges)', () => {
  it('RAL 30,000 EUR', () => {
    const r = nettoItalia({ ral: 30000, mensilita: 13 }, rules);
    expect(r.inps).toBe(2757);
    expect(r.imponibile).toBe(27243);
    expect(r.irpefLorda).toBeCloseTo(6265.89, 2);
    expect(r.detrazioneLavoro).toBeCloseTo(1979.29 + 65, 2); // +65 EUR between 25,000 and 35,000
    expect(r.detrazioneCuneo).toBe(1000);
    expect(r.nettoAnnuo).toBeCloseTo(24021.40, 1);
    expect(r.nettoMensile).toBeCloseTo(1847.80, 1);
  });
  it('RAL 15,000 EUR gets the tax-free sum and the trattamento integrativo', () => {
    const r = nettoItalia({ ral: 15000 }, rules);
    expect(r.sommaCuneo).toBeCloseTo(721.94, 2);
    expect(r.trattamentoIntegrativo).toBe(1200);
    expect(r.nettoAnnuo).toBeCloseTo(14365.49, 1);
  });
  it('RAL 60,000 EUR pays the extra 1% INPS above the first band', () => {
    const r = nettoItalia({ ral: 60000 }, rules);
    expect(r.inps).toBeCloseTo(5551.76, 2);
    expect(r.nettoAnnuo).toBeCloseTo(38835.50, 1);
  });
  it('applies surcharges on taxable income', () => {
    const a = nettoItalia({ ral: 30000 }, rules);
    const b = nettoItalia({ ral: 30000, regionalePct: 1.23, comunalePct: 0.8 }, rules);
    expect(a.nettoAnnuo - b.nettoAnnuo).toBeCloseTo(27243 * 0.0203, 1);
  });
  it('applies progressive regional brackets', () => {
    const r = nettoItalia({ ral: 30000, region: R('lombardia') }, rules);
    expect(r.regionale).toBeCloseTo(15000 * 0.0123 + 12243 * 0.0158, 2);
  });
  it('charges no surcharge when no IRPEF is due', () => {
    const r = nettoItalia({ ral: 9000, regionalePct: 1.23, comunalePct: 0.8 }, rules);
    expect(r.irpefNetta).toBe(0);
    expect(r.regionale + r.comunale).toBe(0);
  });
  it('rejects a non-positive RAL', () => {
    expect(() => nettoItalia({ ral: 0 }, rules)).toThrow();
  });
});

describe('regional surcharge special rules (MEF disposizioni particolari 2026)', () => {
  it('has all 21 regions and autonomous provinces', () => {
    expect(regioni.regions).toHaveLength(21);
  });
  it('Lazio: 1.73% on the whole income up to 28,000; brackets and 60 EUR deduction just above', () => {
    expect(addizionaleRegionale(20000, R('lazio'))).toBeCloseTo(346, 6);
    expect(addizionaleRegionale(29000, R('lazio'))).toBeCloseTo(15000 * 0.0173 + 14000 * 0.0333 - 60, 6);
    expect(addizionaleRegionale(31000, R('lazio'))).toBeCloseTo(15000 * 0.0173 + 16000 * 0.0333, 6);
  });
  it('Friuli Venezia Giulia: 0.70% up to 15,000, then 1.23% on the whole income', () => {
    expect(addizionaleRegionale(15000, R('friuli-venezia-giulia'))).toBeCloseTo(105, 6);
    expect(addizionaleRegionale(20000, R('friuli-venezia-giulia'))).toBeCloseTo(246, 6);
  });
  it('Trento and Valle d Aosta exemptions', () => {
    expect(addizionaleRegionale(30000, R('trento'))).toBe(0);
    expect(addizionaleRegionale(30001, R('trento'))).toBeCloseTo(30001 * 0.0123, 6);
    expect(addizionaleRegionale(15000, R('valle-d-aosta'))).toBe(0);
    expect(addizionaleRegionale(15001, R('valle-d-aosta'))).toBeCloseTo(15001 * 0.0123, 6);
  });
  it('Umbria: no surcharge increases up to 28,000, 150 EUR deduction from 28,001 to 50,000', () => {
    expect(addizionaleRegionale(25000, R('umbria'))).toBeCloseTo(25000 * 0.0123, 6);
    expect(addizionaleRegionale(40000, R('umbria'))).toBeCloseTo(15000 * 0.0173 + 13000 * 0.0302 + 12000 * 0.0312 - 150, 6);
  });
  it('Bolzano: 430.50 EUR deduction up to 90,000 (never below zero)', () => {
    expect(addizionaleRegionale(30000, R('bolzano'))).toBe(0);
    expect(addizionaleRegionale(60000, R('bolzano'))).toBeCloseTo(50000 * 0.0123 + 10000 * 0.0173 - 430.5 - 50, 6);
  });
});
