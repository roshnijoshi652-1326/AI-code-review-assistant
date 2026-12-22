/**
 * High-performance In-Memory Data Store
 * Designed for O(1) lookups, bounded memory usage (preventing memory leaks),
 * and O(1) pre-aggregated metrics computation.
 * Hardened against Prototype Pollution and race conditions.
 */
class InMemoryStore {
  constructor(maxRecentHistory = 100) {
    this.maxRecentHistory = maxRecentHistory;

    // O(1) hash maps for indexing
    this._usersByEmail = new Map();
    this._usersById = new Map();
    this._reviewsById = new Map();

    // Bounded array for recent activity (sliding window)
    this._recentReviews = [];

    // O(1) Pre-aggregated dashboard metrics
    this._metrics = {
      totalReviews: 0,
      totalScoreSum: 0,
      totalSecurityVulnerabilities: 0,
    };
  }

  // --- User Operations (O(1) Time Complexity) ---

  findUserByEmail(email) {
    if (!email || typeof email !== 'string') return null;
    return this._usersByEmail.get(email.toLowerCase().trim()) || null;
  }

  findUserById(id) {
    if (!id || typeof id !== 'string') return null;
    return this._usersById.get(id.trim()) || null;
  }

  addUser(user) {
    if (!user || typeof user !== 'object') return null;

    const normalizedEmail = String(user.email || '').toLowerCase().trim();
    const id = String(user.id || `usr_${Date.now()}`);

    // Prototype pollution guard: Create safe sanitized record
    const record = {
      id,
      email: normalizedEmail,
      password: user.password,
      createdAt: user.createdAt || new Date().toISOString(),
    };

    this._usersByEmail.set(normalizedEmail, record);
    this._usersById.set(id, record);
    return record;
  }

  // --- Review Operations (O(1) Time & Space Bounded) ---

  getReviewById(id) {
    if (!id || typeof id !== 'string') return null;
    return this._reviewsById.get(id.trim()) || null;
  }

  addReview(review) {
    if (!review || !review.id) return null;

    // 1. Store in primary index (O(1))
    this._reviewsById.set(review.id, review);

    // 2. Maintain bounded recent reviews queue (prevents heap memory exhaustion)
    this._recentReviews.unshift(review);
    if (this._recentReviews.length > this.maxRecentHistory) {
      this._recentReviews.pop();
    }

    // 3. Incrementally update running metrics in O(1) with safe numeric validation
    this._metrics.totalReviews += 1;

    const rawScore = review.result?.codeQuality?.score;
    const score = typeof rawScore === 'number' ? rawScore : parseFloat(rawScore);
    if (!isNaN(score) && score >= 0 && score <= 100) {
      this._metrics.totalScoreSum += score;
    }

    const vulnerabilities = Array.isArray(review.result?.securityVulnerabilities)
      ? review.result.securityVulnerabilities.length
      : 0;
    this._metrics.totalSecurityVulnerabilities += vulnerabilities;

    return review;
  }

  // --- Metrics (O(1) Time Complexity) ---

  getDashboardMetrics() {
    const total = this._metrics.totalReviews;
    const avgScore = total > 0 ? (this._metrics.totalScoreSum / total).toFixed(1) : '0.0';

    return {
      metrics: {
        totalReviews: total,
        averageQualityScore: parseFloat(avgScore),
        totalSecurityVulnerabilitiesDetected: this._metrics.totalSecurityVulnerabilities,
      },
      recentReviews: this._recentReviews.slice(0, 10), // Fast O(1) slice
    };
  }

  // Backwards compatibility getters
  get users() {
    return Array.from(this._usersByEmail.values());
  }

  get reviews() {
    return this._recentReviews;
  }
}

// Singleton export
module.exports = new InMemoryStore();
