---
description: "SQLite's embedded architecture, SQL, concurrency, and operations."
level: foundations
technologies:
  - SQLite
---

# SQLite Fundamentals

SQLite is a relational database engine that runs **inside your application**. Instead of sending SQL to a separate database server, the application calls a library that reads and writes a database file. This makes a local application, embedded device, test, or small service easy to deploy: there is no server process to install. It does not eliminate the need for schema design, transactions, backups, or concurrency planning.

This guide assumes familiarity with basic SQL. Examples use the SQLite 3 command-line shell; check the actual engine with `SELECT sqlite_version();`, since an application or language runtime may bundle a different version. SQL and behavior can differ from [PostgreSQL](../postgresql/fundamentals.md).

## A First Database

Install the SQLite command-line shell for your platform, then run `sqlite3 shop.db` in a writable directory. It opens or creates `shop.db`. Enter the following SQL in the shell:

```sql
PRAGMA foreign_keys = ON;
PRAGMA foreign_keys; -- expect 1
CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0)
);
CREATE INDEX orders_customer_id ON orders(customer_id);
BEGIN;
INSERT INTO customers (name) VALUES ('Ada');
INSERT INTO orders (customer_id, total_cents) VALUES (1, 2500);
COMMIT;
SELECT c.name, o.total_cents
FROM customers AS c JOIN orders AS o ON o.customer_id = c.id;
```

The query returns `Ada|2500` with the shell's default output settings. Use a fresh file when repeating the example; the `CREATE TABLE` statements are not idempotent. `.tables` lists tables and `.quit` exits; these dot commands belong to the shell, not SQL. The file persists after exit. A transaction groups the inserts: if an operation fails, explicitly `ROLLBACK` rather than committing a partially completed unit.

The foreign key requires an existing customer, while `NOT NULL` makes the relationship mandatory. Enable and verify foreign-key enforcement on **each connection**, before starting a transaction; builds can differ in their default or support. Indexing the child key helps lookup and foreign-key operations. See [Foreign Keys and Indexes](../concepts/foreign-keys-and-indexes.md).

## Architecture and Data Types

A connection is a handle into the engine, not a network connection to a database server. Several connections or processes can open the same local file, subject to SQLite's locking rules and filesystem support. `:memory:` instead creates a database that normally lives only for the lifetime of that connection. The library, shell, and database file are distinct things.

SQLite normally associates a storage class with each value rather than rigidly enforcing a column's declared type. Column **affinity** influences conversion, but declaring `INTEGER` alone is not a guarantee that every stored value is an integer. `STRICT` tables, available since SQLite 3.37.0, provide stronger type enforcement. SQLite has no dedicated date/time storage class: choose a consistent representation, such as ISO-8601 text or Unix timestamps, and use its date functions appropriately. Use integer minor units for money when suitable, rather than assuming binary floating point represents decimal currency exactly.

`INTEGER PRIMARY KEY` in an ordinary rowid table aliases the rowid and normally receives an automatically chosen integer when omitted. `AUTOINCREMENT` changes the allocation rule and adds overhead; it is not generally needed just to generate IDs.

## Transactions and Concurrent Access

SQLite transactions are atomic: changes committed together survive together, subject to storage and durability configuration. Without an explicit `BEGIN`, SQLite starts an implicit transaction for a statement and commits it when the statement finishes. Keep transactions short, especially those that write. Handle errors and rollback deliberately; do not hold a transaction open while waiting for a network request.

Many connections can read, but only **one writer** can write a database at a time. In the default rollback-journal mode, readers and a writer can block one another at certain stages. Write-ahead logging (WAL) instead appends changes to a separate log; readers can generally continue while a writer commits. Enable it deliberately with `PRAGMA journal_mode=WAL;` and check that the returned value is `wal`. WAL still has one writer, and operations can still return `SQLITE_BUSY`. A busy timeout and bounded retries at an appropriate transaction boundary can help with transient contention, but do not fix sustained write overload.

A checkpoint transfers WAL changes back into the database file. Long-lived readers can prevent checkpoint progress and allow the WAL to grow. WAL normally requires all participating processes to be on the same host; do not use it across a network filesystem. For WAL deployments, use a SQLite version containing the fix for the rare WAL-reset corruption bug: 3.51.3 or later, or an applicable fixed backport such as 3.50.7 or 3.44.6. Check the engine actually loaded by the application.

## Operations and When to Choose It

The database file is not necessarily the whole live database: a journal or WAL may hold essential state. Do not copy only the main file while it is changing. Use SQLite's online backup API or the shell's `.backup` command for a consistent live backup, and practice restoring it. Protect the database and its directory with operating-system permissions; SQLite does not provide a server's user and privilege management. Use parameterized queries in application code rather than concatenating untrusted input into SQL. Manage schema changes with migrations, and examine important queries with `EXPLAIN QUERY PLAN` and realistic data.

SQLite is a good fit when data lives close to one application, offline operation matters, or operational simplicity outweighs the need for a separate database service. A client/server system such as PostgreSQL is often a better fit for many machines directly accessing shared data, sustained concurrent writes, centralized access control, or server-managed operations. Benchmark the actual workload; file size alone does not decide the choice.

## References

- [When To Use SQLite](https://www.sqlite.org/whentouse.html)
- [SQLite Datatypes](https://www.sqlite.org/datatype3.html) and [STRICT Tables](https://www.sqlite.org/stricttables.html)
- [Foreign Key Support](https://www.sqlite.org/foreignkeys.html)
- [Transactions](https://www.sqlite.org/lang_transaction.html) and [Write-Ahead Logging](https://www.sqlite.org/wal.html)
- [Online Backup API](https://www.sqlite.org/backup.html) and [Command-Line Shell](https://www.sqlite.org/cli.html)
- [AUTOINCREMENT](https://www.sqlite.org/autoinc.html)
