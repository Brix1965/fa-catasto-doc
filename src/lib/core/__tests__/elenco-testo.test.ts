// Fa.Catasto.Doc – Copyright (C) 2026 Giacomo Lombardo Geometra
// SPDX-License-Identifier: GPL-3.0-only (termini aggiuntivi nel file NOTICE)
import { describe, it, expect } from 'vitest';
import { leggiElencoDaTesto, leggiUbicazione } from '../elenco-testo';

describe('elenco subalterni da testo (copia-incolla di Sister, txt, csv)', () => {
  it('copia-incolla dell’Elenco Immobili di Sister (tabulazioni)', () => {
    const t = [
      '\tFoglio\tParticella\tSub\tIndirizzo\tZona cens\tCategoria\tClasse\tConsistenza\tRendita\tPartita\tAltri Dati',
      '\t6\t1160\t1\tVIA IV NOVEMBRE n. 11 Piano S1 - T\t\tA02\t03\t4,5 vani\tR.Euro:476,43\t\t',
      '\t6\t1160\t8\tVIA IV NOVEMBRE n. 11 Piano S1\t\tC06\t04\t15 m2\tR.Euro:34,09\t\t',
      '\t6\t1160\t21\tVIA PEZZE n. 15 Piano S1-T - 1\t\tA02\t03\t3 vani\tR.Euro:317,62\t\t',
    ].join('\n');
    const r = leggiElencoDaTesto(t, { sezione: 'NCT' });
    expect(r).toHaveLength(3);
    expect(r[0]).toMatchObject({ identificativo: { sezione: 'NCT', foglio: '6', numero: '1160', subalterno: '1' }, indirizzo: 'VIA IV NOVEMBRE', civico: '11', piani: ['S1', 'T'], categoria: 'A02', descrizione: 'ABITAZIONE DI TIPO CIVILE', tipo: 'U', flagInserimento: 2 });
    expect(r[1]).toMatchObject({ piani: ['S1'], categoria: 'C06' });
    expect(r[2]).toMatchObject({ indirizzo: 'VIA PEZZE', civico: '15', piani: ['S1', 'T', '1'] });
  });

  it('csv con «;» e con «,», categoria scritta C/6', () => {
    expect(leggiElencoDaTesto('6;1160;9;VIA IV NOVEMBRE n. 11 Piano S1;;C/6;04;18 m2;R.Euro:40,90')[0]).toMatchObject({ identificativo: { foglio: '6', numero: '1160', subalterno: '9' }, categoria: 'C06', civico: '11' });
    expect(leggiElencoDaTesto('6,1160,3,VIA IV NOVEMBRE n. 11 Piano S1 - T - 1,,A02,03,"8,5 vani","R.Euro:899,93"')[0]).toMatchObject({ identificativo: { subalterno: '3' }, piani: ['S1', 'T', '1'], categoria: 'A02' });
  });

  it('solo i numeri, righe ripetute e righe non riconosciute', () => {
    const r = leggiElencoDaTesto('Elenco\n6 1160 30\n6 1160 30\n\ntesto qualsiasi');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ identificativo: { subalterno: '30' }, descrizione: '', piani: [] });
  });

  it('ubicazione con interno e scala', () => {
    expect(leggiUbicazione('VIA ROMA n. 3/A Piano 2 interno 5 scala B')).toEqual({ indirizzo: 'VIA ROMA', civico: '3/A', piani: ['2'], scala: 'B', interno: '5' });
  });
});
