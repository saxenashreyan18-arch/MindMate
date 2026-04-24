# MindMate — AI Bot for Youth Psychology Support
## Complete Project Documentation

---

## 1. System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                              │
│  React.js Web App  │  Flutter Mobile  │  WhatsApp Bot (future)  │
└──────────────┬──────────────────────────────────────────────────┘
               │ HTTPS / WebSocket (TLS 1.3)
┌──────────────▼──────────────────────────────────────────────────┐
│                      API GATEWAY (Kong/Nginx)                    │
│   Auth (JWT/OAuth2) │ Rate Limiting │ Request Validation         │
└──────┬──────┬──────┬────────┬──────────┬──────────┬────────────┘
       │      │      │        │          │          │
  ┌────▼──┐ ┌─▼───┐ ┌▼──────┐ ┌────────▼┐ ┌───────▼┐ ┌────────▼┐
  │Convo  │ │Safety│ │ RAG   │ │Journal  │ │ Mood   │ │Resource │
  │Orch.  │ │& Risk│ │Service│ │Service  │ │Tracker │ │Service  │
  │(Node) │ │(Py)  │ │(Py)   │ │(Node)   │ │(Node)  │ │(Node)   │
  └────┬──┘ └─┬───┘ └┬──────┘ └────┬────┘ └───┬────┘ └─────────┘
       │      │      │             │           │
┌──────▼──────▼──────▼─────────────▼───────────▼─────────────────┐
│                         DATA LAYER                               │
│  PostgreSQL   │  MongoDB    │  FAISS/pgvector  │  Redis Cache   │
│  (users,      │  (journals, │  (embeddings     │  (sessions,    │
│  sessions,    │  logs)      │  for RAG)        │  rate limits)  │
│  mood data)   │             │                  │                │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Complete Folder Structure

