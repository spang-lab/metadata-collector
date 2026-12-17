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

## 2. Activate and initialize PostgreSQL

```bash
export PATH="$HOME/local/postgresql-16/bin:$PATH"
psql --version
pg_ctl --version
```

Initialize a **new** private database cluster only if `$HOME/postgres-data` does not already exist. Choose a strong password for the PostgreSQL administrator `metadata_admin` when prompted.

```bash
umask 077
initdb -D "$HOME/postgres-data" \
    --username=metadata_admin --auth=scram-sha-256 --pwprompt
```

## 3. Start and verify the database

Check port 5432 before starting; if occupied, do not stop or reuse another service. Arrange a different available port and update the Metadata Collector configuration accordingly.

```bash
ss -ltn 'sport = :5432'
```

If the port is free and the cluster initialization succeeded:

```bash
pg_ctl -D "$HOME/postgres-data" \
    -l "$HOME/postgres-data/postgres.log" \
    -o "-h 127.0.0.1 -p 5432" start

pg_isready -h 127.0.0.1 -p 5432
psql -h 127.0.0.1 -p 5432 -U metadata_admin -d postgres \
    -W -c "SELECT current_user, current_database();"
```

The database listener must remain local, and the password-protected test cluster must not be exposed publicly. Return to the [main Metadata Collector README](../README.md) to create the dedicated application role and reviewer database (step A3).

To stop this cluster after testing (stop Metadata Collector first):

```bash
pg_ctl -D "$HOME/postgres-data" stop
```

Reference: [PostgreSQL 16 installation from source](https://www.postgresql.org/docs/16/installation.html).
