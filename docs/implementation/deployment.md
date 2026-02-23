# Deployment Infrastructure

> How the Cartova platform is deployed and operated in production.

## Overview

Cartova runs on a self-managed Virtual Private Server (VPS) using Dokploy as the deployment platform. All services run as Docker containers on a shared network, with Let's Encrypt providing SSL certificates for secure HTTPS connections.

## Infrastructure Summary

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Hosting** | VPS | Single server hosting all services |
| **Orchestration** | Dokploy | Container deployment and management |
| **Containerization** | Docker | Service isolation and reproducibility |
| **Networking** | Docker Network | Inter-service communication |
| **SSL/TLS** | Let's Encrypt | Automated certificate management |
| **Domain** | name.com | DNS provider for cartova.dev |
| **Email** | Resend | Transactional email delivery |
| **AI** | Ollama (gemma3) | Self-hosted language model |
| **Documentation** | BookStack | Internal project documentation |

## Domain Structure

The platform uses the `cartova.dev` domain with subdomains for different services:

| Subdomain | Service | Description |
|-----------|---------|-------------|
| `cartova.dev` | Landing Page | Marketing site and public information |
| `app.cartova.dev` | Web Application | Main user-facing dashboard |
| `api.cartova.dev` | Backend API | Hono API serving app and integrations |
| `docs.cartova.dev` | BookStack | Internal documentation wiki |

All subdomains terminate SSL at the reverse proxy level, with Let's Encrypt certificates automatically renewed before expiration.

## Container Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                              VPS                                     │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │                         Dokploy                                │  │
│  │  ┌─────────────────────────────────────────────────────────┐  │  │
│  │  │                    Docker Network                        │  │  │
│  │  │                                                          │  │  │
│  │  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │  │  │
│  │  │  │   Traefik    │  │  PostgreSQL  │  │    Ollama    │   │  │  │
│  │  │  │   (Proxy)    │  │  (Database)  │  │   (gemma3)   │   │  │  │
│  │  │  └──────────────┘  └──────────────┘  └──────────────┘   │  │  │
│  │  │         │                 │                 │            │  │  │
│  │  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │  │  │
│  │  │  │   Backend    │  │   Frontend   │  │   Landing    │   │  │  │
│  │  │  │    (API)     │  │    (App)     │  │    Page      │   │  │  │
│  │  │  └──────────────┘  └──────────────┘  └──────────────┘   │  │  │
│  │  │                                                          │  │  │
│  │  │  ┌──────────────┐                                        │  │  │
│  │  │  │  BookStack   │                                        │  │  │
│  │  │  │   (Docs)     │                                        │  │  │
│  │  │  └──────────────┘                                        │  │  │
│  │  │                                                          │  │  │
│  │  └─────────────────────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────────────┘  │
│                                                                      │
│                         Let's Encrypt                                │
│                    (Certificate Management)                          │
└─────────────────────────────────────────────────────────────────────┘
```

## Docker Network

All containers run on the same Docker network, enabling:

- **Service Discovery**: Containers reference each other by container name
- **Internal Communication**: Traffic between services stays within the network
- **Isolation**: External access only through the reverse proxy
- **Simplified Configuration**: No need to expose ports to the host

### Inter-Service Communication

| From | To | Purpose |
|------|-----|---------|
| Backend | PostgreSQL | Database queries |
| Backend | Ollama | AI model inference |
| Frontend | Backend | API requests (via proxy) |
| Proxy | All services | Route external traffic |

Internal traffic uses container names as hostnames. For example, the backend connects to PostgreSQL using `postgres:5432` rather than an external IP address.

## Service Details

### Reverse Proxy (Traefik)

The reverse proxy handles:

- **SSL Termination**: HTTPS connections terminate at the proxy
- **Certificate Management**: Automatic Let's Encrypt renewal
- **Routing**: Directs traffic to appropriate containers based on subdomain
- **Load Balancing**: Distributes requests if multiple instances exist

Traffic flow:
```
Client Request (HTTPS)
        │
        ▼
   Let's Encrypt
   Certificate
        │
        ▼
   Traefik Proxy
        │
        ├──── cartova.dev ────────> Landing Container
        │
        ├──── app.cartova.dev ────> Frontend Container
        │
        ├──── api.cartova.dev ────> Backend Container
        │
        └──── docs.cartova.dev ───> BookStack Container
