# Multi-Tenancy Model

> How Cartova isolates and manages multiple organizations within a single deployment.

## What is Multi-Tenancy

Multi-tenancy is an architecture where a single instance of software serves multiple customers (tenants). Each tenant's data and operations are isolated from others, but they share the same infrastructure, codebase, and database.

Cartova uses organization-based multi-tenancy: each organization is a tenant that can have multiple users, stores, and products, all completely separate from other organizations.

## Why Multi-Tenancy Matters

### Operational Efficiency

Running a single deployment that serves all customers is dramatically simpler than managing separate installations for each customer:

- One codebase to maintain and update
- One database to back up and monitor
- One infrastructure to secure and scale
- Updates reach all customers simultaneously

### Resource Efficiency

Shared infrastructure means better resource utilization:

- Server capacity is shared across all tenants
- Database resources are pooled rather than allocated per-tenant
- Operational staff supports all customers from one system

### Consistent Experience

All customers receive the same software version with the same features:

- No version fragmentation across installations
- Bug fixes benefit everyone simultaneously
- New features roll out uniformly

## Cartova's Tenancy Model

### The Organization as Tenant

In Cartova, the tenant boundary is the organization. An organization represents a business entity that:

- Has one or more member users
- Owns one or more stores
- Controls all products and categories within those stores
- Manages its own team and permissions

Users can belong to multiple organizations, switching between them as needed. This supports consultants, agencies, or individuals who manage multiple business entities.

### Data Isolation Approach

Cartova uses application-level isolation rather than database-level isolation. All tenants share the same database tables, but every query includes the organization identifier as a filter.

This approach has trade-offs:

**Advantages of Shared Tables**:
- Simpler database management (one schema, one backup)
- Easier cross-tenant analytics if needed (with proper authorization)
- Lower operational overhead
- More efficient connection pooling

**Considerations**:
- Application must correctly scope every query
- Careful attention to prevent data leakage
- Performance optimization must consider all tenants together

### The Isolation Contract

The system maintains a strict isolation contract:

1. **No Cross-Organization Data Access**: A user can only access data belonging to their active organization.

2. **Query Scoping**: Every database query that returns tenant data includes the organization filter.

3. **Resource Ownership**: Resources (stores, products, categories) are owned by exactly one organization.

4. **Action Authorization**: All actions are authorized against the user's role within the organization.

This contract is enforced at multiple levels, not just at API endpoints. Even internal service functions require organization context to operate.

## Tenant Context Flow

### Establishing Context

When a user authenticates, they may have access to multiple organizations. The session tracks which organization is currently active. This active organization context determines what data the user can access and what actions they can perform.

### Context Propagation

The organization context flows through the entire request lifecycle:

1. Session resolution extracts the active organization from the session
2. Authorization middleware verifies the user is a member of that organization
3. Route handlers receive the organization context
4. Service functions require organization context as a parameter
5. Database queries filter by organization

At no point can a request operate without an organization context (for protected routes). This eliminates an entire class of bugs where queries might accidentally return cross-tenant data.

### Context Switching

Users can switch their active organization through the application interface. This operation:

1. Verifies the user is a member of the target organization
2. Updates the session with the new active organization
3. Subsequent requests operate in the new organizational context

The switch is immediate and affects only that user's session. Other sessions (including the same user on other devices) retain their own context.

## User Roles Within Organizations

### Role Hierarchy

Each organization membership includes a role that determines what the user can do within that organization:

**Owner**: Full control over the organization, including:
- Managing organization settings
- Inviting and removing members
- Changing member roles
- Deleting the organization
- All store and product operations

**Admin**: Operational control, including:
- Managing stores and products
- Inviting new members (not removing or promoting)
- All standard operations

**Member**: Standard access, including:
- Viewing stores and products
- Creating and editing products
- Managing categories

### Role Enforcement