```
mindmate/
├── 📁 frontend/                        # React.js Web Application
│   ├── public/
│   │   ├── index.html
│   │   ├── manifest.json
│   │   └── icons/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Chat/
│   │   │   │   ├── ChatContainer.jsx
│   │   │   │   ├── Message.jsx
│   │   │   │   ├── InputBar.jsx
│   │   │   │   └── RiskBanner.jsx
│   │   │   ├── Mood/
│   │   │   │   ├── MoodLogger.jsx
│   │   │   │   ├── MoodChart.jsx
│   │   │   │   └── MoodHistory.jsx
│   │   │   ├── Journal/
│   │   │   │   ├── JournalEditor.jsx
│   │   │   │   ├── JournalEntry.jsx
│   │   │   │   └── JournalList.jsx
│   │   │   ├── Exercises/
│   │   │   │   ├── ExerciseCard.jsx
│   │   │   │   └── ExercisePlayer.jsx
│   │   │   ├── Resources/
│   │   │   │   ├── HelplineCard.jsx
│   │   │   │   └── ResourceHub.jsx
│   │   │   └── Layout/
│   │   │       ├── Navbar.jsx
│   │   │       ├── Sidebar.jsx
│   │   │       └── MobileNav.jsx
│   │   ├── hooks/
│   │   │   ├── useChat.js
│   │   │   ├── useWebSocket.js
│   │   │   ├── useMood.js
│   │   │   └── useEncryption.js
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── crypto.js          # AES-256-GCM encryption
│   │   │   └── analytics.js
│   │   ├── store/                 # Zustand state management
│   │   │   ├── chatStore.js
│   │   │   ├── userStore.js
│   │   │   └── moodStore.js
│   │   ├── i18n/
│   │   │   ├── en.json
│   │   │   └── hi.json
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
│
├── 📁 backend/
│   ├── 📁 api-gateway/             # Express.js API Gateway
│   │   ├── src/
│   │   │   ├── middleware/
│   │   │   │   ├── auth.js        # JWT verification
│   │   │   │   ├── rateLimit.js   # Express-rate-limit
│   │   │   │   ├── validate.js    # Joi/Zod validation
│   │   │   │   └── sanitize.js    # XSS/injection prevention
│   │   │   ├── routes/
│   │   │   │   ├── auth.routes.js
│   │   │   │   ├── chat.routes.js
│   │   │   │   ├── mood.routes.js
│   │   │   │   ├── journal.routes.js
│   │   │   │   └── resource.routes.js
│   │   │   ├── ws/
│   │   │   │   └── chatSocket.js  # WebSocket handler
│   │   │   └── index.js
│   │   ├── .env.example
│   │   └── package.json
│   │
│   ├── 📁 conversation-service/    # Node.js + Express
│   │   ├── src/
│   │   │   ├── orchestrator.js    # Prompt engineering + context mgmt
│   │   │   ├── promptBuilder.js   # System prompt construction
│   │   │   ├── contextManager.js  # Session history management
│   │   │   └── llmClient.js       # OpenAI/Anthropic API client
│   │   └── package.json
│   │
│   ├── 📁 safety-service/          # Python FastAPI
│   │   ├── app/
│   │   │   ├── main.py
│   │   │   ├── classifier.py      # HuggingFace risk classifier
│   │   │   ├── keywords.py        # Rule-based keyword detection
│   │   │   ├── escalation.py      # Crisis escalation logic
│   │   │   └── models/
│   │   │       └── risk_model/    # Fine-tuned BERT model
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   │
│   ├── 📁 rag-service/             # Python FastAPI
│   │   ├── app/
│   │   │   ├── main.py
│   │   │   ├── embeddings.py      # Sentence-transformers
│   │   │   ├── retriever.py       # FAISS vector search
│   │   │   ├── ingestion.py       # Knowledge base loader
│   │   │   └── knowledge_base/    # Curated wellness content
│   │   │       ├── cbt_techniques.json
│   │   │       ├── helplines.json
│   │   │       └── wellness_articles.json
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   │
│   ├── 📁 journal-service/         # Node.js
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   ├── encryption.js      # AES-256-GCM server-side
│   │   │   └── journalController.js
│   │   └── package.json
│   │
│   ├── 📁 mood-service/            # Node.js
│   │   ├── src/
│   │   │   ├── moodController.js
│   │   │   ├── analytics.js       # Trend analysis
│   │   │   └── visualizer.js      # Chart data generation
│   │   └── package.json
│   │
│   └── 📁 resource-service/        # Node.js
│       ├── src/
│       │   ├── geoLocation.js     # Region detection
│       │   ├── helplineService.js # Geo-aware helplines
│       │   └── contentService.js  # Articles + resources
│       └── package.json
│
├── 📁 infrastructure/
│   ├── 📁 docker/
│   │   ├── docker-compose.yml
│   │   ├── docker-compose.prod.yml
│   │   └── Dockerfiles for each service
│   ├── 📁 k8s/
│   │   ├── namespace.yaml
│   │   ├── deployments/
│   │   │   ├── frontend.yaml
│   │   │   ├── api-gateway.yaml
│   │   │   ├── conversation-service.yaml
│   │   │   ├── safety-service.yaml
│   │   │   └── rag-service.yaml
│   │   ├── services/
│   │   ├── ingress.yaml
│   │   └── hpa.yaml               # Horizontal Pod Autoscaler
│   ├── 📁 terraform/
│   │   ├── main.tf                # AWS/GCP infrastructure
│   │   ├── variables.tf
│   │   └── outputs.tf
│   └── 📁 monitoring/
│       ├── prometheus.yml
│       ├── grafana-dashboard.json
│       └── alert-rules.yml
│
├── 📁 .github/
│   └── workflows/
│       ├── ci.yml                 # Test + lint on PR
│       └── deploy.yml             # Auto-deploy on main merge
│
└── README.md
```

---

## 3. Database Schema (PostgreSQL)

