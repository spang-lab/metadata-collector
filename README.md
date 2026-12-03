# Metadata Collector: A Web Tool for Standardized Sequencing Metadata in Multi-centre Sequencing Projects

Metadata Collector is an open-source web application designed to coordinate project- and sample-level metadata across research groups and bioinformatics core facilities. 
Originally developed within the Bioinformatics Core of the German TRR305 research consortium, the platform provides a centralized environment in which researchers can organize projects, annotate biological samples, and maintain structured metadata using configurable properties and controlled vocabularies.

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

### Requirements

Before installing Metadata Collector, ensure that the following software and services are available:

- **Node.js and npm** – to run the backend and build the React frontend.
- **PostgreSQL** – to store project, sample, and metadata records.
- **Git** – to clone the repository.
- **OpenID Connect (OIDC) authentication service** – to manage user authentication and access permissions.


### 1. Clone the repository

```bash
git clone https://github.com/spang-lab/metadata-collector.git
cd metadata-collector
```

### 2. Install dependencies

Install the backend dependencies:

```bash
npm install
```

Install and build the frontend:

```bash
cd client
npm install
npm run build
cd ..
```

The compiled frontend will be generated in `client/dist/`.

### 3. Configure PostgreSQL

Create a PostgreSQL database and a dedicated application user with access to it.

Update the database settings in `config/config.yaml`:

```yaml
db:
  user: metadata_user
  host: localhost
  database: metadata
  port: 5432
```

The database schema and initial metadata properties are created automatically when the application starts. No manual SQL initialization is required.

### 4. Configure authentication and secrets

Create a `secrets/` directory in the project root and add the following files:

| File | Description |
|---|---|
| `postgresPassword` | PostgreSQL application-user password |
| `clientSecret` | OIDC client secret |
| `authReadonlyToken` | Read-only token for the configured user-information service |
| `cookieSecret` | Secret used to sign application sessions |

Configure the OIDC provider, client ID, user-index endpoint, and redirect URIs in `config/config.yaml`.

Application-specific authentication credentials must be obtained from the administrator of the configured identity provider.

**Security:** Keep the `secrets/` directory private and exclude it from version control.

### 5. Start Metadata Collector

From the repository root, run:

```bash
npm start
```

The application connects to PostgreSQL, initializes any missing database components, and starts the web server after completing authentication-service initialization.

By default, the application is configured to run at `http://localhost:8088`.

When deploying Metadata Collector on a different host or port, ensure that the configured OIDC redirect URI matches the callback URL registered with the authentication provider.

<ins>Browser authentication currently relies on the pre-creation of login credential at the following link: 
https://auth.spang-lab.de/register</ins>





## Metadata template

A template defines which properties are entered for a project and for each sample, and in which order. 
The TRR305 main template (`main_template`, version 1) is provided as an example in [`config/templates.yaml`](config/templates.yaml). It contains 5 project-level fields and 45 sample-level fields.

The table below lists example fields used for the TRR05 template.

| Section | Level | Fields |
|---|---|---|
| Project information | Project | `contributors`, `description`, `overall_design`, `questionfor_analysis`, `supplementary_file`, `trr305_project` |
| Sample description | Sample | `sample_id`, `organism`, `tissue_type`, `group`, `class`, `gender`, `cell_type`, `subject_id`, `phenotype`, `strain`, |
| Library preparation | Sample | `sample_type`, `molecule`, `library_strategy`, `library_construction_protocol`, `library_construction_date`,`adapter`, `adapter_index_1`, `adapter_index_2`, `fragment_size` |
| Sequencing and raw files | Sample | `read_length`,  `average_insert_size`, `read1_filename`, `read1_checksum`, `read2_filename`, `read2_checksum`, `read_instrument` |
| Administrative | Sample | `comments`, `storage_location`, `raw_file` |
| Data processing | Sample | `genome_build`, `pipeline`, `aligner`, `standart_deviation_insert_size`, `data_processing_person` |
| Other | Sample | `clone` |

The tables below show the template as a spreadsheet, with one column per field and one row per project or sample, in template order (scroll sideways to see all columns). The same layout is available as a spreadsheet ([`trr305_main_template_example.xlsx`](config/examples/trr305_main_template_example.xlsx)) and as a CSV file ([`trr305_main_template_example_samples.csv`](config/examples/trr305_main_template_example_samples.csv)).

**Project sheet**

| `contributors` | `overall_design` | `questionfor_analysis` | `supplementary_file` | `trr305_project` |
|---|---|---|---|---|
|   |   |   |   |   |

**Sample sheet**

| `sample_id` | `organism` | `tissue_type` | `group` | `class` | `gender` | `cell_type` | `subject_id` | `phenotype` | `strain` | `growth_protocol` | `treatment_protocol` | `extract_protocol` | `sample_type` | `molecule` | `library_strategy` | `library_construction_protocol` | `library_construction_date` | `adapter` | `adapter_type` | `fragment_size` | `read1_filename` | `read1_checksum` | `read2_filename` | `read2_checksum` | `read_instrument` | `genome_build` | `clone` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
|   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |




Sample fields are grouped as follows: **Sample description** (14); **Library preparation** (12); **Sequencing and raw files** (10); **Administrative** (3); **Data processing** (5); **Other** (1).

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
