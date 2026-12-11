---
description: "Nodes, relationships, graph modeling, Neo4j, and alternatives."
level: foundations
---

# Graph Database Fundamentals

Updated Nov 12, 2026

A graph database represents entities and their connections explicitly, allowing queries to follow relationships and discover paths. This guide uses a property graph and a small social network to explain the model without requiring a running database or knowledge of Cypher.

## The Idea

A graph represents things and the connections between them. A graph database
stores and queries that structure. Instead of asking only "which records match
these fields?", you can ask "which things are connected, how, and through which
paths?"

Consider a social network:

```text
(Alice) --FOLLOWS--> (Bob) --FOLLOWS--> (Carol)
    \------------------------------------FOLLOWS--> (Dana)
```

Alice follows Bob and Dana. Bob follows Carol. Carol is reachable from Alice in
two hops via Bob, but Alice does not necessarily follow Carol directly.
Direction matters: Alice following Bob does not imply Bob follows Alice.

Graphs need not be trees. A person can have many incoming and outgoing
relationships; two paths can converge on the same person; and a **cycle** can
lead back to its starting point, as when Alice follows Bob and Bob follows
Alice. A disconnected node is still a node. A **neighbor** is a node connected
by a relationship, and a node's degree counts its incident relationships
(sometimes separately as incoming and outgoing). These shapes matter when
deciding whether to return people, relationships, or entire routes.

Graph storage and graph algorithms are related but different. A database query
can match a local pattern or find paths; algorithms such as centrality,
community detection, and shortest path answer different analytical questions
about a graph. “Most connected,” “most influential,” and “closest” are not
interchangeable definitions. Algorithm support, weights, and path semantics
depend on the product and operation; a graph database does not automatically
compute insights simply because the data is connected.

## Property Graph Vocabulary

Neo4j uses a **property graph** model:

| Term | Meaning | Example |
| --- | --- | --- |
| Node | An entity or thing | Alice |
| Label | A classification on a node; a node can have multiple labels | `Person` |
| Relationship | A directed connection from one node to another, with one type | Alice `FOLLOWS` Bob |
| Property | A named value on a node or relationship | Alice's `name`, or a follow's `since` year |
| Path | A sequence of nodes connected by relationships | Alice to Bob to Carol |
| Traversal | Following relationships through the graph | Find people followed by people Alice follows |
| Pattern | A shape to find or create | `(alice)-[:FOLLOWS]->(bob)` |

A relationship always has a stored direction, but a query may ignore it. Node
labels and relationship types help describe meaning; the database does not
automatically enforce every business rule implied by their names. Multiple
relationships of the same type can connect the same nodes; whether that is
valid depends on the application's model. Neo4j
properties support scalar values and lists of supported property values, not
arbitrary nested maps stored as a single property.

In Neo4j's Cypher query language, a concrete pattern looks like this:

```cypher
(alice:Person {name: 'Alice'})-[:FOLLOWS {since: 2022}]->(bob:Person {name: 'Bob'})
```

Parentheses represent nodes, square brackets represent relationships, arrows
show direction, and braces contain properties. `alice` and `bob` are query
variables, not stored identifiers. The pattern alone illustrates syntax; use it
inside a clause such as `MATCH` or `CREATE` to execute it.

## Graphs and Relational Tables

Both models can represent the same information. A relational design might use
`person(id, name)` and `follows(follower_id, followed_id, since)`, with foreign
keys to `person`. A graph has `Person` nodes and `FOLLOWS` relationships with
a `since` property. A table join and a graph traversal are different ways to
express related-data queries; neither is inherently wrong or always faster.

An index helps find a starting person by ID; relationships then support
traversing from that person to neighbors. Indexes do not make a huge number of
possible paths free: branching, path length, filters, and result size matter.
Use constraints for identity, look at query plans, and test with realistic data.
See [Foreign Keys and Indexes](foreign-keys-and-indexes.md) for relational
integrity and indexing.