```sql
-- Users
CREATE TABLE users (
  user_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       VARCHAR(255) UNIQUE,          -- NULL for guest users
  age_group   VARCHAR(20),                  -- '13-17', '18-25'
  locale      VARCHAR(10) DEFAULT 'en',
  guest       BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  deleted_at  TIMESTAMPTZ                   -- Soft delete (DPDP compliance)
);

-- Consent Management (DPDP Act 2023)
CREATE TABLE consents (
  consent_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(user_id) ON DELETE CASCADE,
  type        VARCHAR(50),  -- 'storage', 'analytics', 'counselor_alert'
  granted     BOOLEAN DEFAULT false,
  granted_at  TIMESTAMPTZ,
  revoked_at  TIMESTAMPTZ
);

-- Sessions
CREATE TABLE sessions (
  session_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(user_id) ON DELETE CASCADE,
  channel     VARCHAR(20),  -- 'web', 'mobile', 'whatsapp'
  risk_level  VARCHAR(10) DEFAULT 'none', -- 'none','low','medium','high'
  started_at  TIMESTAMPTZ DEFAULT NOW(),
  ended_at    TIMESTAMPTZ
);

-- Messages (encrypted at rest)
CREATE TABLE messages (
  message_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID REFERENCES sessions(session_id) ON DELETE CASCADE,
  role            VARCHAR(20),  -- 'user', 'assistant', 'system'
  content_enc     BYTEA NOT NULL,  -- AES-256-GCM encrypted
  content_iv      BYTEA NOT NULL,  -- Initialization vector
  sentiment_score FLOAT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Mood Entries
CREATE TABLE mood_entries (
  mood_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(user_id) ON DELETE CASCADE,
  value       SMALLINT CHECK (value BETWEEN 0 AND 5),
  mood_label  VARCHAR(20),
  note_enc    BYTEA,         -- Optional encrypted note
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Journals (encrypted)
CREATE TABLE journals (
  journal_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(user_id) ON DELETE CASCADE,
  ciphertext      BYTEA NOT NULL,
  iv              BYTEA NOT NULL,
  client_side_enc BOOLEAN DEFAULT false,  -- True = only user can decrypt
  prompt          TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Exercise Logs
CREATE TABLE exercise_logs (
  log_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(user_id) ON DELETE CASCADE,
  exercise_id  VARCHAR(50),
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  rating       SMALLINT CHECK (rating BETWEEN 1 AND 5)
);

-- Risk Events (safety audit trail)
CREATE TABLE risk_events (
  event_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID REFERENCES sessions(session_id),
  message_id  UUID REFERENCES messages(message_id),
  risk_level  VARCHAR(10),
  escalated   BOOLEAN DEFAULT false,
  detected_at TIMESTAMPTZ DEFAULT NOW()
);

-- Resources
CREATE TABLE resources (
  resource_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region      VARCHAR(50),
  locale      VARCHAR(10),
  title       TEXT,
  url         TEXT,
  type        VARCHAR(30),  -- 'article', 'helpline', 'ngo', 'video'
  verified_at TIMESTAMPTZ,
  tags        TEXT[]
);
```

---

## 4. API Endpoints

### Authentication
```
POST   /api/v1/auth/guest          → Create anonymous session
POST   /api/v1/auth/register       → Register account
POST   /api/v1/auth/login          → Login + get JWT
POST   /api/v1/auth/logout         → Invalidate JWT
DELETE /api/v1/auth/account        → Delete all user data (DPDP right to erasure)
GET    /api/v1/auth/export         → Export all user data as JSON
```

### Chat (WebSocket + REST)
```
WS     /ws/chat                    → Real-time chat (WebSocket)
POST   /api/v1/chat/message        → Send message (REST fallback)
GET    /api/v1/chat/sessions       → List sessions
GET    /api/v1/chat/sessions/:id   → Get session with messages
DELETE /api/v1/chat/sessions/:id   → Delete session
```

### Mood Tracking
```
POST   /api/v1/mood                → Log mood entry
GET    /api/v1/mood                → Get mood history
GET    /api/v1/mood/analytics      → Trend analysis + chart data
DELETE /api/v1/mood/:id            → Delete mood entry
```

### Journaling
```
POST   /api/v1/journal             → Create encrypted entry
GET    /api/v1/journal             → List entries (metadata only)
GET    /api/v1/journal/:id         → Get + decrypt entry
PUT    /api/v1/journal/:id         → Update entry
DELETE /api/v1/journal/:id         → Delete entry
GET    /api/v1/journal/export      → Export all entries
GET    /api/v1/journal/prompt      → Get a reflective journal prompt
```

### Safety Service (Internal)
```
POST   /internal/safety/scan       → Pre-scan message for risk
POST   /internal/safety/filter     → Post-filter AI response
POST   /internal/safety/escalate   → Trigger escalation flow
GET    /internal/safety/stats      → Crisis analytics (admin)
```

### RAG Service (Internal)
```
POST   /internal/rag/retrieve      → Semantic search for resources
POST   /internal/rag/ingest        → Add knowledge to vector DB
```

### Resources
```
GET    /api/v1/resources/helplines → Geo-aware helplines
GET    /api/v1/resources/articles  → Filtered articles
GET    /api/v1/resources/exercises → Exercise library
```

---

## 5. Backend Code Samples

