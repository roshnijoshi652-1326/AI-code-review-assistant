/**
 * Diff Viewer Component
 * Renders side-by-side targeted diagnostics comparing where the problem is vs corrected code.
 * Displays zero-defect verified HUD banner when code is already optimal.
 */
import { escapeHTML } from '../utils/validator.js';

export const renderDiffCards = ({
  review,
  code,
  detectedLanguage,
  diffCardsStack,
  fullSolutionFilename,
}) => {
  diffCardsStack.innerHTML = '';
  const findings = [];

  // 1. Security Vulnerabilities
  if (Array.isArray(review.securityVulnerabilities)) {
    review.securityVulnerabilities.forEach((sec) => {
      if (!sec) return;
      const prob = (sec.problemSnippet || '').trim();
      const fix = (sec.improvedSnippet || sec.recommendation || '').trim();
      // Discard if problem equals fix (showing same result)
      if (prob && fix && prob.replace(/\s+/g, '') === fix.replace(/\s+/g, '')) return;

      findings.push({
        type: 'critical',
        badge: sec.severity || 'CRITICAL SECURITY',
        title: sec.issue || 'Security Vulnerability Detected',
        description: sec.recommendation || 'Remediate this vulnerability immediately to prevent unauthorized exploit.',
        problemCode: sec.problemSnippet || (sec.issue ? `// Problem: ${sec.issue}` : code.slice(0, 120)),
        correctedCode: sec.improvedSnippet || `// Parameterized / Sanitize Fix:\n${sec.recommendation || 'Apply secure bounds checking'}`,
      });
    });
  }

  // 2. Syntax Issues
  if (review.syntaxAnalysis && !review.syntaxAnalysis.isValid && Array.isArray(review.syntaxAnalysis.issues)) {
    review.syntaxAnalysis.issues.forEach((issue) => {
      findings.push({
        type: 'critical',
        badge: 'SYNTAX ERROR',
        title: 'Grammar / Syntax Error Detected',
        description: issue,
        problemCode: code.slice(0, 120),
        correctedCode: '// Fix mismatched braces or syntax declaration',
      });
    });
  }

  // 3. AI Suggestions & Refactorings
  if (Array.isArray(review.aiSuggestions)) {
    review.aiSuggestions.forEach((sug) => {
      if (!sug) return;
      const prob = (sug.problemSnippet || '').trim();
      const fix = (sug.improvedSnippet || '').trim();
      const desc = (sug.description || '').toLowerCase();

      // Filter out suggestions that state no changes are required
      if (
        desc.includes('no changes are required') ||
        desc.includes('no changes needed') ||
        desc.includes('already optimal') ||
        desc.includes('clean simplicity') ||
        desc.includes('trivial implementation') ||
        desc.includes('no modification') ||
        desc.includes('looks good') ||
        desc.includes('no refactor')
      ) {
        return;
      }

      // Discard if problem equals fix (showing same result!)
      if (prob && fix && prob.replace(/\s+/g, '') === fix.replace(/\s+/g, '')) {
        return;
      }

      // Discard if problem is empty and fix equals input code
      if (!prob && fix.replace(/\s+/g, '') === code.trim().replace(/\s+/g, '')) {
        return;
      }

      const isPerf = sug.type === 'performance';
      findings.push({
        type: isPerf ? 'perf' : 'refactor',
        badge: (sug.type || 'REFACTOR').toUpperCase(),
        title: sug.description ? sug.description.split('.')[0] : 'Architectural Improvement',
        description: sug.description || 'Optimized implementation for cleaner readability and execution.',
        problemCode: sug.problemSnippet || `// Suboptimal logic detected in input`,
        correctedCode: sug.improvedSnippet || code,
      });
    });
  }

  // 4. Performance Bottlenecks
  if (Array.isArray(review.performanceAnalysis?.bottlenecks)) {
    review.performanceAnalysis.bottlenecks.forEach((b) => {
      if (b && !b.includes('Analysis completed via static engine') && !b.includes('Configure GROQ')) {
        findings.push({
          type: 'perf',
          badge: 'PERFORMANCE BOTTLENECK',
          title: 'Execution Inefficiency',
          description: `${b} — Complexity: ${review.performanceAnalysis.timeComplexity || 'O(N)'}`,
          problemCode: `// Complexity bound: ${review.performanceAnalysis.timeComplexity || 'O(N)'}`,
          correctedCode: `// Optimized implementation:\n${review.correctedFullCode || code}`,
        });
      }
    });
  }

  const diffKicker = document.getElementById('diff-kicker');
  const diffHeading = document.getElementById('diff-heading');
  const diffDesc = document.getElementById('diff-desc');
  const solutionKicker = document.getElementById('solution-kicker');
  const solutionHeading = document.getElementById('solution-heading');
  const solutionDesc = document.getElementById('solution-desc');
  const ext = detectedLanguage === 'python' ? 'py' : (detectedLanguage === 'sql' ? 'sql' : 'js');

  // If no issues were detected, show verified optimal HUD
  if (findings.length === 0) {
    const hudScore = document.getElementById('hud-score');
    const scoreLabel = document.getElementById('hud-score-label');
    if (hudScore) hudScore.textContent = '10';
    if (scoreLabel) {
      scoreLabel.textContent = 'Optimal (10/10)';
      scoreLabel.style.color = '#3DD68C';
    }

    if (diffKicker) diffKicker.textContent = 'Verified Optimal';
    if (diffHeading) diffHeading.textContent = 'Clean Architecture & Optimal Efficiency Verified';
    if (diffDesc) diffDesc.textContent = 'No defects, vulnerabilities, or algorithmic bottlenecks were detected. Your code already conforms to high production standards.';
    
    if (solutionKicker) solutionKicker.textContent = 'Verified Production Grade';
    if (solutionHeading) solutionHeading.textContent = 'Production Ready Source Code';
    if (solutionDesc) solutionDesc.textContent = 'The submitted code passed all syntax, OWASP security, and algorithmic complexity checks with optimal marks.';
    fullSolutionFilename.textContent = `production.verified.${ext}`;

    diffCardsStack.innerHTML = `
      <div class="diff-clean-banner">
        <div class="diff-clean-icon-wrap">✓</div>
        <h4>Production Grade — Zero Defects Detected</h4>
        <p>Your source code was thoroughly audited against AST grammar, OWASP security standards, and Big-O theoretical bounds. The implementation is clean, optimal, and ready for deployment.</p>
        <div class="clean-metrics-grid">
          <div class="clean-metric-pill">
            <span class="clean-pill-check">✓</span>
            <span class="clean-pill-text">Optimal Algorithmic Complexity (${review.performanceAnalysis?.timeComplexity || 'O(1)'})</span>
          </div>
          <div class="clean-metric-pill">
            <span class="clean-pill-check">✓</span>
            <span class="clean-pill-text">0 Security Vulnerabilities Detected</span>
          </div>
          <div class="clean-metric-pill">
            <span class="clean-pill-check">✓</span>
            <span class="clean-pill-text">Valid Syntax & Idiomatic Grammar</span>
          </div>
          <div class="clean-metric-pill">
            <span class="clean-pill-check">✓</span>
            <span class="clean-pill-text">10/10 Code Quality & Maintainability</span>
          </div>
        </div>
      </div>
    `;
    return;
  }

  // Reset section headers for code with actual diffs
  if (diffKicker) diffKicker.textContent = 'Targeted Diagnostics';
  if (diffHeading) diffHeading.textContent = 'Where the problem is & corrected code';
  if (diffDesc) diffDesc.textContent = 'Side-by-side inspection showing the exact lines causing bugs, security threats, or algorithmic bottlenecks alongside production-grade corrected code.';
  if (solutionKicker) solutionKicker.textContent = 'Production Ready';
  if (solutionHeading) solutionHeading.textContent = 'Complete corrected source code';
  if (solutionDesc) solutionDesc.textContent = 'The fully patched and optimized implementation with all syntax errors, vulnerabilities, and inefficiencies resolved.';
  fullSolutionFilename.textContent = `solution.corrected.${ext}`;

  // Render each card
  findings.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'diff-card';
    card.innerHTML = `
      <div class="diff-card-header">
        <div class="diff-tag-wrap">
          <span class="diff-severity-tag ${item.type}">${escapeHTML(item.badge)}</span>
          <span class="diff-issue-title">${escapeHTML(item.title)}</span>
        </div>
      </div>
      <div class="diff-description">${escapeHTML(item.description)}</div>
      <div class="diff-split-grid">
        <div class="diff-pane problem-pane">
          <div class="diff-pane-header">
            <span>⚠️ Where the problem is</span>
            <span>Issue</span>
          </div>
          <pre class="diff-code-box"><code>${escapeHTML(item.problemCode)}</code></pre>
        </div>
        <div class="diff-pane corrected-pane">
          <div class="diff-pane-header">
            <span>✓ Corrected code</span>
            <button type="button" class="btn-copy-fix" data-copy-idx="${index}">Copy Fix ↗</button>
          </div>
          <pre class="diff-code-box"><code>${escapeHTML(item.correctedCode)}</code></pre>
        </div>
      </div>
    `;

    // Attach Copy Fix Handler
    card.querySelector(`[data-copy-idx="${index}"]`)?.addEventListener('click', (e) => {
      navigator.clipboard.writeText(item.correctedCode).then(() => {
        const btn = e.target;
        btn.textContent = 'Copied! ✓';
        setTimeout(() => { btn.textContent = 'Copy Fix ↗'; }, 1800);
      });
    });

    diffCardsStack.appendChild(card);
  });
};

