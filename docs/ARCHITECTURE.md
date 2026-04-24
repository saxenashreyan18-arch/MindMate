# MindMate MVP - System Architecture

## Overview

MindMate MVP is built using a **microservices architecture** optimized for scalability, safety, and real-time interactions. The system is designed to be privacy-first, with crisis detection as a core responsibility rather than an afterthought.

## High-Level Architecture

```
┌──────────────────────────────────────────────────────────────┐
│ Client Layer (React + Vite)                                  │
│ - Chat UI with streaming                                      │
│ - Mood tracking                                               │
│ - Resources & helplines                                       │
└────────────────────────┬─────────────────────────────────────┘
                         │ HTTPS/WebSocket
┌────────────────────────▼─────────────────────────────────────┐
│ Reverse Proxy (Nginx)                                        │
│ - TLS termination                                             │
│ - Static asset serving                                        │
│ - Load balancing                                              │
└────────────────────────┬─────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
┌───────▼────────┐  ┌────▼──────────┐ ┌──▼──────────────┐
│ API Gateway    │  │ Safety Service│ │ Support Services│
│ (Node.js)      │  │ (Python/FastAPI)  │ (Future)       │
│ - REST API     │  │ - Risk Detection  │                │
│ - WebSocket    │  │ - Pre/Post Filter │                │
│ - Auth         │  │ - ML Classifier   │                │
│ - Orchestration│  │ - Keywords Match  │                │
│ - Context Mgmt │  │                   │                │
└────────┬───────┘  └───────┬──────────┘ └────────────────┘
         │                  │
         └──────────┬───────┘
                    │
    ┌───────────────┼───────────────┬─────────────┐
    │               │               │             │
┌───▼────────┐ ┌────▼─────┐ ┌──────▼──┐ ┌───────▼────┐
│PostgreSQL  │ │  Redis   │ │Claude   │ │ Helplines  │
│ - Users    │ │ - Context│ │API      │ │ (Static DB)│
│ - Messages │ │ - Cache  │ │(Ext.)   │ │            │
│ - Moods    │ │ - Sessions││         │ │            │
│ - Risk     │ │          │ │         │ │            │
│   Events   │ │          │ │         │ │            │
└────────────┘ └──────────┘ └─────────┘ └────────────┘
```

## Component Details

### 1. **Frontend (React + Vite)**

- **Technology**: React 18, Vite, Tailwind CSS, Zustand
- **Responsibilities**:
  - Real-time chat UI
  - Mood tracking dashboard
  - Resource hub with helplines
  - User authentication (guest mode)
- **Key Features**:
  - WebSocket streaming for token-by-token responses
  - Calming, accessible design (WCAG 2.1)
  - Multi-language support (i18n)
  - Client-side encryption for journals (future)

### 2. **API Gateway (Node.js + Express)**

- **Port**: 3000
- **Responsibilities**:
  - REST API endpoints
  - WebSocket management
  - Authentication (JWT, OAuth2)
  - Rate limiting & validation
  - Error handling & logging
  - Session context management
- **Services**:
  - `authService` - Guest/user authentication
  - `chatService` - Message routing
  - `contextManager` - Conversation history in Redis
  - `orchestrator` - Claude AI integration

### 3. **Safety Service (Python + FastAPI)**

- **Port**: 8001
- **Responsibilities**:
  - Pre-scan: Keyword + ML risk detection
  - Post-filter: AI response validation
  - Crisis escalation logic
- **Models**:
  - Rule-based keyword matching (< 10ms)
  - HuggingFace BERT classifier (< 200ms)
- **Output**: Risk levels (high/medium/low/none)

### 4. **PostgreSQL Database**

- **Port**: 5432
- **Tables**:
  - `users` - User profiles, preferences
  - `sessions` - Chat sessions, risk levels
  - `messages` - Encrypted chat history
  - `mood_entries` - Encrypted mood logs
  - `risk_events` - Crisis detection audit trail
  - `consents` - DPDP-compliant permissions
  - `helplines` - Geo-aware crisis resources
  - `audit_log` - System audit trail
  - `analytics_events` - Anonymized usage metrics