For a concrete comparison, suppose the `follows` table contains `(alice, bob)`,
`(bob, carol)`, and `(alice, dana)`. To find two-hop follows in SQL, join
`follows` to itself where the first row's `followed_id` equals the second's
`follower_id`, and filter the first row's `follower_id` to Alice. In the graph,
start at Alice and match two outgoing `FOLLOWS` edges. Both produce Carol via
Bob. The graph representation makes the path explicit; it does not eliminate
the work of finding and combining matching connections.

The unit of a path query is often a **path**, not a distinct destination. If
Alice also follows Dana and Dana follows Carol, there are two two-hop paths to
Carol. Returning each path answers “how can Alice reach Carol?”; deduplicating
destinations answers “whom can Alice reach?” Decide which question you mean
before counting or aggregating results. A reachable person is not necessarily
directly connected, and a two-hop path is not necessarily the shortest path.

## Modeling Questions First

1. Write questions such as "Who can Alice reach in two follows?" and "When did
   Alice start following Bob?"
2. Make independently meaningful things nodes: people, products, organizations.
3. Give connections explicit meaning and direction: `FOLLOWS`, `WORKS_FOR`,
   `PURCHASED`.
4. Put simple attributes on the thing or connection they describe. Make an
   attribute a node when it has its own identity, relationships, or lifecycle.
5. Define stable application IDs and uniqueness constraints, then test the
   questions against representative data.

For example, model a purchase as a relationship if only its date matters; use
an `Order` node if the purchase has line items, payment, and its own lifecycle.
Model time explicitly when history matters: a single current `WORKS_FOR` edge
does not automatically preserve past employers.

Also decide the meaning and cardinality of each relationship. Can a person
follow another only once, or can separate edges represent separate follow
periods? Can a person follow themselves? What happens when a person is deleted?
Labels and arrows document intent, but application logic and supported
constraints must enforce the invariants. A uniqueness constraint on a person ID
does not by itself ensure that every person has an ID or that a pair has only
one relationship.

## Choosing a Graph

Graphs are especially useful when relationships are first-class data and the
questions follow different types of connections over multiple hops: tracing a
dependency chain, investigating linked accounts, or finding shared suppliers.
They are less compelling when relationships are incidental and the dominant
workload is simple record lookup, bulk aggregation, or tabular reporting. A
graph database can still perform some of those tasks, just as SQL can express
recursive paths; evaluate the whole workload, tooling, operational expertise,
and consistency needs rather than selecting by data shape alone.

For a fair evaluation, load representative degrees (connections per node),
including highly connected nodes, and measure both typical and worst-case
queries. As an illustration, expanding ten neighbors at each hop can produce
up to 10,000 candidate paths after four hops, before filtering or overlap.
An index on the starting ID helps locate the start; it cannot remove the cost
of exploring or returning a large neighborhood. Direction, relationship types,
filters, bounds, and the desired result cardinality all affect the work.

## What Is Neo4j?

Neo4j is a graph database management system with a property graph model, ACID
transactions, and Cypher for querying. Applications use a driver over the Bolt
protocol; Neo4j Browser provides an interactive query interface. You can run it
locally, in Docker, or use the managed Neo4j Aura service. Community and
Enterprise editions differ in features and licensing; check current terms.
Cypher is Neo4j's query language, not SQL, though it uses familiar clauses such
as `WHERE` and `ORDER BY`. Compatibility with other graph products varies.

Alternatives include Amazon Neptune (managed graph service, supporting graph
query models including property graphs and RDF), JanusGraph (a distributed
graph database), and relational databases with recursive SQL. RDF triple stores
such as Apache Jena and Neptune's RDF mode use subject-predicate-object triples
and SPARQL, a different model and query language from Neo4j's property graph and
Cypher. Compare managed offerings, query languages, data needs, operational
costs, licensing, and actual workloads rather than assuming drop-in compatibility.

To create and query the social graph yourself, continue with the
[Neo4j and Cypher Lab](../neo4j/neo4j-cypher-lab.md).

## References

- [Neo4j: Graph Database Concepts](https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/)
- [Neo4j: Data Modeling](https://neo4j.com/docs/getting-started/data-modeling/)
- [Amazon Neptune Documentation](https://docs.aws.amazon.com/neptune/)
- [JanusGraph Documentation](https://docs.janusgraph.org/)
