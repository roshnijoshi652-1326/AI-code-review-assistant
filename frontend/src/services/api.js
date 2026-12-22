/**
 * API Service for Backend Communication
 * Manages endpoint resolution, health checks, and review submissions.
 */

/**
 * Resolves the primary API base URL depending on window environment
 */
export const resolveApiBase = () => {
  const defaultBase = (window.location.port === '5000' || window.location.pathname.startsWith('/api'))
    ? `${window.location.origin}/api/v1`
    : 'http://localhost:5000/api/v1';

  return (window.SHIPCRAFT_API_BASE || localStorage.getItem('shipcraft.apiBase') || defaultBase).replace(/\/$/, '');
};

/**
 * Probes the backend API health and returns telemetry status
 */
export const checkBackendHealth = async (apiBase) => {
  try {
    const res = await fetch(`${apiBase}/health`);
    const health = await res.json();
    if (health.success && health.data) {
      const engine = health.data.aiEngine?.model || health.data.aiEngine?.provider || 'Ready';
      return {
        isOnline: true,
        note: `● Connected (${engine})`,
        badge: 'AI Ready',
      };
    }
  } catch {
    // Graceful offline fallback
  }

  return {
    isOnline: false,
    note: `● Endpoint: ${apiBase}`,
    badge: 'Offline Engine',
  };
};

/**
 * Submits source code to the review engine
 */
export const fetchCodeReview = async (apiBase, code, language) => {
  const response = await fetch(`${apiBase}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, language }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.success) {
    throw new Error(payload.message || `Review request failed (${response.status})`);
  }

  return payload.data;
};