### Express API Gateway — Auth Middleware (api-gateway/src/middleware/auth.js)
```javascript
const jwt = require('jsonwebtoken');
const { AppError } = require('../utils/errors');

module.exports = async (req, res, next) => {
  // Allow guest routes
  if (req.path.startsWith('/api/v1/auth/guest')) return next();
  
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return next(new AppError('Authentication required', 401));
  
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    next(new AppError('Invalid or expired token', 401));
  }
};
```

### WebSocket Chat Handler (api-gateway/src/ws/chatSocket.js)
```javascript
const WebSocket = require('ws');
const { safetyService } = require('../services/safety');
const { conversationService } = require('../services/conversation');

function setupWebSocket(server) {
  const wss = new WebSocket.Server({ server, path: '/ws/chat' });
  
  wss.on('connection', (ws, req) => {
    const sessionId = req.headers['x-session-id'];
    
    ws.on('message', async (data) => {
      const { message, locale } = JSON.parse(data);
      
      // Pre-safety scan
      const riskResult = await safetyService.preScan(message);
      
      if (riskResult.level === 'high') {
        ws.send(JSON.stringify({
          type: 'crisis',
          riskLevel: 'high',
          helplines: await getHelplines(req.headers['x-region']),
          message: getCrisisMessage(locale)
        }));
      }
      
      // Stream response
      const stream = await conversationService.streamResponse({
        message, sessionId, riskLevel: riskResult.level, locale
      });
      
      for await (const chunk of stream) {
        ws.send(JSON.stringify({ type: 'token', content: chunk }));
      }
      
      ws.send(JSON.stringify({ type: 'done', riskLevel: riskResult.level }));
    });
  });
}
```

### Python Safety Service (safety-service/app/classifier.py)
```python
from fastapi import FastAPI
from pydantic import BaseModel
from transformers import pipeline
import re

app = FastAPI()

# Load fine-tuned mental health risk classifier
classifier = pipeline(
    "text-classification",
    model="mental-health-bert",  # Fine-tuned on mental health datasets
    device=-1  # CPU; use 0 for GPU
)

HIGH_RISK_PATTERNS = [
    r"(kill|end|take)\s*(my|myself|my life)",
    r"(want|don't want)\s*to\s*(live|exist|be here)",
    r"(suicid|self.harm|cut myself)",
]

class ScanRequest(BaseModel):
    text: str
    session_id: str

@app.post("/scan")
async def scan_message(req: ScanRequest):
    # Rule-based fast check first
    for pattern in HIGH_RISK_PATTERNS:
        if re.search(pattern, req.text.lower()):
            return {"level": "high", "confidence": 1.0, "method": "rule"}
    
    # ML classifier
    result = classifier(req.text, truncation=True, max_length=512)[0]
    level = result["label"].lower()  # 'high', 'medium', 'low', 'none'
    
    return {
        "level": level,
        "confidence": result["score"],
        "method": "ml",
        "session_id": req.session_id
    }

@app.post("/filter-response")
async def filter_response(content: str):
    """Post-filter AI-generated response for safety"""
    unsafe_patterns = [
        r"(dose|dosage|mg|pill).*(overdose|lethal)",
        r"method.*(suicide|self.harm)",
    ]
    for p in unsafe_patterns:
        if re.search(p, content.lower()):
            return {"safe": False, "reason": "unsafe_content"}
    return {"safe": True}
```

### Python RAG Service (rag-service/app/retriever.py)
```python
from sentence_transformers import SentenceTransformer
import faiss
import numpy as np
import json

class RAGRetriever:
    def __init__(self):
        self.model = SentenceTransformer('all-MiniLM-L6-v2')
        self.index = faiss.IndexFlatL2(384)  # 384-dim embeddings
        self.documents = []
        self._load_knowledge_base()
    
    def _load_knowledge_base(self):
        with open('knowledge_base/wellness_articles.json') as f:
            articles = json.load(f)
        
        texts = [f"{a['title']}: {a['content']}" for a in articles]
        embeddings = self.model.encode(texts, convert_to_numpy=True)
        self.index.add(embeddings.astype('float32'))
        self.documents = articles
    
    def retrieve(self, query: str, k: int = 3) -> list:
        query_embedding = self.model.encode([query], convert_to_numpy=True)
        distances, indices = self.index.search(query_embedding.astype('float32'), k)
        
        return [
            {"content": self.documents[i]["content"], 
             "title": self.documents[i]["title"],
             "source": self.documents[i].get("source", ""),
             "score": float(1 / (1 + distances[0][j]))}
            for j, i in enumerate(indices[0]) if i < len(self.documents)
        ]

retriever = RAGRetriever()
```

