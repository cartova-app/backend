# Scalability Patterns

> How the Cartova backend is designed to grow from startup to enterprise scale.

## The Scalability Challenge

As a platform grows, it faces increasing demands: more users, more data, more concurrent requests, and higher expectations for reliability. A system that works well for a hundred users may fail spectacularly at a hundred thousand.

Cartova's architecture anticipates growth through design choices that enable horizontal scaling, efficient resource utilization, and graceful degradation under load.

## Foundational Principles

### Stateless Application Servers

The most important architectural decision for scalability is maintaining stateless application servers. The server itself stores nothing about individual requests between calls. All persistent state lives in the database.

This design means that any server instance can handle any request. Users are not tied to specific servers. If one server becomes overloaded or fails, requests simply flow to other instances.

The practical implications are significant:

- Adding capacity means deploying more identical server instances
- Server failures do not lose user state or session data
- Load balancers can distribute traffic using simple algorithms
- Deployments can happen gradually without disrupting active users

### Database as Single Source of Truth

All application state resides in the PostgreSQL database. Sessions, user data, organization memberships, stores, products, and categories all live in tables that can be queried, backed up, and replicated using standard database tools.

This centralization simplifies reasoning about data consistency. There is one place to look for the current state of any entity. There is one place to implement constraints and validations at the data level.

As scale increases, database optimization becomes the primary focus: indexing strategies, query optimization, connection pooling, and eventually read replicas or sharding.

### Request Isolation

Each request is processed independently. One slow request does not block others. One request's failure does not cascade to affect unrelated operations.

This isolation is maintained throughout the stack. The web framework handles requests concurrently. Database connections are pooled and released quickly. Long-running operations are handled asynchronously when possible.

## Horizontal Scaling Strategy

### Adding Application Servers

When request volume exceeds what a single server can handle, the solution is straightforward: deploy additional server instances behind a load balancer.

```
                    Load Balancer
                         |
        +----------------+----------------+
        |                |                |
   Server A         Server B         Server C
        |                |                |
        +----------------+----------------+
                         |
                    Database
```

Each server runs identical code and connects to the same database. The load balancer distributes incoming requests across available servers using algorithms like round-robin or least-connections.

Scaling up means adding servers. Scaling down means removing them. This flexibility allows capacity to match demand, which is particularly valuable for workloads with variable traffic patterns.

### Connection Pooling

As server count increases, database connection management becomes critical. Each server maintains a pool of database connections that are reused across requests rather than opening new connections for each query.

Without pooling, N servers handling M concurrent requests would require N times M simultaneous database connections. With pooling, each server maintains a fixed pool size, dramatically reducing connection overhead.

The database itself has connection limits, so proper pooling is essential for scaling beyond a handful of servers.

### Read Replicas

For read-heavy workloads, database reads can be distributed across replica databases that maintain copies of the primary database. Write operations go to the primary, while read operations can go to replicas.

This pattern works particularly well for Cartova because:

- Product catalog browsing is read-heavy
- Store listings and category navigation are read-heavy
- Most customer-facing operations are reads
- Write operations (order placement, inventory updates) are less frequent

Read replicas can be added in different geographic regions to reduce latency for users worldwide.

### Session Store Optimization

While sessions are stored in the database for simplicity, high-scale deployments might benefit from a dedicated session store using an in-memory database. This would reduce load on the primary database for the frequent session lookup operations.

The application logic would not change significantly; only the session storage backend would differ.

## Multi-Tenancy at Scale

### Organization Isolation

Every data query in the system is scoped to an organization. This is not just a security feature; it is a scalability strategy.

Organization-scoped queries naturally partition data access patterns. One organization's heavy usage does not slow down queries for other organizations. Indexes can be optimized knowing that organization is always part of the query.

This design also enables future sharding strategies where different organizations could be stored on different database servers entirely.

### Resource Fairness

Large organizations should not monopolize system resources at the expense of smaller ones. Several mechanisms prevent this:

**Connection Limits**: Each organization's operations share the same connection pool, preventing any single tenant from exhausting database connections.

**Query Timeouts**: Long-running queries are terminated to prevent them from blocking resources indefinitely.

