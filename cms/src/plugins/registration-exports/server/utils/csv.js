'use strict';

/** CSV z BOM UTF-8 — poprawne polskie znaki w Excelu. */

function escapeCsv(value) {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (/[",\n\r;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(headers, rows, separator = ';') {
  const lines = [
    headers.map(escapeCsv).join(separator),
    ...rows.map((row) => row.map(escapeCsv).join(separator)),
  ];
  return `﻿${lines.join('\r\n')}\r\n`;
}

function pln(gr) {
  if (gr === null || gr === undefined) return '';
  return (gr / 100).toFixed(2).replace('.', ',');
}

module.exports = { toCsv, pln };
