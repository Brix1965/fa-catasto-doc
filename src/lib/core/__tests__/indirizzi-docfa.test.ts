// Fa.Catasto.Doc – Copyright (C) 2026 Giacomo Lombardo Geometra
// SPDX-License-Identifier: GPL-3.0-only (termini aggiuntivi nel file NOTICE)
import { describe, it, expect } from 'vitest';
import { normalizzaIndirizzo, CARATTERI_INDIRIZZO, allineaZona, allineaClasse, zonaTariffe, zonaDelComune } from '../regole-docfa';

describe('regole Docfa verificate sul controllo formale', () => {
  it('indirizzo del dichiarante (W0708)', () => {
    expect(normalizzaIndirizzo('Via dell’Agnolo')).toBe("VIA DELL'AGNOLO");
    expect(normalizzaIndirizzo('Via dell’Àrco n° 2/B-C')).toBe("VIA DELL'A'RCO N. 2/B-C");
    expect(normalizzaIndirizzo('Via Roma, 12 (int 3)')).toBe('VIA ROMA, 12 (INT 3)');
    expect(CARATTERI_INDIRIZZO.test("VIA DELL'ARCO N.2/B-C")).toBe(true);
    expect(CARATTERI_INDIRIZZO.test('VIA DELL’AGNOLO')).toBe(false);
  });
  it('zona e classe allineate (W0534, W0535)', () => {
    expect(allineaZona('2')).toBe('002');
    expect(allineaZona('U')).toBe('U');
    expect(allineaClasse('3')).toBe('03');
    expect(allineaClasse('U')).toBe('U');
  });
  it('zona unica: «U» nel documento, zona vuota nelle tariffe (come NZCT02 di Docfa)', () => {
    expect(zonaTariffe('U')).toBe('   ');
    expect(zonaTariffe('u ')).toBe('   ');
    expect(zonaTariffe('')).toBe('   ');
    expect(zonaTariffe('2')).toBe('002');
    // comune con una sola zona in tariffa: «U» o vuoto trovano quella
    expect(zonaDelComune('U', ['   '])).toBe('   ');
    expect(zonaDelComune('U', ['001'])).toBe('001');
    expect(zonaDelComune('', ['001', '002'])).toBe('   ');
    expect(zonaDelComune('2', ['001', '002'])).toBe('002');
  });
});
