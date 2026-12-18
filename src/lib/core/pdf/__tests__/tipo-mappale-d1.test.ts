// Fa.Catasto.Doc – Copyright (C) 2026 Giacomo Lombardo Geometra
// SPDX-License-Identifier: GPL-3.0-only (termini aggiuntivi nel file NOTICE)
/**
 * Issue #7: in variazione il tipo mappale (facoltativo) inserito nel quadro B non compariva nel D1.
 */
import { describe, it, expect } from 'vitest';
import { compilaDocumento } from '../../compile';
import { pagineD1 } from '../pagine/d1';
import { nuovaPratica, nuovaUnita } from '$lib/stato/pratica-file';
import type { Pratica } from '../../model';

const TECNICO = { cognome: 'ROSSI', nome: 'MARIO', codiceFiscale: 'RSSMRA70A01D612X', albo: '03', numeroIscrizione: '1234', provinciaAlbo: 'FI' };
const CORNICE = { ufficio: 'FIRENZE', comune: 'FIRENZE', codiceFiscale: 'RSSMRA70A01D612X', identificativo: 'X', versione: 'prova' };

function variazione(tm?: Pratica['tipoMappale']): Pratica {
  const p = nuovaPratica(TECNICO, 'variazione', 7);
  p.comune = { codice: 'D612', codiceAmministrativo: 'I1AA', nome: 'FIRENZE', provincia: 'FI' };
  p.tipiVariazione = { VSI: true };
  p.dataVariazione = { gg: 16, mm: 12, aaaa: 2026 };
  const u = nuovaUnita('V');
  u.identificativo = { foglio: '12', numero: '345', subalterno: '1' };
  p.unita = [u];
  p.tipoMappale = tm;
  return p;
}

const testoD1 = (p: Pratica) => {
  const pagine = pagineD1(p, compilaDocumento(p), CORNICE as never);
  return new TextDecoder('latin1').decode(pagine[0].bytes());
};

describe('D1 di variazione: tipo mappale', () => {
  it('stampa numero e data del tipo mappale', () => {
    const t = testoD1(variazione({ numero: 340107, data: { gg: 16, mm: 12, aaaa: 2026 } }));
    expect(t).toContain('(340107) Tj');
    expect(t).toContain('(16/12/2026) Tj');
  });
  it('senza tipo mappale non stampa nulla al suo posto', () => {
    const t = testoD1(variazione({ numero: 0, data: { gg: 0, mm: 0, aaaa: 0 } }));
    expect(t).not.toMatch(/\(0\) Tj/);
  });
});