**Rate Limiting**: API endpoints can enforce per-organization rate limits to ensure fair access to system capacity.

### Data Growth Management

As organizations add more stores, products, and categories, their data footprint grows. The schema is designed to handle this:

**Efficient Queries**: Primary access patterns are indexed and optimized.

**Pagination**: List operations return paginated results rather than unbounded lists.

**Lazy Loading**: Related data is loaded on demand rather than always included.

## Performance Optimization Layers

### Application-Level Caching

Frequently accessed, rarely changed data can be cached in application memory:

- Configuration values that apply across requests
- Currency conversion rates that update daily
- Static reference data

This caching reduces database round-trips for data that does not change often.

### Query Optimization

Database queries are designed with performance in mind:

**Selective Fetching**: Only requested fields are retrieved rather than entire rows.

**Eager Loading**: Related data is loaded in single queries using joins rather than N additional queries.

**Index Utilization**: Queries are structured to use available indexes effectively.

### Response Optimization

API responses are optimized for efficient transmission:

**Compact Representations**: Responses include only necessary fields.

**Pagination**: Large lists are broken into pages to reduce response size.

**Compression**: HTTP compression reduces bandwidth for text-heavy responses.

## Reliability at Scale

### Graceful Degradation

When components experience problems, the system degrades gracefully rather than failing completely:

**Database Connection Issues**: Requests wait briefly for available connections rather than failing immediately.

**External Service Failures**: Email sending failures do not prevent order processing.

**Partial Outages**: If one server fails, others continue handling requests.

### Health Monitoring

The system exposes health information that infrastructure can use to manage traffic:

**Liveness Checks**: Is the server process running and responsive?

**Readiness Checks**: Can the server handle production traffic?

**Dependency Checks**: Are required external services available?

Load balancers use these checks to route traffic only to healthy instances.

### Recovery Strategies

When failures occur, recovery should be automatic when possible:

**Automatic Restarts**: Failed server processes are automatically restarted.

**Connection Recovery**: Database connections are re-established after temporary failures.

**State Reconstruction**: Session state is always recoverable from the database.

## Growth Stages

### Stage 1: Single Server

For early development and initial users, a single server running the application with a PostgreSQL database is sufficient. This is the simplest deployment and requires minimal operational overhead.

### Stage 2: Separated Database

As usage grows, the database moves to a dedicated server (or managed service). This isolates database resource usage from application processing and enables database-specific optimizations.

### Stage 3: Multiple Application Servers

When a single application server reaches capacity, multiple servers are deployed behind a load balancer. The stateless design makes this transition straightforward.

### Stage 4: Read Replicas

For read-heavy workloads, database read replicas reduce load on the primary database and can improve read latency in different regions.

### Stage 5: Specialized Services

At enterprise scale, certain functions might be extracted into specialized services: dedicated email processing, background job handling, or real-time notification delivery.

Each stage builds on the previous one. The core architecture remains stable; only the deployment topology changes.

## Monitoring and Capacity Planning

Scaling decisions should be data-driven. Key metrics to monitor:

**Request Latency**: How long do requests take? Are P99 latencies acceptable?

**Error Rates**: What percentage of requests fail? Are errors increasing?

**Resource Utilization**: CPU, memory, and connection usage on each component.

**Database Performance**: Query execution times, connection pool saturation, disk I/O.

**Traffic Patterns**: When do peaks occur? How quickly is usage growing?

These metrics inform decisions about when to scale, which components need attention, and whether optimizations are effective.

## Cost Efficiency

Scalability is not just about handling more load; it is about doing so economically:

**Right-Sizing**: Servers should be sized appropriately for actual load, not theoretical maximums.

**Auto-Scaling**: In cloud environments, server count can adjust automatically based on demand.

**Resource Efficiency**: The lightweight technology stack (small frameworks, efficient runtime) reduces per-request resource consumption.

**Database Optimization**: Query efficiency directly impacts database sizing requirements.

The goal is linear cost scaling: doubling capacity should roughly double costs, not quadruple them.

---

*Continue to [Multi-Tenancy Model](./multi-tenancy.md) for tenant isolation strategies.*