### Journal Encryption (frontend/src/services/crypto.js)
```javascript
// Client-side AES-256-GCM encryption
// The server never sees plaintext when client_side_enc = true

export async function encryptText(plaintext, password) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']
  );
  
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt']
  );
  
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, key, encoder.encode(plaintext)
  );
  
  return {
    ciphertext: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
    iv: btoa(String.fromCharCode(...iv)),
    salt: btoa(String.fromCharCode(...salt))
  };
}

export async function decryptText(ciphertext, iv, salt, password) {
  // Reverse of above — only callable with correct password
  // ...
}
```

---

## 6. AI Pipeline Flow

```
User Message
     │
     ▼
[Input Sanitization] ─── Remove prompt injection patterns
     │
     ▼
[Safety Pre-Scan]
  ├─ Rule-based keyword match (fast, <10ms)
  └─ ML classifier (BERT-based, <200ms)
     │
     ├─── HIGH RISK → Crisis protocol (de-escalation + helplines)
     ├─── MEDIUM    → Empathy-first prompt + resource injection
     └─── LOW/NONE  → Normal flow
     │
     ▼
[RAG Retrieval] ─── Semantic search of wellness knowledge base
     │              Injects top-3 relevant snippets into prompt
     ▼
[Prompt Builder]
  ├─ System prompt (empathy rules, safety constraints)
  ├─ Conversation history (last 10 messages)
  ├─ RAG context snippets
  ├─ Risk level annotation
  └─ Language instruction
     │
     ▼
[LLM API] ─── Streaming response (token by token)
  Option A: OpenAI GPT-4o
  Option B: Anthropic Claude
  Option C: Llama 3 (self-hosted, for privacy-first deployment)
     │
     ▼
[Post-Safety Filter] ─── Check response for unsafe content
     │
     ▼
[Stream to Client via WebSocket]
     │
     ▼
[Persist Encrypted] ─── AES-256-GCM to PostgreSQL
```

---

## 7. Docker Compose (Development)

```yaml
# infrastructure/docker/docker-compose.yml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: mindmate
      POSTGRES_USER: mindmate
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./schema.sql:/docker-entrypoint-initdb.d/schema.sql
    ports: ["5432:5432"]

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    ports: ["6379:6379"]

  api-gateway:
    build: ../../backend/api-gateway
    ports: ["3000:3000"]
    environment:
      - NODE_ENV=development
      - JWT_SECRET=${JWT_SECRET}
      - POSTGRES_URL=postgres://mindmate:${POSTGRES_PASSWORD}@postgres:5432/mindmate
      - REDIS_URL=redis://:${REDIS_PASSWORD}@redis:6379
    depends_on: [postgres, redis]

  safety-service:
    build: ../../backend/safety-service
    ports: ["8001:8001"]
    volumes:
      - ./models:/app/models

  rag-service:
    build: ../../backend/rag-service
    ports: ["8002:8002"]
    volumes:
      - ./vector-index:/app/index

  frontend:
    build: ../../frontend
    ports: ["5173:5173"]
    environment:
      - VITE_API_URL=http://localhost:3000
      - VITE_WS_URL=ws://localhost:3000

volumes:
  pgdata:
```

---

## 8. Kubernetes Deployment (Production)

```yaml
# infrastructure/k8s/deployments/safety-service.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: safety-service
  namespace: mindmate
spec:
  replicas: 2
  selector:
    matchLabels: { app: safety-service }
  template:
    metadata:
      labels: { app: safety-service }
    spec:
      containers:
      - name: safety-service
        image: mindmate/safety-service:latest
        ports: [{ containerPort: 8001 }]
        resources:
          requests: { memory: "512Mi", cpu: "250m" }
          limits:   { memory: "1Gi",   cpu: "500m" }
        readinessProbe:
          httpGet: { path: /health, port: 8001 }
          initialDelaySeconds: 15

---
# Horizontal Pod Autoscaler
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-gateway-hpa
  namespace: mindmate
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-gateway
  minReplicas: 2
  maxReplicas: 20
  metrics:
  - type: Resource
    resource:
      name: cpu
      target: { type: Utilization, averageUtilization: 70 }
```

---

