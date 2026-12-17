# Metadata Collector: A Web Tool for Standardized Sequencing Metadata in Multi-centre Sequencing Projects

Metadata Collector is an open-source web application designed to coordinate project- and sample-level metadata across research groups and bioinformatics core facilities. 
Originally developed within the Bioinformatics Core of the German TRR 305 research consortium, the platform provides a centralized environment in which researchers can organize projects, annotate biological samples, and maintain structured metadata using configurable properties and controlled vocabularies.

Unlike file-based metadata management approaches, Metadata Collector maintains shared project and sample records in a PostgreSQL database and supports project-level access permissions, event-based versioning, and retrieval of previous metadata states.

<ins>The platform is intended to facilitate metadata coordination between experimental research groups and centralized bioinformatics facilities throughout the lifecycle of sequencing projects.</ins>

## Key Features

- **Configurable metadata properties:** Define project- and assay-specific fields, including mandatory and optional information.
- **Metadata validation:** Apply predefined values and field-specific constraints during metadata entry.
- **Controlled vocabularies:** Standardize categorical annotations across research groups.
- **Collaborative project management:** Allow authorized contributors to access and modify shared project and sample records.
- **Event-based versioning:** Record metadata modifications and retrieve previous annotation states.
- **Structured metadata export:** Export project and sample information for downstream processing and data management.

  
Intended use: metadata coordination during planning, sample annotation, sequencing preparation, and bioinformatics processing. Metadata Collector is not a replacement for a laboratory information management system, ontology authoring platform, or repository submission portal.

  
More detailed information on the platform’s resources and real‑world deployment is available in our preprint https://doi.org/10.64898/2026.06.05.730314.

## Interface preview

<p align="center">
  <img src="client/dist/images/home_page.jpg" alt="Metadata Collector Homepage" width="600"/>
</p>

<p align="center">
  <img src="client/dist/images/project_dashboard.jpg" alt="Metadata Collector Project Dashboard" width="600"/>
</p>


## Installation

Choose **one** of the following workflows:

