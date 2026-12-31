import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const MIGRATIONS = new URL("./migrations/", import.meta.url);

// The parts of Supabase the migrations and access rules rely on
const SUPABASE = `
  create role anon;
  create role authenticated;
  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create function auth.jwt() returns jsonb language sql stable as
    $$ select current_setting('request.jwt.claims', true)::jsonb $$;
`;

const visitor = { role: "anon", claims: {} };
const owner = {
  role: "authenticated",
  claims: { app_metadata: { owner: true } },
};
const otherAccount = {
  role: "authenticated",
  claims: { app_metadata: {}, user_metadata: { owner: true } },
};

const db = new PGlite();

beforeAll(async () => {
  await db.exec(SUPABASE);
  // dbmate makes the schema and this table before it runs the first migration
  await db.exec(`
    create schema relistened;
    create table relistened.schema_migrations (version varchar primary key);
  `);
  for (const file of readdirSync(MIGRATIONS).sort()) {
    await db.exec(readFileSync(new URL(file, MIGRATIONS), "utf8"));
  }
  await db.exec(`
    insert into relistened.albums (title, artist, release_group_id) values
      ('Paper Lanterns', 'The Example Band', '00000000-0000-0000-0000-000000000001'),
      ('Never Played', 'The Example Band', null);
    insert into relistened.listens (album_id, listened_on, score)
      select id, '2026-03-01', 8.3 from relistened.albums
      where title = 'Paper Lanterns';
    create schema other_app;
    create table other_app.diary (entry text);
  `);
});

/** Runs a query as the API would for this person, then undoes it. */
function runAs(person: typeof visitor | typeof owner, query: string) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify(person.claims),
    ]);
    await tx.exec(`set local role ${person.role}`);
    const result = await tx.query(query);
    await tx.rollback();
    return result;
  });
}

const ADD = [
  "insert into relistened.albums (title, artist) values ('Tides', 'Ann')",
  "insert into relistened.listens (album_id, listened_on, score) values (1, '2026-04-01', 7)",
];
const CHANGE = [
  "update relistened.albums set title = 'Tides' where title = 'Never Played'",
  "update relistened.listens set score = 7",
  "delete from relistened.albums where title = 'Never Played'",
  "delete from relistened.listens",
];

describe("a visitor", () => {
  it("can read albums and listens", async () => {
    const albums = await runAs(visitor, "select title from relistened.albums");
    expect(albums.rows).toHaveLength(2);
    const listens = await runAs(
      visitor,
      "select score from relistened.listens",
    );
    expect(listens.rows).toEqual([{ score: "8.3" }]);
  });

  it.each([...ADD, ...CHANGE])("can't run: %s", async (query) => {
    await expect(runAs(visitor, query)).rejects.toThrow("permission denied");
  });

  it.each(["relistened.schema_migrations", "other_app.diary"])(
    "can't read %s",
    async (table) => {
      await expect(runAs(visitor, `select * from ${table}`)).rejects.toThrow(
        "permission denied",
      );
    },
  );
});

describe("an account without the owner mark", () => {
  it.each(ADD)("can't run: %s", async (query) => {
    await expect(runAs(otherAccount, query)).rejects.toThrow(
      "row-level security",
    );
  });

  // Postgres hides the rows instead of refusing the query
  it.each(CHANGE)("changes nothing with: %s", async (query) => {
    expect((await runAs(otherAccount, query)).affectedRows).toBe(0);
  });
});

describe("the owner", () => {
  it.each([...ADD, ...CHANGE])("can run: %s", async (query) => {
    expect((await runAs(owner, query)).affectedRows).toBe(1);
  });

  it("can't delete an album that has listens", async () => {
    await expect(
      runAs(
        owner,
        "delete from relistened.albums where title = 'Paper Lanterns'",
      ),
    ).rejects.toThrow("foreign key");
  });

  it("can't add the same MusicBrainz album twice", async () => {
    await expect(
      runAs(
        owner,
        `insert into relistened.albums (title, artist, release_group_id) values
          ('Paper Lanterns (Deluxe)', 'The Example Band', '00000000-0000-0000-0000-000000000001')`,
      ),
    ).rejects.toThrow("albums_release_group_id_key");
  });

  it.each(["0", "10"])("can give a score of %s", async (score) => {
    const query = `update relistened.listens set score = ${score}`;
    expect((await runAs(owner, query)).affectedRows).toBe(1);
  });

  it.each([
    ["albums", "title", "' '"],
    ["albums", "artist", "''"],
    ["listens", "score", "-0.1"],
    ["listens", "score", "10.1"],
  ])("can't set %s.%s to %s", async (table, column, value) => {
    await expect(
      runAs(owner, `update relistened.${table} set ${column} = ${value}`),
    ).rejects.toThrow(`${table}_${column}_check`);
  });
});
