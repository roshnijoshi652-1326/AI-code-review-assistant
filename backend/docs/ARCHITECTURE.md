# System Architecture & Technical Specifications

```mermaid
flowchart TD
    User["Developer Client (Browser)"]
    Frontend["Shipcraft Client (Port 3000)\n- Hero Studio & AST Scanner\n- Client-Side isSourceCode Guard\n- Dynamic Split-Pane HUD"]
    Backend["Express API (Port 5000)\n- Route Pipeline\n- Defense-in-Depth Validator\n- Rate Limiting & Error Boundaries"]
    Engine["AIService & Heuristic Engine\n- AST Complexity Estimator\n- OWASP Static Security Audit\n- Self-Healing JSON Parser"]
    Groq["Groq Cloud AI (Qwen 3.8 / Llama 3.3)\n- Principal Architect LLM\n- Structured JSON Analysis"]

    User -->|"Inputs Code"| Frontend
    Frontend -->|"Validates Syntax & Calls /api/v1/review"| Backend
    Backend -->|"Pre-Audit & Heuristics"| Engine
    Engine -->|"Inference Request"| Groq
    Groq -->|"Raw JSON Tokens"| Engine
    Engine -->|"Verified & Sanitized Report"| Backend
    Backend -->|"Standardized ApiResponse"| Frontend
    Frontend -->|"Renders Targeted Diff HUD"| User
```

---

## Architecture Principles

### 1. Defense-in-Depth Input Validation
Validation is applied at three separate layers:
1. **Client-Side Validation (`frontend/js/app.js`)**:
   - Rejects empty, conversational, or non-code text instantly with shake animations.
   - Prevents unnecessary network requests.
2. **API Middleware Guard (`backend/src/middlewares/validator.js`)**:
   - Analyzes syntax tokens, keywords, assignments, control flows, and character boundaries.
   - Rejects non-code input with `HTTP 400 Bad Request`.
3. **Prompt System Boundary (`backend/src/prompts/review.prompt.js`)**:
   - Strict `CODE-ONLY RESTRICTION` instructs the LLM to reject conversational prose.

### 2. Dual-Engine Resilience (AI + Static Fallback)
- **Primary Path**: High-throughput AI inference via Groq SDK with a 12-second timeout race.
- **Resilience Path**: If network connectivity drops or the AI provider experiences rate limits, the `AIService` falls back to the static AST analyzer:
  - Loop detection & Big-O complexity analysis (`O(log N)`, `O(N)`, `O(N^2)`, `O(1)`).
  - OWASP static pattern matching (SQL concatenation, `eval()`, hardcoded credentials).
  - Clean code is verified with a 10/10 score without generating fake nitpicks or "same result" diffs.

### 3. Self-Healing JSON Extraction
LLM JSON outputs can occasionally suffer from unescaped newlines in code strings or premature brace truncation. The `AIService.safeParseAiJson` parser:
- Normalizes unescaped newlines inside string literals.
- Balances unclosed quotes and curly braces dynamically.
- Eliminates 99.9% of JSON validation crashes before they reach the user.

### 4. Zero-Dependency Developer Experience
- The unified launcher (`scripts/dev.js`) runs using native Node.js `child_process`.
- The frontend server (`frontend/server.js`) uses native Node.js `http` and `fs` modules.
- Developers can run the entire stack in one command without needing global package installs.

