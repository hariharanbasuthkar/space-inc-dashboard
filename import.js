// Reads .xlsx and .csv files in the browser and turns rows into account entries. Nothing is uploaded.
const Importer = (() => {
  const FIELDS = { date: /^(vch\.? |voucher |bill |txn |tran |transaction |value |posting )?(date|dt\.?)$/i, party: /^(particulars|party|vendor|supplier|paid to|name|ledger|from|received from|party name)$/i, kind: /^(vch\.? type|voucher type|type)$/i, cat: /^(category|head|expense head|group)$/i, debit: /^(debit|debit amount|dr|withdrawals?|withdrawal am(oun)?t\.?|inwards amount)$/i, credit: /^(credit|credit amount|cr|deposits?|deposit am(oun)?t\.?|outwards amount)$/i, amount: /^(amount|value|total|bill amount|gross total)$/i, item: /^(item|material|stock item|item name|name of item|description of goods)$/i, qty: /^(qty|quantity|billed qty|actual qty)$/i, unit: /^(unit|uom|per)$/i, rate: /^(rate|price|unit price)$/i, note: /^(narration|note|notes|remarks|description|details)$/i };
  const tidy = h => String(h ?? '').replace(/\(.*?\)|₹|\b(rs|inr)\b\.?/gi, '').replace(/[\s:]+/g, ' ').trim();

  async function unzip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf); let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw Error('not a zip');
    const files = {}; let p = v.getUint32(e + 16, true);
    for (let i = v.getUint16(e + 10, true); i--;) {
      const n = v.getUint16(p + 28, true); files[new TextDecoder().decode(u.subarray(p + 46, p + 46 + n))] = { how: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) };
      p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return Object.assign(async name => {
      const f = files[name]; if (!f) return null; const s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), d = u.subarray(s, s + f.size);
      return f.how ? new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(d);
    }, { names: Object.keys(files) });
  }
  async function xlsx(buf) {
    const get = await unzip(buf), xml = t => new DOMParser().parseFromString(t, 'application/xml'), all = (n, t) => [...n.getElementsByTagNameNS('*', t)];
    const strings = await get('xl/sharedStrings.xml'), S = strings ? all(xml(strings), 'si').map(s => all(s, 't').map(t => t.textContent).join('')) : [];
    const book = xml(await get('xl/workbook.xml')), id = all(book, 'sheet')[0].getAttribute('r:id'), rel = all(xml(await get('xl/_rels/workbook.xml.rels')), 'Relationship').find(r => r.getAttribute('Id') === id).getAttribute('Target');
    const sheet = xml(await get(rel.startsWith('/') ? rel.slice(1) : 'xl/' + rel));
    return all(sheet, 'row').map(r => { const out = []; all(r, 'c').forEach((c, i) => {
      const ref = /^[A-Z]+/.exec(c.getAttribute('r') || ''), at = ref ? [...ref[0]].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1 : i, k = c.getAttribute('t'), v = all(c, 'v')[0]?.textContent;
      out[at] = k === 's' ? S[+v] : k === 'inlineStr' ? all(c, 't').map(t => t.textContent).join('') : v === undefined ? '' : k === 'str' || k === 'e' ? v : +v; }); return Array.from(out, x => x ?? ''); });
  }
  function csv(t) {
    t = t.replace(/^\ufeff/, ''); const sep = ['\t', ';', ','].map(s => [t.split('\n').slice(0, 12).join('').split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1], rows = [[]]; let c = '', q = false;
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === sep) { rows.at(-1).push(c); c = ''; } else if (x === '\n') { rows.at(-1).push(c.replace(/\r$/, '')); c = ''; rows.push([]); } else c += x; }
    rows.at(-1).push(c); return rows;
  }
  const iso = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null; };
  function date(v) { // Excel day numbers, 24-12-2026, 24/12/26, 24-Dec-26 and 2026-12-24
    if (typeof v === 'number') return v > 20000 && v < 80000 ? new Date(Math.round((Math.floor(v) - 25569) * 864e5)).toISOString().slice(0, 10) : null;
    const s = String(v ?? '').trim(); let m; if ((m = /^(\d{4})-(\d\d?)-(\d\d?)/.exec(s))) return iso(+m[1], +m[2], +m[3]);
    const yr = y => +y < 100 ? 2000 + +y : +y; if ((m = /^(\d\d?)[-/. ](\d\d?)[-/. ](\d{4}|\d\d)\b/.exec(s))) return iso(yr(m[3]), +m[2], +m[1]);
    if ((m = /^(\d\d?)[-/. ]([a-z]{3})[a-z]*[-/. ,]+(\d{4}|\d\d)\b/i.exec(s))) { const k = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].toLowerCase()); return k % 3 ? null : iso(yr(m[3]), k / 3 + 1, +m[1]); }
    return null;
  }
  const paise = v => { if (typeof v === 'number') return Math.round(v * 100); const s = String(v ?? '').replace(/[₹,\s]|rs\.?|inr|\b(dr|cr)\b\.?/gi, ''); return /^\(?-?\d*\.?\d+\)?$/.test(s) ? Math.round(parseFloat(s.replace(/[()]/g, '')) * 100) * (/^\(/.test(s) ? -1 : 1) : 0; };

  function table(rows) { // find the line of column names, wherever it sits under the company heading
    let best = { n: 0 }; rows.slice(0, 40).forEach((r, i) => { const map = {}; r.forEach((h, c) => { for (const f in FIELDS) if (!(f in map) && FIELDS[f].test(tidy(h))) { map[f] = c; break; } }); const n = Object.keys(map).length; if (n > best.n) best = { n, i, map }; });
    if (!('date' in (best.map || {})) || !['amount', 'debit', 'credit', 'rate'].some(k => k in best.map)) return null;
    return { map: best.map, heads: rows[best.i].map(String), rows: rows.slice(best.i + 1) };
  }
  function entries(t, plain) { // plain: what a row is when the file has no voucher type, 'out' or 'in'
    const out = [], skipped = [], get = (r, f) => f in t.map ? r[t.map[f]] ?? '' : ''; let bills = 0;
    t.rows.forEach((r, i) => {
      if (r.every(c => String(c).trim() === '')) return;
      const d = date(get(r, 'date')), dr = Math.abs(paise(get(r, 'debit'))), cr = Math.abs(paise(get(r, 'credit'))), qty = parseFloat(String(get(r, 'qty')).replace(/,/g, '')) || 0, rate = Math.abs(paise(get(r, 'rate')));
      const amount = Math.abs(paise(get(r, 'amount'))) || dr || cr || Math.round(qty * rate), kind = String(get(r, 'kind')).trim(), party = String(get(r, 'party')).trim(), item = String(get(r, 'item')).trim();
      if (/^(grand )?total|(opening|closing) balance/i.test(party || String(r.find(c => c !== '')))) return;
      if (!d || !amount) return skipped.push({ line: i + 1, why: !d ? 'no date' : 'no amount', text: r.filter(c => c !== '').slice(0, 4).join(', ') });
      if (/contra|journal|sales|credit note|debit note|order|stock|memo/i.test(kind)) return skipped.push({ line: i + 1, why: `${kind} voucher`, text: party });
      const e = { date: d, party: party || item || 'Not named', note: String(get(r, 'note')).trim(), amount };
      if (kind ? /receipt|money in|received/i.test(kind) : plain === 'in') return out.push({ ...e, type: 'in' });
      const cat = String(get(r, 'cat')).trim(), bill = /purchase/i.test(kind), o = { ...e, type: 'out', cat: item || bill ? 'Materials' : CATS.find(c => c.toLowerCase() === cat.toLowerCase()) || 'Other', paidOn: bill ? null : d };
      if (item && qty) Object.assign(o, { item, qty, unit: String(get(r, 'unit')).trim() || (String(get(r, 'qty')).match(/[a-z.]+$/i) || [''])[0] || 'nos', rate: rate || Math.round(amount / qty) });
      if (!cat || o.cat !== 'Other' || /^other$/i.test(cat)) {} else o.note = [cat, o.note].filter(Boolean).join('. ');
      if (kind && !bill) { const b = out.find(x => x.bill && !x.paidOn && x.party.toLowerCase() === o.party.toLowerCase() && x.amount === amount && x.date <= d); if (b) { b.paidOn = d; bills++; return; } } // a payment that settles a bill is not a second cost
      out.push(bill ? { ...o, bill: true } : o);
    });
    out.forEach(e => delete e.bill); return { out, skipped, bills };
  }
  return { read: async f => { const b = await f.arrayBuffer(), z = new Uint8Array(b, 0, Math.min(2, b.byteLength)); return z[0] === 80 && z[1] === 75 ? xlsx(b) : csv(new TextDecoder(z[0] === 255 ? 'utf-16le' : 'utf-8').decode(b)); }, table, entries, date, paise, unzip };
})();
