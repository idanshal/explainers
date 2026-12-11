---
description: "Graph fundamentals, Cypher, and Java/Spring Boot integration."
sidebar: {label: Overview}
technologies:
  - Neo4j
---

# Neo4j

Neo4j is a graph database: it stores things and the connections between them so you can ask questions about both. For example, given people and who follows whom, you can ask not just "Who does Alice follow?" but "Who do the people Alice follows also follow?"

Its data model is a **property graph**. Things are **nodes**, connections are **relationships**, and both can have **properties** such as names or dates. Neo4j's query language, **Cypher**, lets you describe a pattern of nodes and relationships to find in the graph.

## From a Question to a Graph

Imagine this small social network:

```text
(Alice) --FOLLOWS--> (Bob) --FOLLOWS--> (Carol)
  |
  +--FOLLOWS--> (Dana)
```

Each person is a node with a `Person` label and properties such as `id` and `name`. Each arrow is a `FOLLOWS` relationship; a relationship can also have a property such as `since`. The arrow records a direction: Alice follows Bob, but that does not imply Bob follows Alice. A query can follow a relationship in either direction or disregard its direction when appropriate.

A **path** is a sequence of nodes connected by relationships. Following a relationship is one **hop**: Carol is two hops from Alice through Bob, while Dana is one hop away. Following relationships to find connected nodes is called **traversal**.

## Reading a Cypher Query

The following query asks: "Who is reachable from Alice by following exactly two outgoing `FOLLOWS` relationships, and through whom?" It assumes the graph above has already been created. The syntax is also used in the lab below, which targets Neo4j Community `2026.10.2`.

```cypher
MATCH (:Person {id: 'alice'})-[:FOLLOWS]->(middle:Person)-[:FOLLOWS]->(candidate:Person)
RETURN middle.name AS via, candidate.name AS candidate
ORDER BY candidate;
```

Read the `MATCH` pattern from left to right:

1. `(:Person {id: 'alice'})` matches a `Person` node whose `id` is `alice`.
2. `-[:FOLLOWS]->(middle:Person)` follows an outgoing `FOLLOWS` relationship to another person, called `middle` in this query.
3. `-[:FOLLOWS]->(candidate:Person)` follows a second outgoing relationship to `candidate`.

`RETURN` selects the names to display, `AS` names the result columns, and `ORDER BY` sorts the results. For the graph above the result is **Bob / Carol**. Dana is not included because the diagram shows no outgoing follow from her. This query finds matching two-hop paths; it is not a complete recommendation algorithm and does not automatically exclude people Alice already follows.

Cypher produces rows of bindings for the variables in a pattern. If Dana also
followed Carol, this query would return two rows: Bob / Carol and Dana / Carol.
That is useful when the route matters. To return each destination once, project
`candidate` with `DISTINCT`; to recommend people, additionally specify rules
for existing follows, self-links, and ranking. A missing match yields no row,
which is different from a matched node with a missing property (`null`).

## When a Graph Model Helps

A relational database can represent the same network with a `person` table and a `follows` table containing the IDs of both people. SQL joins connect those rows; Cypher expresses the connections as a graph pattern. Neither model is inherently better or always faster.

Neo4j is worth considering when questions about connections and paths are central to the application, such as dependency analysis, fraud investigation, or traversing social connections. A relational database may be a simpler fit when the workload mostly reads and updates individual records or performs tabular reporting. Compare the queries, operational needs, and costs using representative data.

Graphs still need design and performance work. Use stable application IDs and suitable constraints to protect identity; indexes can help Neo4j find starting nodes. Traversals can become expensive when there are many branches or long paths, so bound searches when appropriate and inspect query plans. Labels and relationship types describe the model but do not by themselves enforce every business rule.

A useful workflow is to identify the starting node, relationship direction and
type, permitted path lengths, and whether the result should contain paths or
distinct nodes. First check the result against a tiny graph with known answers;
then inspect `EXPLAIN` and measure with `PROFILE` on representative data.
`EXPLAIN` plans without running the query; `PROFILE` runs it, including writes.
An index can improve the initial lookup but cannot make a large expansion or
result set free. See the lab for runnable examples and setup.

## Using Neo4j

You can run Neo4j locally or use Neo4j Aura, its managed cloud service. Applications commonly connect over the Bolt protocol using an official driver or a framework integration. Production use still requires access control, backups, monitoring, and an upgrade plan. Features and licensing vary by edition and service plan.

### How the pieces fit

The **DBMS** runs databases and handles storage, transactions, and access.
A database holds the graph queried by Cypher. Browser is a client: typing a
query there sends it to the database; it is not the database itself. An
application usually sends parameterized Cypher through a driver, receives rows,
and converts them to its own response or domain objects. A driver and Browser
can query the same data; neither requires the other. Connection URI,
credentials, and database selection determine which graph is queried.

All Cypher queries run in transactions. A successful commit makes a write
visible; a failure rolls the transaction back. Group related queries in one
transaction when their changes must succeed together. Separate Browser query
executions should not be assumed to share a transaction. In an application,
understand the driver's transaction API and retry behavior: a retried transaction
callback must not accidentally send an email or charge a card twice. See the
[Java guide](neo4j-java-spring-boot.md) for the application boundary.

Neo4j does not require every node with a given label to have the same
properties. That flexibility does not remove the need for a data contract:
add appropriate constraints, validate writes, and plan migrations. A property
uniqueness constraint prevents duplicate present values for a label; it does
not require the property to exist. Its backing index can also support lookups.
Available constraint types depend on edition and version.

## Continue Learning

New to databases? Begin with [Database Types](../concepts/database-types.md), then
read these in order:

1. [Graph Database Fundamentals](../concepts/graph-database-fundamentals.md): Learn nodes, relationships, modeling, Neo4j, and alternatives.
2. [Neo4j and Cypher Lab](neo4j-cypher-lab.md): Set up Neo4j and run queries against a sample graph.
3. [Neo4j with Java and Spring Boot](neo4j-java-spring-boot.md): Connect an application using the driver and Spring Data Neo4j.

For a comparison with other data models, see [Databases](../index.md).

## References

- [Neo4j: Graph Database Concepts](https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/)
- [Neo4j Cypher Manual: MATCH](https://neo4j.com/docs/cypher-manual/current/clauses/match/)
- [Neo4j Cypher Manual: The Impact of Indexes on Query Performance](https://neo4j.com/docs/cypher-manual/current/indexes/search-performance-indexes/using-indexes/)
- [Cypher and Neo4j Transactions](https://neo4j.com/docs/cypher-manual/current/introduction/cypher-neo4j/)
- [Cypher Constraints](https://neo4j.com/docs/cypher-manual/current/schema/constraints/)