## 9. GitHub Actions CI/CD

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run backend tests
        run: |
          cd backend/api-gateway && npm ci && npm test
          cd backend/safety-service && pip install -r requirements.txt && pytest
      - name: Run frontend tests
        run: cd frontend && npm ci && npm test

  build-and-push:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build Docker images
        run: |
          docker build -t mindmate/api-gateway:${{ github.sha }} ./backend/api-gateway
          docker build -t mindmate/safety-service:${{ github.sha }} ./backend/safety-service
          docker push mindmate/api-gateway:${{ github.sha }}

  deploy:
    needs: build-and-push
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to Kubernetes
        run: |
          kubectl set image deployment/api-gateway api-gateway=mindmate/api-gateway:${{ github.sha }} -n mindmate
          kubectl rollout status deployment/api-gateway -n mindmate
```

---

## 10. Testing Strategy

### Unit Tests
```javascript
// Example: Risk detection unit test
describe('detectRiskLevel', () => {
  test('detects high risk keywords', () => {
    expect(detectRiskLevel("I want to kill myself")).toBe('high');
    expect(detectRiskLevel("I don't want to live")).toBe('high');
  });
  test('detects medium distress', () => {
    expect(detectRiskLevel("I feel so hopeless")).toBe('medium');
  });
  test('returns none for normal messages', () => {
    expect(detectRiskLevel("I had a good day")).toBe('none');
  });
});
```

### Load Testing (k6)
```javascript
// infrastructure/load-test/chat.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export let options = {
  stages: [
    { duration: '2m', target: 100 },  // Ramp to 100 users
    { duration: '5m', target: 500 },  // Peak: 500 concurrent
    { duration: '2m', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<5000'],  // 95th percentile < 5s
    http_req_failed: ['rate<0.01'],     // Error rate < 1%
  },
};

export default function () {
  const res = http.post('https://api.mindmate.in/api/v1/chat/message', 
    JSON.stringify({ message: "I feel anxious today", locale: "en" }),
    { headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${TOKEN}` }}
  );
  check(res, { 'status 200': r => r.status === 200 });
  sleep(1);
}
```

---

## 11. Environment Variables

```bash
# .env.example
NODE_ENV=production

# JWT
JWT_SECRET=your-256-bit-secret-here
JWT_EXPIRY=24h

# Database
POSTGRES_URL=postgresql://user:pass@host:5432/mindmate
MONGODB_URL=mongodb://user:pass@host:27017/mindmate
REDIS_URL=redis://:pass@host:6379

# AI
OPENAI_API_KEY=sk-...          # Option A: OpenAI
ANTHROPIC_API_KEY=sk-ant-...   # Option B: Anthropic Claude

# Encryption
ENCRYPTION_KEY=32-byte-hex-key-here
ENCRYPTION_SALT=16-byte-salt-here

# Internal Services
SAFETY_SERVICE_URL=http://safety-service:8001
RAG_SERVICE_URL=http://rag-service:8002

# Monitoring
SENTRY_DSN=https://...@sentry.io/...
```

---

## 12. Privacy & Compliance (DPDP Act 2023)

| Requirement | Implementation |
|-------------|---------------|
| Consent before data collection | Consent modal on first use |
| Right to erasure | DELETE /api/v1/auth/account wipes all tables |
| Data portability | GET /api/v1/auth/export returns JSON |
| Data minimization | Guest mode stores nothing |
| Purpose limitation | Analytics are anonymized via aggregate queries |
| Security measures | AES-256 at rest, TLS 1.3 in transit |
| Transparency | AI disclosure on every session start |

---

## 13. Future Improvements

1. **Voice interface** — Web Speech API for voice journaling and chat
2. **Wearable integration** — Fitbit/Apple Watch stress + HRV data
3. **Federated learning** — Personalize without sharing raw data
4. **Peer support rooms** — Anonymous moderated group chats
5. **Multilingual expansion** — Marathi, Tamil, Telugu, Bengali
6. **Offline mode** — Service workers for offline journaling
7. **Counselor dashboard** — Institutional view with anonymized insights
8. **Predictive alerts** — ML model to detect worsening trends before crisis

---

*Built for: Rajat Sharma (22ESKCX094) & Shreyan Saxena (22ESKCX104)*
*Dept. of Computer Science & Engineering, SKIT Jaipur*
*Session 2025–26 | Mentor: Jyoti Singh | Coordinator: Sumit Mathur*
