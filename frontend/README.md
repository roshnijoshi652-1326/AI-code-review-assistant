# Shipcraft frontend

This is the framework-free Shipcraft CTA and footer implementation. The visible page preserves the approved near-black/amber design, supplied editor and marble-hand PNG URLs, Google Sans Flex, responsive breakpoints, CSS entrance motion, scroll reveals, inward-moving hand animation, and the `.example` newsletter placeholder.

## Backend connection

The `Get started now` CTA opens a hidden review workspace that calls the uploaded backend's real endpoint:

```text
POST /api/v1/review
GET  /api/v1/health
```

The review request body is `{ "code": "...", "language": "auto" }`, matching the backend validator. The workspace renders the returned review score, detected language, syntax state, security findings, suggestions, and review ID. No backend secrets are copied into this frontend.

By default the frontend calls `http://localhost:5000/api/v1`. For another environment, set the browser value before loading the page or use local storage:

```js
localStorage.setItem('shipcraft.apiBase', 'https://your-domain.example/api/v1');
```

The backend must allow the frontend origin through CORS. The supplied backend already uses its global CORS middleware.

## Preview locally

From this folder, run:

```bash
python3 -m http.server 3000
```

Then open `http://localhost:3000/`. No framework, dependency install, or build step is required.
