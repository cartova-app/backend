# Data Flow and Request Lifecycle

> How requests travel through the system from client to database and back.

## The Journey of a Request

When a user interacts with Cartova, their action triggers a request that flows through multiple layers before returning a response. Understanding this flow is essential for reasoning about where logic lives, where errors might occur, and how to optimize performance.

## Request Entry

Every request begins at the network boundary. The client application (web browser, mobile app, or API consumer) sends an HTTP request to the server. This request carries several pieces of information:

- The intended action (create, read, update, delete)
- The target resource (which store, which product)
- Authentication credentials (session cookie or bearer token)
- Any data needed for the operation (new product details, search filters)

The server receives this raw HTTP request and begins processing it through a series of stages.

## Stage 1: Origin Verification

Before processing any request, the system verifies the request origin. This prevents unauthorized websites or applications from making requests on behalf of users. The server maintains a list of trusted origins and rejects requests from unknown sources.

This verification happens before any business logic executes, providing a first line of defense against cross-site attacks.

## Stage 2: Request Logging

Every request is logged with relevant metadata: the time, the requested path, the HTTP method, and a unique identifier. This creates an audit trail useful for debugging, performance analysis, and security investigations.

The logging happens early in the pipeline so that even failed requests are recorded for analysis.

## Stage 3: Session Resolution

The system examines the request for authentication information. This might be a session cookie set during login or a bearer token provided in the request headers.

If authentication information is present, the system validates it against the session store in the database. Valid sessions are resolved to:

- The authenticated user's identity
- The user's currently active organization (workspace)
- The user's role within that organization (owner, admin, or member)

This context is attached to the request and made available to all subsequent processing stages.

If no authentication is present, the request proceeds as unauthenticated, which limits which operations are available.

## Stage 4: Authorization Checks

Protected routes verify that the request has appropriate authorization. This happens in multiple layers:

**Authentication Check**: Is there a valid user session? Routes that require a logged-in user reject unauthenticated requests at this point.

**Organization Check**: Is there an active organization context? Most operations require the user to be working within a specific organization.

**Role Check**: Does the user have sufficient permissions? Some operations (like deleting resources) may be restricted to owners or administrators.

**Resource Access Check**: Does the organization own the requested resource? A user cannot access stores or products belonging to other organizations.

Each check acts as a gate. If any check fails, the request is rejected with an appropriate error before reaching the business logic.

## Stage 5: Input Validation

Before processing the request payload, the system validates all input data:

**URL Parameters**: Resource identifiers (store ID, product ID) are validated as proper UUIDs.

**Query Parameters**: Search terms, pagination values, and filters are validated for correct types and ranges.

**Request Body**: For creation and update operations, the submitted data is validated against a schema that defines required fields, data types, and constraints.

Invalid input is rejected with detailed error messages explaining what was wrong and how to fix it. Valid input is transformed into a structured format that the business logic can trust.

This validation boundary is critical: once data passes validation, downstream code can assume it is correct without additional checks.

## Stage 6: Business Logic Execution

With authentication verified, authorization confirmed, and input validated, the request reaches the business logic layer. This layer is responsible for:

**Orchestration**: Coordinating multiple operations that need to happen together.

**Business Rules**: Enforcing domain-specific rules (a store must have unique domain, prices cannot be negative).

**Data Transformation**: Converting between API representations and internal data structures.

**External Integrations**: Communicating with external services when needed (email sending, AI processing).

The business logic layer does not concern itself with HTTP details, authentication mechanisms, or input parsing. It receives trusted data and performs operations against the domain model.

## Stage 7: Database Operations

Most requests ultimately need to read from or write to the database. The system uses an Object-Relational Mapping layer that provides:

**Query Building**: Constructing database queries from high-level operations.

**Type Safety**: Ensuring that queries and results match expected data structures.

**Relation Handling**: Loading related data (a product with its categories) in efficient queries.

**Transaction Management**: Grouping multiple operations that must succeed or fail together.

Database operations are always scoped to the user's organization, ensuring complete isolation between tenants.

## Stage 8: Response Formation

After the business logic completes, the result is formatted into an HTTP response:

**Success Responses**: Contain the requested or modified data in a consistent JSON format.

**Error Responses**: Contain error details including a message, status code, and sometimes additional context.

**Paginated Responses**: Include metadata about total results, current page, and navigation information.

The response is serialized to JSON and returned to the client with appropriate HTTP status codes and headers.

## Error Handling Throughout

Errors can occur at any stage of this pipeline. The system handles them with a consistent strategy:

**Expected Errors**: Validation failures, not found conditions, and permission denials are communicated with appropriate HTTP status codes and helpful messages.

**Unexpected Errors**: Internal failures are logged with full context for debugging but exposed to clients only as generic "server error" messages to avoid leaking implementation details.

**Early Termination**: Errors stop request processing immediately. If authentication fails, the system does not attempt authorization. If validation fails, business logic never executes.

## The Complete Picture

Visualizing the complete flow:

```
Client Request
      |
      v
Origin Verification -----> Reject if untrusted origin
      |
      v
Request Logging (always)
      |
      v
Session Resolution -------> Attach user/org context if authenticated
      |
      v
Authorization Checks -----> Reject if unauthorized
      |
      v
Input Validation ---------> Reject if invalid
      |
      v
Business Logic ------------> Apply domain rules
      |
      v
Database Operations -------> Read/write data
      |
      v
Response Formation
      |
      v
Client Response
```

Each stage has a single responsibility and clearly defined inputs and outputs. This separation makes the system easier to reason about, test, and modify.

## Performance Considerations

Understanding the request lifecycle reveals optimization opportunities:

**Early Rejection**: Invalid requests are rejected as early as possible, minimizing wasted computation.

**Parallel Independence**: Some stages could theoretically run in parallel if they do not depend on each other's results.

**Caching Opportunities**: Session data and frequently accessed resources can be cached to avoid repeated database queries.

**Connection Reuse**: Database and external service connections are pooled to avoid connection establishment overhead.

The layered architecture ensures that performance work in one layer benefits all requests without requiring changes elsewhere.

## Observability

The request lifecycle provides natural points for observability:

**Timing**: Measure duration at each stage to identify bottlenecks.

**Counting**: Track success and failure rates at each check point.

**Tracing**: Correlate logs across stages using the request identifier.

This observability infrastructure is essential for maintaining and improving the system in production.

---

*Continue to [Scalability Patterns](./scalability.md) for growth strategies.*
