// npm run db:check-backup [-- --keep]
// Dumps the database, restores the dump into a throwaway Postgres and compares row counts.
// Needs Docker. The source is only read. --keep also saves the dump in data/backups/.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { rootCertificates } from "node:tls";
import { fileURLToPath } from "node:url";
import { env } from "../../backend/src/config/env.js";

const IMAGE = "postgres:18";
const container = `nutriflow-backup-check-${process.pid}`;
// Errors from the tools go straight to the terminal.
const docker = (args, options) =>
  execFileSync("docker", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], ...options });
// The connection string goes in through the environment, so it never shows in a process list.
const inside = (script) =>
  docker(["exec", "-e", "SOURCE", container, "bash", "-euo", "pipefail", "-c", script], {
    env: { ...process.env, SOURCE: env.directDatabaseUrl },
  });

// The image has no trusted roots of its own, so Node's are copied in to check Neon's certificate.
const VERIFIED = "PGSSLROOTCERT=/tmp/roots.pem";
const COUNTS = `SELECT table_name || ' ' || (xpath('/row/n/text()',
    query_to_xml(format('SELECT count(*) AS n FROM public.%I', table_name), false, true, '')))[1]::text
  FROM information_schema.tables
  WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`;

docker(["run", "-d", "--rm", "--name", container, "-e", "POSTGRES_HOST_AUTH_METHOD=trust", IMAGE]);
try {
  // -h makes it wait for the real server, not the temporary one used during set-up.
  inside("for i in $(seq 60); do pg_isready -h 127.0.0.1 -q && exit 0; sleep 1; done; exit 1");
  docker(["exec", "-i", container, "bash", "-c", "cat > /tmp/roots.pem"], {
    input: rootCertificates.join("\n"),
    stdio: ["pipe", "pipe", "inherit"],
  });
  inside(`${VERIFIED} pg_dump "$SOURCE" --format=custom --no-owner --no-privileges --file=/tmp/nutriflow.dump`);
  inside("createdb -U postgres restored");
  inside("pg_restore -U postgres --dbname=restored --no-owner --no-privileges --exit-on-error /tmp/nutriflow.dump");

  const count = (psql) => inside(`${psql} -At -c "${COUNTS.replaceAll("$", "\\$")}"`).trim();
  const source = count(`${VERIFIED} psql "$SOURCE"`);
  const restored = count("psql -U postgres -d restored");
  console.log(restored);
  if (source !== restored) {
    console.error(`Row counts differ. Source:\n${source}`);
    process.exitCode = 1;
  } else {
    console.log("Restore checked: every table has the same number of rows as the source.");
  }

  if (process.argv.includes("--keep")) {
    const folder = fileURLToPath(new URL("../../data/backups/", import.meta.url));
    mkdirSync(folder, { recursive: true });
    const file = `${folder}nutriflow-${new Date().toISOString().slice(0, 10)}.dump`;
    docker(["cp", `${container}:/tmp/nutriflow.dump`, file]);
    console.log(`Saved ${file}. It holds user accounts, so keep it private.`);
  }
} finally {
  docker(["stop", container]);
}
