// Small CSV reader for the seed files: quoted fields and doubled quotes, one record per line.
export function parseCsv(text) {
  const [header, ...rows] = text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .map((line) =>
      [...line.matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g)].map((m) =>
        m[1].startsWith('"') ? m[1].slice(1, -1).replaceAll('""', '"') : m[1]
      )
    );
  return rows.map((row) => Object.fromEntries(header.map((column, i) => [column, row[i] ?? ""])));
}
