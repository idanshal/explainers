---
description: "Compare common database types, examples, and tradeoffs."
level: foundations
---

# Database Types

Updated Nov 30, 2026

Databases differ in how they represent data, what queries they make convenient,
and which workloads they optimize for. Choosing one starts with the data you
need to store and the questions your application must answer, not with a
product's popularity.

## What Is a Database?

A database stores data so that applications can retrieve and change it. A
database management system (DBMS), such as PostgreSQL or Neo4j, manages that
data and provides ways to query it, control access, and recover from failures.
The **data model** describes how the database organizes and represents data.

An online bookstore, for example, needs customers, books, and orders, but might
also need search, recommendations, and sales reports. One database may handle
several of these needs; a specialized system can be worth adding when the
benefit outweighs the operational cost.

## Common Database Types

The following types are commonly named for their **data model**, or how they
represent and access data. The labels are useful starting points, not mutually
exclusive product categories.

| Type | Organizes data as | Useful for | Examples | Common tradeoff |
| --- | --- | --- | --- | --- |
| Relational | Tables of rows and columns, related using keys | Orders, accounting, inventory, and reporting | PostgreSQL, MySQL, SQL Server | Highly connected or flexible data can require more modeling or complex queries |
| Document | Documents, often JSON-like, with fields and nested objects | Product catalogs, content, and evolving record shapes | MongoDB, Couchbase | Cross-document relationships and consistency still need design |
| Key-value | A value looked up by a unique key | Caching, sessions, and fast lookups | Redis, Amazon DynamoDB | Queries not based on a key may need additional indexes or modeling |
| Wide-column | Rows grouped into partitions selected by a key, with columns holding values | Large, distributed workloads with predictable query patterns | Apache Cassandra, ScyllaDB | Queries often require designing tables around access patterns and duplicating data |
| Graph | Nodes connected by relationships, often with properties on both | Recommendations, fraud rings, dependency maps, and identity relationships | Neo4j, Amazon Neptune, JanusGraph | Not automatically the best choice for simple lookups or tabular reporting |

**NoSQL** is an umbrella for several non-relational approaches, not a single
data model or a guarantee of any particular consistency behavior. Products can
support more than one model: PostgreSQL also stores and queries JSON, and
DynamoDB supports document as well as key-value access. Check a product's
capabilities and guarantees, not just its label.

### Relational Databases

Relational databases represent data in tables. A row is a record, a column is a
field, and keys identify rows and connect related records. SQL is commonly used
to query and update the data; joins combine related rows across tables.

Consider PostgreSQL, MySQL, or SQL Server for business applications with
related records, integrity rules, transactions, and varied queries. For the
bookstore, tables can link customers, orders, and order lines; a transaction can
group an order update and an inventory update. Relational databases are a
strong general-purpose starting point, but complex traversals or changing
record shapes can require additional design. See [Relational Table Patterns](relational-table-patterns.md).

### Document Databases

Document databases store records as documents, often with nested fields and
arrays. For example, an order document might contain its order lines together.
Documents in a collection can have different shapes, though applications still
need to agree on their structure and can often validate it.

Consider MongoDB or Couchbase when records are naturally retrieved as whole
documents, such as product descriptions with varying attributes. Embedding data
can make those reads convenient, but shared book details may need references or
copies that must be kept consistent. Cross-document queries and transaction
support vary by product; a flexible schema does not eliminate data modeling.

### Key-Value Databases

Key-value databases associate each key with a value, making retrieval by a known
key central to the model. A session ID, for example, can identify the data for
one signed-in session.

Consider Redis for a cache or session store, or Amazon DynamoDB for a managed
database with key-based access patterns. Redis also provides data structures
beyond simple values; DynamoDB offers secondary indexes and other query
capabilities. Neither label promises arbitrary queries: check the access
patterns, persistence, transactions, and operational behavior of the specific
product and configuration.

### Wide-Column Databases

Wide-column databases such as Apache Cassandra and ScyllaDB organize rows into
partitions identified by a key. This helps distribute data and retrieve related
rows for known access patterns. Despite the name, this is a data model, not the
same thing as the column-oriented storage used by many analytical systems.

Consider them for large distributed workloads where important queries and
partition keys are well understood, such as looking up events by device and
time. Cassandra does not join tables, so supporting different queries often
means storing data in multiple tables and managing the duplicated values. It is
less convenient when requirements depend heavily on ad hoc joins or broad
cross-record transactions.

### Graph Databases

Graph databases represent entities as nodes and their connections as
relationships. In a bookstore, people and books could be nodes linked by
relationships such as `FOLLOWS` and `PURCHASED`.

Consider Neo4j, Amazon Neptune, or JanusGraph when questions regularly follow
multiple connections, such as finding books purchased by people a customer
follows. Graph queries can express these paths directly, but relational
databases can also represent and query relationships. Neither model is always
faster; benchmark representative queries and data. For more detail, see
[Graph Database Fundamentals](graph-database-fundamentals.md).

## Specialized Workloads

These labels describe a workload or specialization, rather than a mutually
exclusive data model:

- **Analytics and data warehouses**, such as Amazon Redshift, support large
  scans and aggregations, such as sales by region over a year. They often use
  SQL and tables, but are optimized for different queries than day-to-day
  order processing. Moving operational data into a warehouse adds data
  pipelines and possible reporting delays.
- **Time-series databases**, such as InfluxDB and TimescaleDB, focus on
  time-stamped measurements and events, such as service metrics. Consider them
  when time-based queries, aggregation, and retention dominate; a general-purpose
  database may suffice for smaller or less specialized workloads.
- **Search systems**, such as Elasticsearch and OpenSearch, index content for
  full-text search and relevance ranking. Consider one for demanding search needs;
  when it complements a primary database, plan how to synchronize updates and
  handle stale results. PostgreSQL also provides full-text search.

These systems overlap with the core types. For example, TimescaleDB builds on
PostgreSQL, and a warehouse may use relational tables and column-oriented
storage. The labels describe strengths, not rigid boundaries.

## How to Choose

1. List your important reads and writes, including their expected frequency and
  the relationships or aggregations they need.
2. Identify transaction, consistency, availability, latency, and scale needs.
  ACID describes transaction properties; it is not exclusive to relational
  databases, and exact guarantees depend on the product and deployment.
3. Compare how candidate products model and query representative data, then
  benchmark realistic workloads. A relational database is often a reasonable
  starting point when no specialized need dominates.
4. Compare hosting options, operations, backup and recovery, security, cost,
  licensing, and team familiarity.
5. Add another system only when its benefit justifies synchronization and
  operational work. Decide which system owns each record and how other systems
  catch up after changes.

## References

- [PostgreSQL: JSON Types](https://www.postgresql.org/docs/current/datatype-json.html)
- [PostgreSQL: Full Text Search](https://www.postgresql.org/docs/current/textsearch.html)
- [Redis: Data Types](https://redis.io/docs/latest/develop/data-types/)
- [Amazon DynamoDB: Introduction](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html)
- [Apache Cassandra: Data Modeling](https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/intro.html)
- [Amazon Redshift: Columnar Storage](https://docs.aws.amazon.com/redshift/latest/dg/c_columnar_storage_disk_mem_mgmnt.html)
- [Elasticsearch: Full-Text Search](https://www.elastic.co/docs/solutions/search/full-text)
- [Neo4j: Graph Database Concepts](https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/)
- [MongoDB: Data Modeling](https://www.mongodb.com/docs/manual/data-modeling/)