/**
 * Application Main Controller
 * Coordinates landing studio, scanning animations, diff views, and interactions.
 */
import { resolveApiBase, checkBackendHealth, fetchCodeReview } from './services/api.js';
import { isSourceCode, validateLanguageMatch, SAMPLE_SNIPPETS } from './utils/validator.js';
import { renderDiffCards } from './components/diffViewer.js';

(() => {
  // DOM Elements
  const landingView = document.getElementById('landing-view');
  const resultView = document.getElementById('result-view');
  const heroCode = document.getElementById('hero-code');
  const heroLang = document.getElementById('hero-language');
  const editorGutter = document.getElementById('editor-gutter');
  const editorWrap = document.getElementById('editor-wrap');
  const heroCtaBtn = document.getElementById('hero-cta-btn');
  const editorRunBtn = document.getElementById('editor-run-btn');
  const scanOverlay = document.getElementById('scan-overlay');
  const scanStatusText = document.getElementById('scan-status-text');
  const scanProgressFill = document.getElementById('scan-progress-fill');
  const btnBackLanding = document.getElementById('btn-back-landing');
  const btnBackBottom = document.getElementById('btn-back-bottom');
  const btnCopyFullCode = document.getElementById('btn-copy-full-code');
  const btnCopyFullInner = document.getElementById('btn-copy-full-inner');
  const btnCopyBottom = document.getElementById('btn-copy-bottom');
  const fullSolutionCode = document.getElementById('full-solution-code');
  const fullSolutionFilename = document.getElementById('full-solution-filename');
  const diffCardsStack = document.getElementById('diff-cards-stack');
  const editorTabLabel = document.getElementById('editor-tab-label');
  const editorErrorBanner = document.getElementById('editor-error-banner');
  const editorErrorText = document.getElementById('editor-error-text');
  const editorErrorClose = document.getElementById('editor-error-close');

  const apiBase = resolveApiBase();
  let currentCorrectedFullCode = '';

  // Error Banner Controls
  const showError = (message) => {
    editorErrorText.textContent = message;
    editorErrorBanner.style.display = 'flex';
    editorWrap.classList.add('is-invalid-shake');
    setTimeout(() => editorWrap.classList.remove('is-invalid-shake'), 600);
    heroCode.focus();
  };

  const hideError = () => {
    editorErrorBanner.style.display = 'none';
  };

  if (editorErrorClose) {
    editorErrorClose.addEventListener('click', hideError);
  }

  // Update Line Numbers Gutter
  const updateGutter = () => {
    if (!heroCode || !editorGutter) return;
    const lines = (heroCode.value || '').split('\n').length;
    const lineNumbers = Array.from({ length: Math.max(lines, 1) }, (_, i) => i + 1).join('<br>');
    editorGutter.innerHTML = lineNumbers;
  };

  if (heroCode) {
    heroCode.addEventListener('input', () => {
      hideError();
      updateGutter();
    });

    heroCode.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = heroCode.selectionStart;
        const end = heroCode.selectionEnd;
        heroCode.value = heroCode.value.substring(0, start) + '  ' + heroCode.value.substring(end);
        heroCode.selectionStart = heroCode.selectionEnd = start + 2;
        updateGutter();
      }
    });

    updateGutter();
  }

  // Sample chip buttons
  document.querySelectorAll('.chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      hideError();
      const type = btn.getAttribute('data-sample');
      if (SAMPLE_SNIPPETS[type] !== undefined) {
        heroCode.value = SAMPLE_SNIPPETS[type];
        updateGutter();
        heroCode.focus();
      }
    });
  });

  // Update Tab extension label based on language
  if (heroLang && editorTabLabel) {
    heroLang.addEventListener('change', () => {
      const exts = {
        javascript: 'main.js',
        typescript: 'main.ts',
        python: 'main.py',
        java: 'Main.java',
        cpp: 'main.cpp',
        csharp: 'Program.cs',
        rust: 'main.rs',
        go: 'main.go',
        php: 'index.php',
        sql: 'query.sql',
        auto: 'main.js'
      };
      editorTabLabel.textContent = exts[heroLang.value] || 'main.js';
    });
  }

  // Initialize Backend Telemetry Probe
  checkBackendHealth(apiBase).then((status) => {
    const telemetry = document.getElementById('hero-telemetry-note');
    const badge = document.getElementById('editor-status-badge');
    if (telemetry) telemetry.textContent = status.note;
    if (badge) badge.textContent = status.badge;
  });

  // Review Submission Workflow
  const executeReview = async () => {
    hideError();
    const code = heroCode.value.trim();
    const language = heroLang ? heroLang.value : 'auto';

    if (!code) {
      showError('Source code cannot be empty. Please enter your code to analyze.');
      heroCode.focus();
      return;
    }

    if (!isSourceCode(code)) {
      showError('Invalid input: The entered text does not appear to be programming code. AI Code Reviewer only accepts source code (e.g., JavaScript, Python, C++, SQL). Conversational text or greetings like "hello" or "how are you" cannot be reviewed.');
      return;
    }

    // Cross-Language Mismatch Pre-Check
    const langValidation = validateLanguageMatch(code, language);
    if (!langValidation.isValid) {
      showError(langValidation.message);
      if (heroLang) heroLang.focus();
      return;
    }

    // Show Scan Overlay & Animate
    scanOverlay.classList.add('is-active');
    editorWrap.classList.add('is-scanning');
    if (heroCtaBtn) heroCtaBtn.disabled = true;
    if (editorRunBtn) editorRunBtn.disabled = true;

    scanStatusText.textContent = 'Parsing abstract syntax tree (AST)...';
    scanProgressFill.style.width = '30%';

    const phaseTimer1 = setTimeout(() => {
      scanStatusText.textContent = 'Auditing OWASP vulnerabilities & Big-O complexity...';
      scanProgressFill.style.width = '65%';
    }, 600);

    const phaseTimer2 = setTimeout(() => {
      scanStatusText.textContent = 'Synthesizing line-by-line corrected code...';
      scanProgressFill.style.width = '88%';
    }, 1200);

    try {
      const data = await fetchCodeReview(apiBase, code, language);

      clearTimeout(phaseTimer1);
      clearTimeout(phaseTimer2);

      scanProgressFill.style.width = '100%';
      scanStatusText.textContent = 'Audit complete. Rendering report...';

      const review = data.review || {};

      // Populate HUD Metrics
      const score = review.codeQuality?.score ?? 10;
      const hudScore = document.getElementById('hud-score');
      const scoreLabel = document.getElementById('hud-score-label');
      if (hudScore) hudScore.textContent = score;

      if (scoreLabel) {
        if (score >= 9) {
          scoreLabel.textContent = score === 10 ? 'Optimal (10/10)' : 'Production Grade';
          scoreLabel.style.color = '#3DD68C';
        } else if (score >= 7) {
          scoreLabel.textContent = 'Production Grade';
          scoreLabel.style.color = '#3DD68C';
        } else if (score >= 5) {
          scoreLabel.textContent = 'Needs Attention';
          scoreLabel.style.color = 'var(--amber-light)';
        } else {
          scoreLabel.textContent = 'Critical Flaws';
          scoreLabel.style.color = '#FF8F8F';
        }
      }

      const hudSyntax = document.getElementById('hud-syntax');
      if (hudSyntax) {
        hudSyntax.textContent = review.syntaxAnalysis?.isValid === false ? 'Needs Work' : 'Pass (Valid)';
      }

      const hudLang = document.getElementById('hud-detected-lang');
      if (hudLang) {
        hudLang.textContent = `Language: ${(data.detectedLanguage || language || 'auto').toUpperCase()}`;
      }

      const timeComp = review.performanceAnalysis?.timeComplexity || 'O(1)';
      const spaceComp = review.performanceAnalysis?.spaceComplexity || 'O(1)';
      const hudComp = document.getElementById('hud-complexity');
      if (hudComp) hudComp.textContent = `${timeComp} / ${spaceComp}`;

      const vulnList = Array.isArray(review.securityVulnerabilities) ? review.securityVulnerabilities : [];
      const hudSec = document.getElementById('hud-security-count');
      if (hudSec) {
        hudSec.textContent = vulnList.length > 0
          ? `${vulnList.length} Alert${vulnList.length > 1 ? 's' : ''}`
          : '0 Threats';
      }

      const reportId = document.getElementById('result-report-id');
      if (reportId) {
        reportId.textContent = data.reviewId ? `Report ID: ${data.reviewId}` : 'Report ID: rev_live';
      }

      // Corrected Full Code
      currentCorrectedFullCode = review.correctedFullCode || code;
      if (fullSolutionCode) fullSolutionCode.textContent = currentCorrectedFullCode;

      // Render Problem vs Corrected Diff Cards
      renderDiffCards({
        review,
        code,
        detectedLanguage: data.detectedLanguage || language,
        diffCardsStack,
        fullSolutionFilename,
      });

      // Transition: Hide Landing, Show Result
      setTimeout(() => {
        scanOverlay.classList.remove('is-active');
        editorWrap.classList.remove('is-scanning');
        if (heroCtaBtn) heroCtaBtn.disabled = false;
        if (editorRunBtn) editorRunBtn.disabled = false;

        landingView.style.display = 'none';
        resultView.classList.add('is-visible');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 350);

    } catch (error) {
      clearTimeout(phaseTimer1);
      clearTimeout(phaseTimer2);
      scanOverlay.classList.remove('is-active');
      editorWrap.classList.remove('is-scanning');
      if (heroCtaBtn) heroCtaBtn.disabled = false;
      if (editorRunBtn) editorRunBtn.disabled = false;
      showError(error.message || `Review request failed. Make sure your backend is running at ${apiBase}`);
    }
  };

  // Trigger Review
  if (heroCtaBtn) heroCtaBtn.addEventListener('click', executeReview);
  if (editorRunBtn) editorRunBtn.addEventListener('click', executeReview);

  // Back to Landing Page Transition
  const returnToLanding = () => {
    resultView.classList.remove('is-visible');
    landingView.style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (heroCode) heroCode.focus();
  };
  if (btnBackLanding) btnBackLanding.addEventListener('click', returnToLanding);
  if (btnBackBottom) btnBackBottom.addEventListener('click', returnToLanding);

  // Copy Full Solution Buttons
  const copyFullSolution = (buttonElement) => {
    if (!currentCorrectedFullCode) return;
    navigator.clipboard.writeText(currentCorrectedFullCode).then(() => {
      const original = buttonElement.innerHTML;
      buttonElement.innerHTML = 'Copied! ✓';
      setTimeout(() => { buttonElement.innerHTML = original; }, 1800);
    });
  };
  if (btnCopyFullCode) btnCopyFullCode.addEventListener('click', () => copyFullSolution(btnCopyFullCode));
  if (btnCopyFullInner) btnCopyFullInner.addEventListener('click', () => copyFullSolution(btnCopyFullInner));
  if (btnCopyBottom) btnCopyBottom.addEventListener('click', () => copyFullSolution(btnCopyBottom));

  // Scroll reveals & Marble Hands Observer
  const footerReveals = document.querySelectorAll('.reveal');
  const hands = document.querySelector('.hands-wrap');
  const newsletter = document.querySelector('.newsletter-form');
  const note = document.querySelector('.newsletter-note');

  if (footerReveals.length > 0) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
    footerReveals.forEach((element) => revealObserver.observe(element));
  }

  if (hands) {
    const handObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => hands.classList.toggle('is-meeting', entry.isIntersecting));
    }, { threshold: 0.34 });
    handObserver.observe(hands);
  }

  // Newsletter
  if (newsletter && note) {
    newsletter.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = newsletter.elements.email;
      if (!email.value || !email.validity.valid) {
        email.focus();
        note.textContent = 'Enter a valid email to join the list.';
        note.classList.remove('is-success');
        return;
      }
      note.textContent = 'You’re on the list. See you in the next build.';
      note.classList.add('is-success');
      newsletter.reset();
    });
  }
})();
