// Fa.Catasto.Doc – Copyright (C) 2026 Giacomo Lombardo Geometra
// SPDX-License-Identifier: GPL-3.0-only (termini aggiuntivi nel file NOTICE)
/**
 * Elenco subalterni da un testo: file .txt/.csv (separatori tabulazione, «;» o «,») o copia-incolla dell'«Elenco
 * Immobili» di Sister (ricerca di una particella senza subalterno), utile quando l'elenco subalterni non è in banca dati.
 * Ogni riga: [sezione] foglio, particella, subalterno, indirizzo («VIA … n. 11 Piano S1 - T - 1»), [zona], categoria, …
 * Le righe che non si riconoscono (intestazioni, righe vuote) si saltano.
 */
import type { ElencoSubalterno, Identificativo } from './model';
import { DESCRIZIONE_CATEGORIA } from './regole-docfa';

/** [sezione] foglio particella sub, poi l'indirizzo fino alla categoria (A02, C/6, F01…), se c'è */
const RIGA = /^(?:([A-Z]{1,3})\s+)?(\d{1,4})\s+(\d{1,5})\s+(\d{1,4})(?:\s+(.*))?$/i;
const CATEGORIA = /(?:^|\s)([A-F])\s?\/?\s?(\d{1,2})(?=\s|$)/i;

/** «VIA IV NOVEMBRE n. 11 Piano S1 - T - 1 interno 2 scala A» → toponimo, civico, piani, interno, scala */
export function leggiUbicazione(testo: string): Pick<ElencoSubalterno, 'indirizzo' | 'civico' | 'piani' | 'scala' | 'interno'> {
  let t = testo.replace(/\s+/g, ' ').trim();
  const prendi = (re: RegExp): string | undefined => {
    const m = re.exec(t);
    if (!m) return undefined;
    t = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();
    return m[1].toUpperCase();
  };
  const interno = prendi(/\bint(?:erno|\.)?\s+(\w{1,3})\b/i);
  const scala = prendi(/\bscala\s+(\w{1,2})\b/i);
  let piani: string[] = [];
  const p = /\bpiano\b\s*(.*)$/i.exec(t);
  if (p) {
    piani = p[1].split(/\s*-\s*|\s+/).map((x) => x.trim().toUpperCase()).filter((x) => /^(T|S\d?|\d{1,2})$/.test(x)).slice(0, 3);
    t = t.slice(0, p.index).trim();
  }
  let civico: string | undefined;
  const c = /\s+n\.?\s*(\S{1,6})$/i.exec(t);
  if (c) { civico = c[1].toUpperCase(); t = t.slice(0, c.index).trim(); }
  return { indirizzo: t ? t.toUpperCase().slice(0, 50) : undefined, civico, piani, scala, interno };
}

/** Righe dell'elenco subalterni riconosciute nel testo. `base` dà la sezione quando il testo non la riporta. */
export function leggiElencoDaTesto(testo: string, base?: Pick<Identificativo, 'sezione'>): ElencoSubalterno[] {
  const out: ElencoSubalterno[] = [];
  for (const grezza of testo.split(/\r?\n/)) {
    // separatori di colonna → spazio; la virgola dei decimali («4,5 vani») non serve: dopo la categoria non si legge
    const riga = grezza.replace(/["']/g, ' ').replace(/[\t;|,]/g, ' ').replace(/\s+/g, ' ').trim();
    const m = RIGA.exec(riga);
    if (!m) continue;
    const [, sezione, foglio, numero, subalterno, restoGrezzo = ''] = m;
    let resto = restoGrezzo;
    let categoria: string | undefined;
    const cat = CATEGORIA.exec(resto);
    if (cat) {
      categoria = cat[1].toUpperCase() + cat[2].padStart(2, '0');
      resto = resto.slice(0, cat.index).trim();
    }
    const ub = leggiUbicazione(resto);
    if (out.some((s) => s.identificativo.foglio === foglio && s.identificativo.numero === numero && s.identificativo.subalterno === subalterno)) continue;
    out.push({
      identificativo: { sezione: sezione?.toUpperCase() ?? base?.sezione, foglio, numero, subalterno },
      ...ub,
      descrizione: categoria ? (DESCRIZIONE_CATEGORIA[categoria] ?? '').toUpperCase() : '',
      flagInserimento: 2, tipo: 'U', categoria, entita: [],
    });
  }
  return out;
}
