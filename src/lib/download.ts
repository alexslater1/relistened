/** A row as the database has it, so the download never misses a column. */
export type Row = Record<string, unknown>;

/**
 * Every row of a table, given its key and a way to read the rows that follow
 * one, in order. The database limits how many it returns at once, so only an
 * empty page counts as the end.
 */
export async function readEvery(
  key: string,
  readAfter: (last: number) => Promise<Row[]>,
): Promise<Row[]> {
  const rows: Row[] = [];
  let page = await readAfter(0);
  while (page.length > 0) {
    rows.push(...page);
    page = await readAfter(Number(page[page.length - 1][key]));
  }
  return rows;
}
