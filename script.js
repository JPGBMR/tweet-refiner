(() => {
  const MAX = 280;

  const draftInput = document.getElementById('draftInput');
  const charBar    = document.getElementById('charBar');
  const charCount  = document.getElementById('charCount');
  const wordCount  = document.getElementById('wordCount');
  const toneRow    = document.getElementById('toneRow');
  const refineBtn  = document.getElementById('refineBtn');
  const readScore  = document.getElementById('readScore');
  const hookScore  = document.getElementById('hookScore');
  const engScore   = document.getElementById('engScore');
  const variantsEl = document.getElementById('variants');
  const hashtagList = document.getElementById('hashtagList');

  let selectedTone = 'original';

  // ── Tone templates ─────────────────────────────────────────────────────────
  const TRANSFORMS = {
    professional: (t) => {
      const trimmed = t.trim().replace(/!/g, '.').replace(/\s{2,}/g, ' ');
      const first = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
      return [
        `${first}\n\nSharing this with your network? Repost if it resonates.`,
        `Key insight: ${first}`,
      ];
    },
    casual: (t) => {
      const lower = t.trim().toLowerCase();
      return [
        `ok so ${lower} 👀`,
        `not gonna lie... ${lower}\n\nthoughts? 🤔`,
      ];
    },
    witty: (t) => {
      const core = t.trim().replace(/\.$/, '');
      return [
        `${core} (nobody talks about this)`,
        `Hot take: ${core}.\n\nFight me.`,
      ];
    },
    punchy: (t) => {
      const sentences = t.trim().split(/[.!?]+/).filter(Boolean).map(s => s.trim());
      const first = sentences[0] || t.trim();
      return [
        `${first.toUpperCase()}.`,
        sentences.slice(0, 2).join('.\n') + '.',
      ];
    },
    original: (t) => [t.trim()],
  };

  // ── Scoring heuristics ─────────────────────────────────────────────────────
  function scoreReadability(text) {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const avgWordLen = words.reduce((s, w) => s + w.length, 0) / (words.length || 1);
    const score = Math.max(1, Math.min(10, Math.round(10 - avgWordLen * 0.8 + (text.includes('\n') ? 1 : 0))));
    return score;
  }

  function scoreHook(text) {
    const t = text.toLowerCase();
    let score = 5;
    if (/^(not gonna|hot take|unpopular opinion|nobody|secret|thread|ok so)/i.test(t)) score += 2;
    if (/\?/.test(t)) score += 1;
    if (/\d/.test(t)) score += 1;
    if (text.length < 80) score -= 1;
    return Math.max(1, Math.min(10, score));
  }

  function scoreEngagement(text) {
    let score = 5;
    if (text.includes('\n')) score += 1;
    const emojiCount = (text.match(/[\p{Emoji}]/gu) || []).length;
    score += Math.min(2, emojiCount);
    if (text.includes('?')) score += 1;
    if (text.length > 200) score -= 1;
    if (text.length < 40) score -= 1;
    return Math.max(1, Math.min(10, score));
  }

  // ── Hashtag suggestion ─────────────────────────────────────────────────────
  const TOPIC_TAGS = {
    ai: ['#AI', '#MachineLearning', '#GenerativeAI'],
    startup: ['#StartupLife', '#Entrepreneurship', '#Founder'],
    code: ['#Programming', '#SoftwareDevelopment', '#100DaysOfCode'],
    design: ['#UXDesign', '#ProductDesign', '#UI'],
    marketing: ['#GrowthHacking', '#ContentMarketing', '#B2B'],
    data: ['#DataScience', '#Analytics', '#BigData'],
    productivity: ['#Productivity', '#WorkSmarter', '#Mindset'],
  };

  function suggestHashtags(text) {
    const t = text.toLowerCase();
    const tags = new Set();
    if (/\bai\b|llm|gpt|claude|neural|model/.test(t)) TOPIC_TAGS.ai.forEach(x => tags.add(x));
    if (/startup|founder|saas|product|launch/.test(t)) TOPIC_TAGS.startup.forEach(x => tags.add(x));
    if (/code|dev|engineer|bug|api|software/.test(t)) TOPIC_TAGS.code.forEach(x => tags.add(x));
    if (/design|ux|ui|figma|user/.test(t)) TOPIC_TAGS.design.forEach(x => tags.add(x));
    if (/market|seo|content|funnel|growth/.test(t)) TOPIC_TAGS.marketing.forEach(x => tags.add(x));
    if (/data|analyt|dashboard|metric/.test(t)) TOPIC_TAGS.data.forEach(x => tags.add(x));
    if (!tags.size) TOPIC_TAGS.productivity.forEach(x => tags.add(x));
    return [...tags].slice(0, 6);
  }

  // ── Update live metrics ────────────────────────────────────────────────────
  function updateMeta() {
    const text = draftInput.value;
    const len  = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const pct  = Math.min(100, (len / MAX) * 100);

    charCount.textContent = `${len} / ${MAX}`;
    wordCount.textContent = `${words} words`;

    charBar.style.width = pct + '%';
    charBar.className = 'char-bar' + (pct >= 100 ? ' error' : pct >= 85 ? ' warn' : '');
  }

  // ── Tone buttons ───────────────────────────────────────────────────────────
  toneRow.querySelectorAll('.tone-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      toneRow.querySelectorAll('.tone-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedTone = btn.dataset.tone;
    });
  });

  // ── Generate ──────────────────────────────────────────────────────────────
  refineBtn.addEventListener('click', () => {
    const text = draftInput.value.trim();
    if (!text) return;

    readScore.textContent = scoreReadability(text) + '/10';
    hookScore.textContent = scoreHook(text) + '/10';
    engScore.textContent  = scoreEngagement(text) + '/10';

    const variants = (TRANSFORMS[selectedTone] || TRANSFORMS.original)(text);

    variantsEl.innerHTML = variants.map((v, i) => {
      const label = selectedTone === 'original' ? 'Original' : `${selectedTone.charAt(0).toUpperCase() + selectedTone.slice(1)} ${i + 1}`;
      const safe  = v.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `
        <div class="variant">
          <div class="variant-text">${safe.replace(/\n/g, '<br>')}</div>
          <div class="variant-footer">
            <span class="variant-tag">${label} · ${v.length} chars</span>
            <button class="copy-btn" data-text="${encodeURIComponent(v)}">Copy</button>
          </div>
        </div>`;
    }).join('');

    variantsEl.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        navigator.clipboard.writeText(decodeURIComponent(btn.dataset.text)).catch(() => {});
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
      });
    });

    const tags = suggestHashtags(text);
    hashtagList.innerHTML = tags.map(t => `<span class="hashtag">${t}</span>`).join('');
  });

  draftInput.addEventListener('input', updateMeta);
  updateMeta();
})();