- **[A. Standalone reviewer test (without OIDC authentication)](#a-standalone-reviewer-test-without-oidc-authentication)** — start a local test instance without an institutional account, create a project, and evaluate the application with synthetic metadata.
- **[B. Authenticated deployment](#b-authenticated-deployment)** — configure an identity provider, individual accounts, and normal authorization for operational use.

### A. Standalone reviewer test (without OIDC authentication)

> [!IMPORTANT]
> **Standalone mode is for testing only.** External OIDC authentication is intentionally bypassed, and the backend uses a built-in test identity with administrative privileges. This allows independent evaluation without institutional credentials; it does not demonstrate multi-user authentication or authorization. Use a trusted, isolated test computer or dedicated VM, a new database, and synthetic metadata only. For Intitutional operational deployments, enable OIDC and configure appropriate user permissions, secure network access and private credentials.

**Reviewers should follow A1–A9 only.** No account registration or external login is needed. If the software and database are already configured, the actual startup command is:

```bash
# Run from the repository root, after step 4–6 (OIDC disabled, frontend built, loopback verified).
METADATA_COLLECTOR_PROPERTY_SEED=config/examples/trr305_properties.yaml npm start
```

Then, with the application running locally or through the SSH tunnel in  step 8, open <http://localhost:8088>. 
The application should display **Dev mode** and the **New Project** button without a login screen.

---
### A1. Requirements

Before installing Metadata Collector, ensure that the following software and services are available:

- **Node.js and npm** – to run the backend and build the React frontend.
- **PostgreSQL** – to store project, sample, and metadata records.
- **Git** – to clone the repository.
- **OpenID Connect (OIDC) authentication service** – to manage user authentication and access permissions.

**If PostgreSQL is missing and you do not have administrator privileges**, follow the [Local PostgreSQL Installation Guide](docs/POSTGRESQL_SETUP.md) to download, compile, initialize and start a private PostgreSQL instance. Return here when the database is running.

The standalone installation was tested on Linux using Metadata Collector 0.6.5, Node.js 24.22.3, npm 11.19.1, and PostgreSQL 16.13. 
The following commands assume Bash. 
Install the prerequisites using your system's supported installation procedure and ensure PostgreSQL is initialized and running locally before continuing.

```bash
node --version
npm --version
psql --version
pg_isready -h 127.0.0.1 -p 5432
```

If Node.js was installed with NVM or PostgreSQL in a user-local directory, activate the corresponding environment first. 
For example, on a machine configured like the test server:

```bash
export NVM_DIR="$HOME/.nvm"
source "$NVM_DIR/nvm.sh"
nvm use 24
export PATH="$HOME/local/postgresql-16/bin:$PATH"
pg_ctl -D "$HOME/postgres-data" status
```

These paths are examples only; adapt them to your own installation. 
PostgreSQL must report that it is accepting connections before continuing.

---
### A2. Clone the repository and install dependencies

```bash
git clone https://github.com/spang-lab/metadata-collector.git
cd metadata-collector

git log -1 --oneline
node -p "require('./package.json').version"

npm ci
```

`npm ci` installs the versions recorded in the committed dependency lockfile. Record the exact Git revision when reporting a test result.

---
### A3. Create and configure a dedicated PostgreSQL database

The examples below use `metadata_admin` as an existing PostgreSQL administrator. Replace this with the administrator role appropriate to your own server. For standalone testing, create a **new** database and an unprivileged application role.

```bash
psql -h 127.0.0.1 -p 5432 -U metadata_admin -d postgres \
    -W -c "SELECT current_user, current_database();"

createuser -h 127.0.0.1 -p 5432 -U metadata_admin \
    --no-superuser --no-createdb --no-createrole --pwprompt \
    metadata_reviewer_user

createdb -h 127.0.0.1 -p 5432 -U metadata_admin \
    -O metadata_reviewer_user metadata_reviewer
```

Choose a new password for `metadata_reviewer_user` when prompted. Verify the application's database connection and that the new database has no tables:

```bash
psql -h 127.0.0.1 -p 5432 -U metadata_reviewer_user \
    -d metadata_reviewer -W -c "SELECT current_user, current_database();"

psql -h 127.0.0.1 -p 5432 -U metadata_reviewer_user \
    -d metadata_reviewer -W -c '\dt'
```

The second command should report `Did not find any relations.` The application initializes its own database schema; no manual SQL schema creation is required. Stop if a creation or connection command fails. Use separate database names and credentials for operational deployments.

Edit the existing `db` section in `config/config.yaml` to match the database:

```
nano /metadata-collector/config/config.yaml
```


```yaml
db:
  user: metadata_reviewer_user
  host: 127.0.0.1
  database: metadata_reviewer
  port: 5432
```

---
### A4. Configure authentication and secrets

#### Standalone evaluation (reviewers only)

In `config/config.yaml`, keep `enabled: false` in the existing `oidc` section, keeping its other configuration keys unchanged:

```yaml
oidc:
  enabled: false
```

Keep the server port at `8088` and `client.publicUrl` at `http://localhost:8088`. No institutional login or valid external OIDC credentials are needed in this evaluation mode.

Create local test-only secrets from the repository root. You need only `postgresPassword` and `cookieSecret` for this path; skip the institutional OIDC credential and token setup. Enter the password for the **application role** (`metadata_reviewer_user`):

```bash
umask 077
mkdir -p secrets
chmod 700 secrets

read -rsp "PostgreSQL password: " DB_PASSWORD
echo
printf '%s' "$DB_PASSWORD" > secrets/postgresPassword
unset DB_PASSWORD

node -e 'process.stdout.write(require("crypto").randomBytes(32).toString("hex"))' \
    > secrets/cookieSecret

chmod 600 secrets/postgresPassword secrets/cookieSecret
```

---
#### A5. Install and build the frontend

The reviewed version of the standalone authentication change used a configuration import in `client/src/app/Header.jsx` that could not be resolved by Webpack from a fresh clone. If that import still references `seq-meta-data/config/config.yaml`, correct it locally before building:

```bash
sed -i 's|seq-meta-data/config/config.yaml|../../../config/config.yaml|' \
    client/src/app/Header.jsx
grep -n 'config.yaml' client/src/app/Header.jsx
```

The expected relative import is `../../../config/config.yaml`. If the source already contains this correction, no edit is necessary.

```bash
cd client
npm ci
npm run build
cd ..
```

The compiled frontend is generated in `client/dist/`. The tested build completed with non-blocking Webpack bundle-size warnings. Configure the intended authentication mode before compiling the frontend; rebuild if the OIDC configuration is changed subsequently.

---
#### A6. Restrict the test server to localhost

Before starting an authentication-disabled instance, ensure the HTTP server binds exclusively to loopback. The tested source version used `app.listen(server.port)` without an explicit address. In the **local reviewer checkout only**, apply the following correction if necessary:

```bash
sed -i 's/app\.listen(server\.port)/app.listen(server.port, "127.0.0.1")/' \
    src/server.js
grep -n 'app.listen' src/server.js
```

The effective listen call in the tested version must be:

```javascript
const appServer = app.listen(server.port, "127.0.0.1");
```

Do not start the authentication-disabled instance if the restriction is not in place. Check that the selected port is available:

```bash
ss -ltn 'sport = :8088'
```

No listening process should be present. Do not publish the port or use the unmodified development database launcher with broadly exposed ports or trust authentication on a shared or network-accessible host.

---
#### A7. Start Metadata Collector in reviewer mode

The supplied TRR305 main template references 50 custom definitions: five project fields and 45 sample columns. The sanitized definitions are included in [`config/examples/trr305_properties.yaml`](config/examples/trr305_properties.yaml), separate from the mandatory system definitions. The application adds them automatically through an optional seed loader in [`src/database/init_properties.js`](src/database/init_properties.js).

From the repository root, confirm that both the seed file and the matching loader are present:

```bash
test -f config/examples/trr305_properties.yaml && \
    grep -n 'METADATA_COLLECTOR_PROPERTY_SEED' src/database/init_properties.js
```

If the file or loader is missing, use a repository revision containing both. Merely downloading the YAML file is not sufficient to initialize the definitions.

**Run the following command in your terminal, from the repository root, not from `client/`:**

```bash
METADATA_COLLECTOR_PROPERTY_SEED=config/examples/trr305_properties.yaml npm start
```

The seed loader validates the custom properties and creates missing keys, in addition to the three mandatory system properties. Existing keys are skipped rather than overwritten. Use a new database for a clean test. No manual property upload is required, and no existing project or sample data are imported. Because `oidc.enabled` is `false` (A4), the application starts without an OIDC login. The property seed variable initializes only the metadata definitions; it does not itself disable authentication.

The startup log should report database initialization, creation of the missing properties (including `contributors`, `overall_design`, and the other TRR305 keys), and finally:

```text
OIDC disabled, skipping client creation
HTTP Server listening on port 8088
Cron Job Done.
```

Keep the application terminal open. From another terminal on the server, verify the local listener and property count:

```bash
ss -ltn 'sport = :8088'

psql -h 127.0.0.1 -p 5432 -U metadata_reviewer_user \
    -d metadata_reviewer -W -c "SELECT COUNT(*) FROM properties;"
```

The expected count for a new database with the TRR305 seed is **53** (three mandatory plus 50 custom properties). If the count is only three, verify the startup environment variable and the seed-loader code. Plain `npm start` without the seed variable does not create the optional TRR305 properties on a fresh database.

---
#### A8. Open the reviewer interface without logging in

For local standalone evaluation, open <http://localhost:8088>. The application should show **Dev mode** without redirecting to an external sign-in page.

If Metadata Collector runs on an authorized, isolated test server, create an SSH tunnel **from a second terminal on your local computer** (not from the remote shell). Replace the placeholder username and hostname with your own SSH login details:

```bash
ssh -N -o ExitOnForwardFailure=yes \
    -L 127.0.0.1:8088:127.0.0.1:8088 \
    YOUR_USERNAME@YOUR_SERVER_HOSTNAME
```

Keep both the application and tunnel terminals open, then visit <http://localhost:8088> in your local browser. Stop them with `Ctrl+C` when the test is complete.

#### A9. Suggested reviewer evaluation

After opening the standalone interface:

1. Open **Properties** and verify that the template properties definitions are present.
2. Return to **Home**, select **New Project**, enter a fictional project name, and choose **TRR Main Template** as suggested template.
3. Create sample records using synthetic metadata; inspect the project fields, sample columns, controlled values and field validation.
4. Modify metadata, inspect its modification history, and try retrieving an earlier state.
5. Export project and sample metadata, restart the application, and confirm persistence.

The standalone startup, browser access, property initialization and creation of a project with the TRR 305 template were tested in the evaluation deployment. 
Multi-user authentication and authorization must be evaluated using a separate authenticated deployment.







----------------------------------------------------------------------

#### B. Authenticated deployment

For operational deployments, authentication and user-specific authorization must be enabled. Do **not** use the reviewer test identity, database, or authentication-disabled configuration.

#### B1. Install the backend and configure the database

Follow the package installation and database preparation steps in A1–A3, using a fresh deployment-specific database and role. Use your own PostgreSQL administrator, credentials, database name, host and port. In addition to Git, Node.js, npm and PostgreSQL, an appropriate OIDC provider and user-information service are required.

#### B2. Enable OIDC and configure credentials

Set `oidc.enabled: true` and configure the provider, client ID, user-index endpoint, callback URL and redirect URIs in `config/config.yaml` for the deployment. Obtain appropriate credentials from the identity-provider administrator. The following files belong in the application's private `secrets/` directory:

| File | Purpose |
|---|---|
| `postgresPassword` | PostgreSQL application-user password |
| `cookieSecret` | Session-signing secret |
| `clientSecret` | OIDC client secret |
| `authReadonlyToken` | Read-only token for the configured user-information service |

For the institutional Spang Lab deployment, account registration is available at <https://auth.spang-lab.de/register>. Independent authenticated deployments must use their own configured provider and matching registered redirect URI.

**Security (both modes):** keep locally generated secrets private. Never reuse development credentials or commit passwords, tokens or local configuration changes; some example secret files in the repository are tracked, so do not stage all changes indiscriminately.

#### B3. Build the frontend for the authenticated configuration

After setting `oidc.enabled: true`, install and build the frontend as described in A5. Configure secure network access and deployment-specific server settings. The local reviewer-only source edit in A6 is not required for an authenticated deployment; ensure the service is appropriately protected and use HTTPS in operational environments.

#### B4. Start the authenticated instance

Once the database, secrets, enabled OIDC provider and secure deployment settings are configured, start the application from the repository root:

```bash
npm start
```

The application connects to PostgreSQL, initializes missing database components and starts its web server after completing authentication-service initialization. If an authenticated deployment also needs the example TRR305 definitions, the same optional seed mechanism can be used without disabling OIDC. Use deployment-specific credentials, appropriate access controls, secure network configuration and the correct registered redirect URI.

## Metadata template

A template defines which properties are entered for a project and for each sample, and in which order. 
The **full TRR305 main template** (`main_template`, version 1) with 5 project-level fields and 45 sample-level fields, is provided in [`config/templates.yaml`](config/templates.yaml).

The custom property definitions required by the full template are supplied in [`config/examples/trr305_properties.yaml`](config/examples/trr305_properties.yaml). Use the initialization command in [A7: Start Metadata Collector in reviewer mode](#a7-start-metadata-collector-in-reviewer-mode) to seed them before creating a project using the TRR Main Template. The file contains field definitions, not project or sample records.

A **shortened illustrative example** is shown below as a spreadsheet, with one column per field and one row per project or sample (scroll sideways to see all columns). It is also available as [`template_example.xlsx`](config/examples/template_example.xlsx). The full `config/templates.yaml` and matching property definitions are authoritative for application use; abbreviated example columns may differ from the full template.


| Section | Level | Fields |
|---|---|---|
| Project information | Project | `project_name`, `project_description`, `trr305_project`, `contributors`, `overall_design`, `questionfor_analysis` |
| Sample description | Sample | `sample_id`, `organism`, `tissue_type`, `group`, `cell_type`, `class`, `clone`, `gender`,  `subject_id`, `phenotype`, `strain`, `treatment` |
| Library preparation | Sample | `extract_protocol`, `sample_type`, `molecule`, `library_strategy`, `library_construction_protocol` |
| Sequencing and raw files | Sample | `read_length`,  `read_sequencing_mode`, `average_insert_size`, `read1_filename`, `read1_checksum`, `read2_filename`, `read2_checksum`, `read_instrument` |


**Project sheet**

| `project_name` | `project_description` | `trr305_project` | `contributors` | `overall_design` | `questionfor_analysis` | `supplementary_file` |
|---|---|---|---|---|---|---|
|   |   |   |   |   |   |   |

**Sample sheet**

| `ID` | `sample_id` | `organism` | `tissue_type` | `group` | `cell_type` | `class` | `clone` | `gender` | `subject_id` | `phenotype` | `strain` | `treatment` | `extract_protocol` | `sample_type` | `molecule` | `library_strategy` | `library_construction_protocol` | `read_length` | `read_sequencing_mode` | `average_insert_size` | `read1_filename` | `read1_checksum` | `read2_filename` | `read2_checksum` | `read_instrument` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
|   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |



## Properties

Every project and sample has associated properties for which users can set values.
The set of properties which can be set can be configured in `config/properties/`, which is a list of property objects:

```yaml
- key: bio_sample_id
  type: sample
  permission: read
  data:
    type: input
    name: Bio Sample ID
    description: Identifer should start with SAMN
    regex: ^SAMN[0-9]{1,10}$
    examples:
      valid:
        - SAMN22222222
      invalid:
        - 123

- key: case_control
  type: sample
  permission: read
  data:
    type: select
    name: Case or Control
    description: Part of the organism under study
    options:
      - case
      - control
      - both
      - none
    examples:
      valid:
        - case
        - control
      invalid:
        - 123
```

Each property must have a `key`, `name` (displayed to users), `description` (for help associated with this property). `visible` can have values `user` (visible to the users), `admin` (visible to the admin), `always` (visible in all cases). If `entity` is set to either `project` or `sample`, the property can only be added to the respective entity.

For input validation, there are several options:

- if `options` are given, valid input must only be one of the given options.
- if `regex` is given, all input must match the regex.

Test cases that are checked when reading the file during runtime can be given as `valid` and `invalid`, where the values are taken as input and validation must return `true` and `false`, respectively.






## API

all endpoints prefixed by `/api/v1/`.

All examples are sent with `Content-Type: application/json`, the api will always return `json`.

### Project

The top-level structure. Each project may contain samples. Both project and samples are "entities".

Setting permissions to `null` revokes access to the entity.

Note that these ACLs are only in addition to the owner (the user who created the entity) and to admins (they also may change everything).

## DB schema

### `enum entity_type`

- `none`
- `project`
- `sample`
- `both`

### `enum user_permission`

- `admin` (only visible to admins)
- `owner`
- `read` (only readable by users, editable by admins)
- `write` (editable by users)
- `none`

### Table `entities`

```sql
CREATE TABLE entities (
    id              BIGSERIAL           PRIMARY KEY NOT NULL,
    mnemonic        text                NOT NULL UNIQUE,
    type            entity_type         NOT NULL,
    parent          INTEGER             REFERENCES entities(id),
    owner           text                NOT NULL,
    created         timestamptz         NOT NULL,
    edited          timestamptz         NOT NULL,
    deleted         timestamptz
);
```

### Table `properties`

```sql
CREATE TABLE properties (
    id         BIGSERIAL       PRIMARY KEY NOT NULL,
    type       entity_type     NOT NULL,
    key        text            NOT NULL UNIQUE,
    permission user_permission NOT NULL,
    entity     BIGINT          REFERENCES entities(id),
    data       JSON            NOT NULL
);
```

### Table `events`

```sql
CREATE TABLE events (
    id               BIGSERIAL    PRIMARY KEY NOT NULL,
    entity           BIGINT       NOT NULL REFERENCES entities(id),
    property         BIGINT       NOT NULL REFERENCES properties(id),
    value            text         ,
    owner            text         ,
    timestamp        timestamptz  NOT NULL
);
```

### Table `entity_members`

```sql
CREATE TABLE entity_members (
    id         BIGSERIAL       PRIMARY KEY NOT NULL,
    entity     BIGINT          NOT NULL REFERENCES entities(id),
    sub        text            NOT NULL,
    permission user_permission NOT NULL,
    UNIQUE (entity, sub)
);

```

### Table `entity_columns`

```sql
CREATE TABLE entity_columns (
    id         BIGSERIAL       PRIMARY KEY NOT NULL,
    entity     BIGINT          NOT NULL REFERENCES entities(id),
    property   BIGINT          NOT NULL REFERENCES properties(id),
    sortindex  BIGINT          NOT NULL
);

```
