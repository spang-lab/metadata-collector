# Local PostgreSQL installation for Metadata Collector (Linux)

Use these instructions only if PostgreSQL is not already available. No `sudo` is required. PostgreSQL 16.13 matches the tested Metadata Collector environment; use a currently patched PostgreSQL release for operational deployments. Use an authorized, isolated test environment with sufficient disk space and synthetic data only.

## 1. Download and install PostgreSQL

Requires a C compiler (e.g. GCC), GNU Make, `curl`, `tar`, `bzip2`, and `sha256sum`. Run each step only if the previous one succeeds.

```bash
mkdir -p "$HOME/src" "$HOME/local"
cd "$HOME/src"

curl -fLO https://ftp.postgresql.org/pub/source/v16.13/postgresql-16.13.tar.bz2 && \
    curl -fLO https://ftp.postgresql.org/pub/source/v16.13/postgresql-16.13.tar.bz2.sha256 && \
    sha256sum -c postgresql-16.13.tar.bz2.sha256 && \
    tar -xjf postgresql-16.13.tar.bz2
```

```bash
cd "$HOME/src/postgresql-16.13"
./configure --prefix="$HOME/local/postgresql-16" --without-readline && \
    make -j2 && make install
```

The `--without-readline` option accommodates hosts lacking the Readline development library. It disables interactive command-line editing/history in `psql`, not database connectivity. If other build dependencies are missing, consult the [PostgreSQL build requirements](https://www.postgresql.org/docs/16/install-requirements.html).

## 2. Activate PostgreSQL and check the prerequisites

```bash
export PATH="$HOME/local/postgresql-16/bin:$PATH"
psql --version
pg_ctl --version
initdb --version
```

All three commands should report version `16.13`.

```bash
ss -ltn 'sport = :5432'
ls -ld "$HOME/postgres-data"
```

For a new installation, port 5432 must be free (no listening row), and `ls` should report `No such file or directory`. If another service occupies the port, do not stop or reuse it; arrange a free port and change the Metadata Collector configuration accordingly. Never initialize over an existing cluster.

## 3. Initialize a new PostgreSQL cluster

Run this once, only for a new private data directory. Choose a strong password for the PostgreSQL administrator `metadata_admin` when prompted.

```bash
umask 077
initdb -D "$HOME/postgres-data" \
    --username=metadata_admin \
    --auth=scram-sha-256 \
    --pwprompt
```

This creates the database files and enables password authentication. Do not start the server unless initialization succeeds.

## 4. Start PostgreSQL on localhost

```bash
pg_ctl -D "$HOME/postgres-data" \
    -l "$HOME/postgres-data/postgres.log" \
    -o "-h 127.0.0.1 -p 5432" start
```

Expected output: `server started`. The listener is restricted to loopback; do not expose this test database publicly. If you have already initialized this cluster, use `pg_ctl -D "$HOME/postgres-data" status` before starting and skip step 3.

## 5. Confirm that PostgreSQL is running and accessible

```bash
pg_ctl -D "$HOME/postgres-data" status
pg_isready -h 127.0.0.1 -p 5432

psql -h 127.0.0.1 -p 5432 -U metadata_admin -d postgres \
    -W -c "SELECT current_user, current_database();"
```

Expected results: `server is running`, `accepting connections`, and `metadata_admin | postgres` after entering the administrator password.

Return to the [main Metadata Collector README](../README.md), step A2 (clone/install) and step A3 (create the dedicated application role and reviewer database). Use the same `metadata_admin` password, not a system administrator account.

To stop this cluster after testing (stop Metadata Collector first):

```bash
pg_ctl -D "$HOME/postgres-data" stop
```

Reference: [PostgreSQL 16 installation from source](https://www.postgresql.org/docs/16/installation.html).
