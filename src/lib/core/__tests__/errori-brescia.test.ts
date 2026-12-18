// Fa.Catasto.Doc – Copyright (C) 2026 Giacomo Lombardo Geometra
// SPDX-License-Identifier: GPL-3.0-only (termini aggiuntivi nel file NOTICE)
/**
 * «Stampa degli errori formali» dell'Ufficio di Brescia del 17/12/2026 (NCV006 di un utente):
 * G0508/G0509 foglio e particella del 1N parte I non allineati, W1004 «altra pavimentazione» senza descrizione,
 * W0807 complesso immobiliare senza numero dei fabbricati.
 */
import { describe, it, expect } from 'vitest';
import { compilaDocumento } from '../compile';
import { decompilaDocumento } from '../decompile';
import { nuovaPratica, nuovaUnita, nuovoMod1NParteI, nuovoMod1NParteII } from '$lib/stato/pratica-file';
import { controllaPratica } from '$lib/stato/validazione';
import type { Pratica } from '../model';

const TECNICO = { cognome: 'ROSSI', nome: 'MARIO', codiceFiscale: 'RSSMRA70A01D612X', albo: '03', numeroIscrizione: '1234', provinciaAlbo: 'FI' };

function pratica(): Pratica {
  const p = nuovaPratica(TECNICO, 'variazione', 7);
  p.comune = { codice: 'D612', codiceAmministrativo: 'I1AA', nome: 'FIRENZE', provincia: 'FI' };
  p.tipiVariazione = { VSI: true };
  p.dataVariazione = { gg: 16, mm: 12, aaaa: 2026 };
  const u = nuovaUnita('V');
  u.identificativo = { foglio: '12', numero: '345', subalterno: '1' };
  u.classamento = { zonaCensuaria: '1', categoria: 'A03', classe: '2', consistenza: '5', superficieCatastale: 90, rendita: 500, classamentoAutomatico: false };
  u.mod1NParteII = nuovoMod1NParteII();
  p.unita = [u];
  p.mod1NParteI = nuovoMod1NParteI();
  p.mod1NParteI.recordB = { ct_foglio: '12', ct_numero: '345', ceu_foglio: '12', ceu_numero: '345', ceu_numero_2: 'A12' };
  return p;
}

const record = (p: Pratica, tipo: string) =>
  compilaDocumento(p).records.map((r) => new TextDecoder('latin1').decode(r.bytes())).find((s) => s[16] === tipo)!;

describe('errori formali di Brescia (17/12/2026)', () => {
  it('G0508/G0509: foglio e particella del 1N parte I con gli zeri', () => {
    const b = record(pratica(), 'B');
    expect(b.slice(20, 24)).toBe('0012'); // ct_foglio 21-24
    expect(b.slice(24, 29)).toBe('00345'); // ct_numero 25-29
    expect(b.slice(45, 49)).toBe('0012'); // ceu_foglio 46-49
    expect(b.slice(49, 54)).toBe('00345'); // ceu_numero 50-54
    expect(b.slice(58, 63)).toBe('A12  '); // alfanumerico: invariato
  });

  it('W1004: la descrizione dell’altra pavimentazione entra nel record H e si rilegge', () => {
    const p = pratica();
    const m = p.unita[0].mod1NParteII!;
    m.pavimenti = { camere_altro: true };
    m.pavAltroDescrizione = 'cotto';
    m.infissi = { interne_altro: true };
    m.infissiAltroDescrizione = 'pvc';
    expect(record(p, 'H').slice(316, 331).trim()).toBe('COTTO');
    expect(record(p, 'I').slice(52, 67).trim()).toBe('PVC');
    const letta = decompilaDocumento(compilaDocumento(p).ncv.dati).pratica;
    expect(letta.unita[0].mod1NParteII?.pavAltroDescrizione).toBe('COTTO');
    expect(letta.unita[0].mod1NParteII?.infissiAltroDescrizione).toBe('PVC');
  });

  it('W1004 e W0807 segnalati dal controllo formale', () => {
    const p = pratica();
    p.unita[0].mod1NParteII!.pavimenti = { cucina_altro: true };
    p.mod1NParteI!.recordB.complesso_immobiliare = 1;
    const tutti = (() => { const r = controllaPratica(p); return [...r.errori, ...r.avvisi]; })();
    expect(tutti.some((e) => e.codice === 'W1004')).toBe(true);
    expect(tutti.some((e) => e.codice === 'W0807')).toBe(true);
  });

  it('W0046: caratteri strani nelle note segnalati', () => {
    const p = pratica();
    p.annotazioni = 'SUB 3 & 4 - 50%';
    expect(controllaPratica(p).avvisi.some((e) => e.codice === 'W0046' && /«&»/.test(e.testo) && /«%»/.test(e.testo))).toBe(true);
  });

  it('ascensori proposti a 0 nei nuovi modelli 1N', () => {
    expect(nuovoMod1NParteI().recordC.n_ascensori).toBe(0);
    expect(nuovoMod1NParteII().nAscensori).toBe(0);
  });
});
