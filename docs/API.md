# MindMate API Documentation

## Base URL

```
Development: http://localhost:3000
Production: https://mindmate.example.com
```

## Authentication

### Guest Session
Create an anonymous session without user account.

```
POST /api/v1/auth/guest
Content-Type: application/json

{
  "locale": "en"  // "en" or "hi"
}

Response (200):
{
  "sessionId": "guest-1234567890-abc123",
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": "24h",
  "type": "guest"
}
```

**Header for subsequent requests**:
```
Authorization: Bearer {token}
```

---

## Chat API

### Real-Time Chat (WebSocket)

```
WS /ws/chat
```

**Connection Message** (required first):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "message": "",
  "type": "auth"
}
```

**Response**:
```json
{
  "type": "auth_success",
  "sessionId": "guest-...",
  "timestamp": "2026-04-24T10:30:45Z"
}
```

**Send Message**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "message": "I'm feeling anxious about my exams",
  "locale": "en"
}
```

**Response Stream**:
```json
{ "type": "typing", "timestamp": "..." }
{ "type": "token", "token": "I", "timestamp": "..." }
{ "type": "token", "token": " hear", "timestamp": "..." }
...
{ "type": "done", "riskLevel": "low", "tokensUsed": 45, "timestamp": "..." }
```

**Crisis Alert** (high risk):
```json
{
  "type": "crisis_alert",
  "riskLevel": "high",
  "message": "I notice you might be in distress...",
  "helplines": [
    {
      "name": "Vandrevala Foundation",
      "phone": "1860-2662-345",
      "hours": "24/7"
    }
  ]
}
```

---

### Chat REST Endpoint (Fallback)

```
POST /api/v1/chat/message
Authorization: Bearer {token}
Content-Type: application/json

{
  "message": "I'm feeling sad",
  "locale": "en"
}

Response (200):
{
  "response": "I'm sorry to hear that you're feeling sad...",
  "riskLevel": "low",
  "sessionId": "guest-..."
}
```

---

## Mood Tracking API

### Log Mood Entry

```
POST /api/v1/mood
Authorization: Bearer {token}
Content-Type: application/json

{
  "value": 3,    // 0-5: overwhelmed to happy
  "note": "Had a good day at work"  // optional
}

Response (200):
{
  "moodId": "550e8400-e29b-41d4-a716-446655440000",
  "value": 3,
  "createdAt": "2026-04-24T10:30:45Z"
}
```

### Get Mood History

```
GET /api/v1/mood
Authorization: Bearer {token}

Response (200):
{
  "moods": [
    {
      "moodId": "...",
      "value": 3,
      "moodLabel": "neutral",
      "createdAt": "2026-04-24T10:30:45Z"
    }
  ],
  "count": 12,
  "averageMood": "3.25"
}
```

---

## Resources API

### Get Helplines

```
GET /api/v1/resources/helplines
Authorization: Bearer {token}

Response (200):
{
  "helplines": [
    {
      "helplineId": "...",
      "name": "Vandrevala Foundation",
      "phone": "1860-2662-345",
      "hoursDescription": "Available 24/7",
      "availability": "24/7",
      "website": "..."
    }
  ],
  "region": "rajasthan",
  "count": 6
}
```

### Get Articles

```
GET /api/v1/resources/articles
Authorization: Bearer {token}

Response (200):
{
  "articles": [
    {
      "id": "1",
      "title": "Understanding Anxiety",
      "category": "anxiety",
      "summary": "Learn about anxiety...",
      "url": "#"
    }
  ],
  "count": 4
}
```

---

## System Endpoints

### Health Check

```
GET /health

Response (200):
{
  "status": "healthy",
  "service": "mindmate-api-gateway",
  "timestamp": "2026-04-24T10:30:45Z",
  "uptime": 3600
}
```

### Metrics

```
GET /metrics

Response (200):
Prometheus format metrics
```

---

## Error Responses

### 400 Bad Request

```json
{
  "error": "Validation error",
  "statusCode": 400,
  "requestId": "req-123",
  "details": {
    "validation": [
      {
        "field": "message",
        "message": "must be a string",
        "type": "string.base"
      }
    ]
  }
}
```

### 401 Unauthorized

```json
{
  "error": "Invalid authentication token",
  "statusCode": 401,
  "requestId": "req-123"
}
```

### 429 Too Many Requests

```json
{
  "error": "Rate limit exceeded",
  "statusCode": 429,
  "retryAfter": 1234567890
}
```

### 500 Internal Server Error

```json
{
  "error": "Internal Server Error",
  "statusCode": 500,
  "requestId": "req-123"
}
```

---

## Rate Limiting

- **General**: 100 requests/minute per IP
- **Auth**: 10 attempts/hour per IP
- **WebSocket**: 60 messages/minute per connection

**Headers**:
```
RateLimit-Limit: 100
RateLimit-Remaining: 99
RateLimit-Reset: 1234567890
```

---

## WebSocket Message Types

| Type | Direction | Purpose |
|---|---|---|
| `auth_success` | Server | Connection authenticated |
| `typing` | Server | Bot is thinking |
| `token` | Server | Response token |
| `flush` | Server | Batch tokens |
| `crisis_alert` | Server | High-risk detected |
| `done` | Server | Response complete |
| `error` | Server | Error message |

---

## Localization

- **English**: `en`
- **Hindi**: `hi`

Responses adapt to user's locale preference.

---

## Session Management

- **TTL**: 30 minutes of inactivity
- **Max Messages**: 10 messages cached in context
- **Data**: Encrypted at rest (AES-256)

---

## Safety Classification

| Level | Triggers | Response |
|---|---|---|
| `high` | "kill myself", "suicide", "end my life" | Crisis protocol, helplines |
| `medium` | "hopeless", "worthless", "can't go on" | Empathy + resources |
| `low` | "anxious", "stressed", "lonely" | Normal conversation |
| `none` | Neutral content | Standard response |

---

## Testing with cURL

### Create Guest Session

```bash
curl -X POST http://localhost:3000/api/v1/auth/guest \
  -H "Content-Type: application/json" \
  -d '{"locale": "en"}'
```

### Send Chat Message

```bash
curl -X POST http://localhost:3000/api/v1/chat/message \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message": "I feel anxious"}'
```

### Log Mood

```bash
curl -X POST http://localhost:3000/api/v1/mood \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"value": 3, "note": "Feeling okay today"}'
```

---

## Webhooks (Future)

- Crisis escalation notifications
- Session completion callbacks
- Mood trend alerts
