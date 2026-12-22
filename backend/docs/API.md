# REST API Reference & Specification

Base URL: `http://localhost:5000/api/v1`

All responses conform to the standardized ApiResponse format:

```json
{
  "success": true,
  "message": "Human-readable status",
  "data": { ... }
}
```

---

## 1. System Health

### `GET /api/v1/health`
Checks server vitality, runtime status, and AI provider connectivity.

**Response `200 OK`**:
```json
{
  "success": true,
  "message": "AI Code Review Assistant API is healthy and operational.",
  "data": {
    "status": "UP",
    "uptime": "142.50s",
    "timestamp": "2026-11-06T12:00:00.000Z",
    "environment": "development",
    "aiEngine": {
      "provider": "Groq",
      "model": "qwen/qwen3.8-27b",
      "configured": true
    },
    "memory": {
      "rss": "42.15 MB",
      "heapTotal": "28.50 MB",
      "heapUsed": "19.32 MB"
    }
  }
}
```

---

## 2. Code Review Engine

### `POST /api/v1/review`
Submits source code for architectural audit, vulnerability analysis, and line-by-line optimization.

**Validation Rules**:
- `code` *(string, required)*: Max 50,000 characters. Must contain actual programming source code. Conversational text (e.g. `"hello"`, `"how are you"`) is rejected with `400 Bad Request`.
- `language` *(string, optional)*: Language identifier (e.g., `javascript`, `python`, `cpp`, `sql`). Defaults to `auto`.

**Request Body**:
```json
{
  "code": "function binarySearch(arr, target) { ... }",
  "language": "javascript"
}
```

**Response `200 OK`**:
```json
{
  "success": true,
  "message": "Code review analysis completed successfully.",
  "data": {
    "reviewId": "rev_1730900000_a1b2c3d4",
    "detectedLanguage": "javascript",
    "analyzedAt": "2026-11-06T12:00:00.000Z",
    "review": {
      "syntaxAnalysis": {
        "isValid": true,
        "issues": []
      },
      "codeQuality": {
        "score": 10,
        "maintainability": "High",
        "readability": "High"
      },
      "securityVulnerabilities": [],
      "performanceAnalysis": {
        "timeComplexity": "O(log N)",
        "spaceComplexity": "O(1)",
        "bottlenecks": []
      },
      "aiSuggestions": [],
      "correctedFullCode": "function binarySearch(arr, target) { ... }"
    }
  }
}
```

**Rejection Response `400 Bad Request` (Non-code input)**:
```json
{
  "success": false,
  "message": "Invalid input: The submitted text does not appear to be programming code. AI Code Reviewer only responds to source code."
}
```

---

## 3. Review History & Telemetry

### `GET /api/v1/report/:id`
Retrieves a previously generated review report by its unique `reviewId`.

### `GET /api/v1/dashboard`
Returns operational telemetry, recent review activity, and aggregate score distributions.

---

## 4. Authentication (Optional)

### `POST /api/v1/auth/register`
Creates a user account for review persistence and team workspace access.

### `POST /api/v1/auth/login`
Authenticates user credentials and returns a JWT bearer token.