Role checks happen at the authorization layer, before business logic executes. This ensures that even if business logic is called incorrectly, unauthorized actions cannot complete.

Different operations require different minimum roles:
- Viewing data: Any role
- Creating/editing resources: Any role
- Deleting resources: Admin or Owner
- Managing members: Owner only

## Tenant Lifecycle

### Creation

When a user creates an organization, several things happen:
1. A new organization record is created
2. The creating user becomes the owner of that organization
3. The user's session is updated to use the new organization as active
4. An empty workspace is ready for stores and products

### Growth

Organizations grow by:
- Adding stores to manage different business lines or brands
- Adding products and categories to those stores
- Inviting team members to collaborate

Each addition associates the new resource with the organization, maintaining the isolation boundary.

### Invitation Flow

When an organization owner invites a new member:
1. An invitation record is created with the invitee's email
2. An invitation email is sent with a secure link
3. The invitee clicks the link and either signs up or signs in
4. Upon accepting, they become a member of the organization
5. They can now switch to that organization and access its data

### Departure

When a user leaves an organization (or is removed):
1. Their membership record is deleted
2. They can no longer switch to that organization
3. Resources they created remain with the organization
4. Their access is immediately revoked

### Dissolution

If an organization is deleted:
1. All stores within it are deleted
2. All products and categories within those stores are deleted
3. All memberships are deleted
4. All invitations are cancelled
5. The organization record is removed

Cascade deletions ensure no orphaned resources remain.

## Security Implications

### Defense in Depth

Multi-tenant security is implemented at multiple levels:

**Authentication**: Only authenticated users can access protected resources.

**Authorization**: Users can only access organizations they are members of.

**Query Scoping**: Even if authorization were bypassed, queries only return same-organization data.

**Input Validation**: Resource identifiers are validated as proper UUIDs, preventing injection attacks.

This layered approach means that a failure in one layer does not necessarily lead to a security breach.

### Audit Considerations

For organizations with compliance requirements:
- All authentication events can be logged
- Data access can be attributed to specific users
- Organization membership changes are tracked
- Each request can be traced to a session and user

### Data Residency

In the current architecture, all organizations share the same database in the same region. For organizations with data residency requirements, the architecture could evolve to:
- Separate databases per region
- Organization-to-database routing at the application layer
- Metadata that tracks where each organization's data resides

## Operational Considerations

### Monitoring Per-Tenant

While resources are shared, it is useful to monitor usage patterns per organization:
- Which organizations generate the most traffic?
- Which organizations have the most data?
- Are any organizations exhibiting unusual patterns?

This information helps with capacity planning and identifying potential issues.

### Fair Resource Allocation

Without controls, a single organization could monopolize system resources. Strategies to ensure fairness:

**Rate Limiting**: Per-organization limits on API requests prevent any single tenant from overwhelming the system.

**Query Timeouts**: Long-running queries are terminated to prevent blocking shared resources.

**Resource Quotas**: Organizations might have limits on stores, products, or storage usage.

### Tenant-Specific Issues

When issues are reported, the first question is often: which organization is affected? The multi-tenant design means that:
- Logs can be filtered by organization
- Issues might affect one organization but not others
- Fixes can sometimes be tested against specific tenant data

## Evolution Paths

### Increased Isolation

If certain organizations require stronger isolation, the architecture can evolve:

**Dedicated Databases**: High-value customers could have their own database with the same schema.

**Dedicated Compute**: Critical tenants could have dedicated server instances.

**Complete Separation**: At the extreme, an organization could have a completely separate deployment.

Each evolution increases operational complexity but may be necessary for enterprise customers.

### Federation

Organizations might eventually span multiple deployments:
- Regional deployments with shared identity
- Partner organizations with limited data sharing
- Enterprise customers with on-premises components

The current model provides a foundation for these evolutions without requiring immediate implementation.

---

*Return to [Architecture Overview](../architecture.md) for system design context.*