- **Security**:
  - Column-level encryption for sensitive data
  - Parameterized queries (SQL injection prevention)
  - Row-level security via RBAC

### 5. **Redis Cache**

- **Port**: 6379
- **Uses**:
  - Session context (TTL: 30 min)
  - Conversation history (last 10 messages)
  - Rate limiting buckets
  - Real-time metrics
- **Commands**: SET, GET, SETEX, DEL, INCR

---

## Request/Response Flows

### Chat Flow (Normal)

```
1. User types message
   ↓
2. Client sends via WebSocket (JWT auth)
   ↓
3. API Gateway validates & rate limits
   ↓
4. Safety Service pre-scan (keywords + ML)
   ↓
5. If risk detected → escalation protocol
   ↓
6. Orchestrator builds prompt (history + context)
   ↓
7. Claude API generates response (streaming)
   ↓
8. Safety Service post-filter
   ↓
9. Stream tokens back to client (WebSocket)
   ↓
10. Save encrypted messages to DB
   ↓
11. Log anonymized analytics
```

### Crisis Flow (High Risk)

```
Same as above, with:
- Temperature lowered to 0.2 (controlled output)
- De-escalation script template injected
- Helplines auto-suggested in UI
- Counselor alert triggered (if consented)
- Risk event logged with escalated=true
```

---

## Data Security

### Encryption

- **At Rest**: AES-256-GCM (application layer)
- **In Transit**: TLS 1.3 (HTTPS/WSS)
- **Key Derivation**: PBKDF2 (100,000 iterations, SHA-256)

### Access Control

- **Authentication**: JWT tokens, 24h expiry
- **Authorization**: Role-based (guest, registered, admin)
- **Rate Limiting**: 100 req/min per IP, 10 auth attempts/hour
- **Input Validation**: Joi schemas on all endpoints

### Audit Trail

- All risk events logged with timestamps
- User data access tracked
- Soft deletes for DPDP compliance

---

## Scaling Strategy

### Horizontal Scaling

- **API Gateway**: Multiple instances behind Nginx load balancer
- **Safety Service**: Independent Python instances (stateless)
- **Frontend**: Static assets served from CDN

### Vertical Scaling

- **PostgreSQL**: Connection pooling (max 20)
- **Redis**: Single instance, persistent snapshots
- **Docker Compose** → **Kubernetes** (future)

### Caching

- Redis session context (30-min TTL)
- Nginx reverse proxy caching
- Client-side browser cache

---

## Monitoring & Observability

### Metrics

- Request count, latency (p50/p95/p99)
- Risk event frequency
- Active sessions
- Error rates by endpoint

### Logs

- Structured JSON logs to stdout
- Request ID tracing across services
- Security events (auth failures, rate limits)

### Health Checks

- Database connectivity
- Redis availability
- Claude API reachability
- Service readiness (K8s)

---

## Future Enhancements

1. **Vector DB** (FAISS/Milvus) - RAG for knowledge grounding
2. **Wearable Integration** - HRV, sleep tracking
3. **Voice Interface** - Web Speech API + emotion detection
4. **Federated Learning** - On-device personalization
5. **Counselor Dashboard** - Aggregate, anonymized insights
6. **WhatsApp/Telegram** - Bot integration
7. **Offline Mode** - Service workers for journal access
8. **Predictive Alerts** - Early warning system for crises

---

## Deployment Targets

- **Development**: Docker Compose (local)
- **Staging**: Docker Compose (cloud VM)
- **Production**: Kubernetes (EKS/GKE/AKS)
- **IaC**: Terraform (AWS/GCP)

See [DEPLOYMENT.md](DEPLOYMENT.md) for details.