```

### PostgreSQL Database

The database runs as a Docker container with:

- **Persistent Volume**: Data survives container restarts
- **Internal Access Only**: Not exposed to public internet
- **Automatic Backups**: Scheduled database dumps

Connection from the backend uses the container network:
```
DATABASE_URL=postgresql://user:password@postgres:5432/cartova
```

### Backend API

The Hono backend runs as a Node.js container:

- **Port**: Listens on internal port 3000
- **Environment**: Production configuration via environment variables
- **Stateless**: Can be restarted without losing state
- **Health Check**: Exposes `/health` endpoint for container orchestration

### Frontend Application

The web application container:

- **Build**: Static assets built during container creation
- **Serving**: Nginx or Node.js serves the built application
- **Routing**: Client-side routing handled by the frontend

### Ollama (Self-Hosted AI)

The AI model server:

- **Model**: gemma3 loaded and ready for inference
- **Memory**: Requires sufficient RAM for model loading
- **GPU**: Can utilize GPU if available for faster inference
- **API**: Exposes OpenAI-compatible API internally

The backend communicates with Ollama using the internal network:
```
OLLAMA_HOST=http://ollama:11434
```

Benefits of self-hosting:
- No external API costs for AI features
- Data stays within the infrastructure
- No rate limits from external providers
- Full control over model selection and updates

### BookStack (Documentation)

Internal documentation wiki:

- **Purpose**: Project documentation, runbooks, architecture decisions
- **Access**: Password-protected, team access only
- **Database**: Uses a MariaDB instance (separate database)

## External Services

### Resend (Email)

Transactional emails are sent through Resend:

- **API-Based**: No SMTP server to manage
- **Deliverability**: High inbox placement rates
- **Analytics**: Email delivery tracking and metrics
- **Templates**: React Email templates rendered server-side

Configuration:
```
RESEND_API_KEY=re_xxxxxxxxxxxx
SENDER_EMAIL_ADDRESS=noreply@cartova.dev
```

Email types sent:
- Password reset requests
- Organization invitations
- Account verification (when enabled)

### name.com (DNS)

Domain management through name.com:

- **A Records**: Point subdomains to VPS IP address
- **MX Records**: Configured for email (if receiving mail)
- **TXT Records**: SPF, DKIM, DMARC for email authentication

DNS configuration:
```
cartova.dev.        A     <VPS_IP>
app.cartova.dev.    A     <VPS_IP>
api.cartova.dev.    A     <VPS_IP>
docs.cartova.dev.   A     <VPS_IP>
```

## Deployment Process

### Dokploy Workflow

Dokploy manages deployments through:

1. **Source Connection**: Linked to Git repository
2. **Build Trigger**: Push to main branch or manual trigger
3. **Container Build**: Docker image built from repository
4. **Health Check**: New container verified before traffic switch
5. **Traffic Switch**: Proxy updated to route to new container
6. **Cleanup**: Old container removed after successful deployment

### Zero-Downtime Deployments

The deployment process ensures continuous availability:

1. New container starts alongside existing one
2. Health checks verify new container is ready
3. Proxy routes new requests to new container
4. Existing container continues serving in-flight requests
5. After drain period, old container stops

### Rollback Strategy

If a deployment fails:

1. Dokploy detects health check failures
2. Traffic remains on previous container
3. Failed container is stopped and removed
4. Alert notification sent (if configured)

Manual rollback is also possible through the Dokploy interface.

## Environment Configuration

Each service receives configuration through environment variables:

### Secrets Management

Sensitive values are managed through Dokploy:

- Environment variables stored encrypted
- Not committed to version control
- Accessible only to the deployment system
- Rotatable without code changes

## Monitoring and Observability

### Health Endpoints

Each service exposes health information:

| Service | Endpoint | Response |
|---------|----------|----------|
| Backend | `/health` | `{"status": "healthy"}` |
| PostgreSQL | Connection test | Query execution |
| Ollama | `/api/tags` | Model availability |

### Logging

Container logs are collected by Docker:

- **Access Logs**: HTTP requests to each service
- **Application Logs**: Errors, warnings, and info messages
- **System Logs**: Container events and health checks

Log viewing through Dokploy dashboard or Docker CLI.

### Resource Monitoring

Dokploy provides visibility into:

- CPU utilization per container
- Memory usage and limits
- Network traffic
- Disk usage for volumes

## Security Considerations

### Network Security

- External access only through HTTPS (port 443)
- Internal services not directly accessible from internet
- Docker network isolation between projects

### SSL/TLS

- Automatic certificate renewal via Let's Encrypt
- TLS 1.2+ enforced at proxy level
- HTTP automatically redirects to HTTPS

### Access Control

- Dokploy dashboard protected by authentication
- BookStack requires user authentication
- API endpoints protected by session/token authentication

### Database Security

- PostgreSQL not exposed to public internet
- Strong password for database user
- Separate databases for different services

## Scaling Considerations

### Current Architecture Limitations

The single-VPS setup has natural limits:

- **Vertical Scaling**: Can increase VPS resources (CPU, RAM)
- **Database**: Single PostgreSQL instance
- **AI Model**: One Ollama instance with loaded model

### Future Scaling Options

When the single server reaches capacity:

1. **Dedicated Database Server**: Move PostgreSQL to managed service
2. **Multiple API Instances**: Add backend containers behind load balancer
3. **CDN for Static Assets**: Offload frontend serving to CDN
4. **Dedicated AI Server**: Separate machine with GPU for Ollama

The stateless backend design allows horizontal scaling without code changes.

## Disaster Recovery

### Backups

- **Database**: Scheduled PostgreSQL dumps to external storage
- **Configuration**: Environment variables documented securely
- **Code**: Version controlled in Git repository

### Recovery Procedure

1. Provision new VPS with Dokploy
2. Configure DNS to point to new server
3. Deploy containers from Git repository
4. Restore database from backup
5. Verify all services operational

### Recovery Time Objective

With prepared backups and documented procedures:

- New server provisioning: ~10 minutes
- Container deployment: ~5 minutes
- Database restoration: Depends on data size
- DNS propagation: Up to 1 hour (can be faster with low TTL)

### Self-Hosted Savings

By self-hosting these components:

- **AI**: No per-request charges for AI features
- **Documentation**: No SaaS documentation tool subscription
- **Orchestration**: No managed Kubernetes/container platform fees

---

*Return to [Architecture Overview](../architecture.md) for system design context.*
