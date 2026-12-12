// Creates an empty, migrated database for the test run and drops it afterwards.
// The server comes from TEST_DATABASE_URL, or else LOCAL_DATABASE_URL. DATABASE_URL is never used.
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import pg from "pg";
import { migrate } from "../../../db/scripts/lib/migrate.js";

export default async function setup(project) {
  dotenv.config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)), quiet: true });
  const server = process.env.TEST_DATABASE_URL || process.env.LOCAL_DATABASE_URL;
  if (!server) {
    project.provide("testDatabaseUrl", null);
    return;
  }

  const name = `nutriflow_test_${randomBytes(4).toString("hex")}`;
  const admin = async (sql) => {
    const client = new pg.Client({ connectionString: server });
    await client.connect();
    try {
      await client.query(sql);
    } finally {
      await client.end();
    }
  };

  await admin(`CREATE DATABASE ${name}`);
  const drop = () => admin(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  const url = new URL(server);
  url.pathname = `/${name}`;
  try {
    await migrate(url.href);
  } catch (error) {
    await drop();
    throw error;
  }
  project.provide("testDatabaseUrl", url.href);
  return drop;
}
