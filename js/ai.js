// AI 연결 (선택): Claude · Gemini · GPT 중 하나의 API 키를 넣으면 AI 기능이 켜진다.
// 키는 이 기기의 브라우저(localStorage)에만 저장되고, 고른 AI 회사로만 전송된다.
const AI = (() => {
  const KEY = 'studycore.ai';
  const PROVIDERS = {
    claude: {
      name: 'Claude', company: 'Anthropic', site: 'https://console.anthropic.com',
      models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'],
    },
    gemini: {
      name: 'Gemini', company: 'Google', site: 'https://aistudio.google.com/apikey',
      models: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    },
    gpt: {
      name: 'GPT', company: 'OpenAI', site: 'https://platform.openai.com/api-keys',
      models: ['gpt-5-mini', 'gpt-5'],
    },
  };

  const settings = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
  const save = (cfg) => localStorage.setItem(KEY, JSON.stringify(cfg));
  const clear = () => localStorage.removeItem(KEY);
  const connected = () => !!settings()?.key;
  const label = () => { const c = settings(); return c ? `${PROVIDERS[c.provider].name} · ${c.model}` : ''; };

  // ---------- 회사별 호출 ----------
  async function callClaude(cfg, system, prompt, maxTokens) {
    // 공식 Anthropic SDK (브라우저에서 직접 호출)
    const { default: Anthropic } = await import('https://esm.sh/@anthropic-ai/sdk');
    const client = new Anthropic({ apiKey: cfg.key, dangerouslyAllowBrowser: true });
    const params = {
      model: cfg.model,
      max_tokens: maxTokens,
      output_config: { effort: 'low' }, // 짧은 피드백·점검이라 low로 충분 (깊이 조절, 모델은 그대로)
      system,
      messages: [{ role: 'user', content: prompt }],
    };
    let res;
    if (/opus|sonnet/.test(cfg.model)) {
      // 안전 분류기가 거절하면 서버가 다른 모델로 자동 재시도
      res = await client.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
    } else {
      res = await client.messages.create(params);
    }
    if (res.stop_reason === 'refusal') throw new Error('AI가 이 요청에는 답하지 않았어요.');
    return res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  }

  async function callGemini(cfg, system, prompt, maxTokens) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: maxTokens },
      }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error?.message || `Gemini 오류 (${r.status})`);
    return (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  }

  async function callGPT(cfg, system, prompt, maxTokens) {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.key}` },
      body: JSON.stringify({
        model: cfg.model,
        max_completion_tokens: maxTokens,
        messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
      }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error?.message || `GPT 오류 (${r.status})`);
    return data.choices?.[0]?.message?.content || '';
  }

  async function ask(system, prompt, maxTokens = 8000) {
    const cfg = settings();
    if (!cfg?.key) throw new Error('AI가 연결되어 있지 않아요.');
    const call = { claude: callClaude, gemini: callGemini, gpt: callGPT }[cfg.provider];
    try {
      return await call(cfg, system, prompt, maxTokens);
    } catch (err) {
      const msg = String(err.message || err);
      if (/401|invalid.*key|api key|authentication/i.test(msg)) throw new Error('API 키가 맞지 않아요. 설정에서 다시 확인해 주세요.');
      if (/429|rate|quota|credit|billing/i.test(msg)) throw new Error('사용 한도에 걸렸어요. 잠시 뒤 다시 하거나, AI 회사 사이트에서 결제·한도를 확인해 주세요.');
      if (/fetch|network|import/i.test(msg)) throw new Error('인터넷 연결을 확인해 주세요.');
      throw new Error(msg);
    }
  }

  // JSON으로 답하게 하고, 앞뒤 군더더기가 있어도 {…} 부분만 꺼낸다
  async function askJSON(system, prompt) {
    const text = await ask(`${system}\n\n반드시 JSON 하나만 출력하세요. 설명이나 코드 블록 표시는 쓰지 마세요.`, prompt);
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end < start) throw new Error('AI 답을 읽지 못했어요. 다시 시도해 주세요.');
    return JSON.parse(text.slice(start, end + 1));
  }

  async function test() {
    const text = await ask('너는 연결 확인용 도우미야.', '"연결 성공"이라고만 답해.', 2000);
    return text.trim();
  }

  // 개념 카드에서 AI에게 줄 '근거 자료'만 추린다 (AI가 이 자료 밖의 내용을 지어내지 않게)
  function cardFacts(card) {
    const lines = [`개념: ${card.title}${card.grade ? ` (${card.grade})` : ''}`, `요약: ${card.summary || ''}`,
      `핵심: ${card.rule_card?.rule || ''} / ${card.rule_card?.signal || ''}`,
      ...(card.worked_example?.steps || []).map((s, i) => `따라하기 ${i + 1}: ${s}`)];
    (card.figures || []).filter((f) => f.type === 'table').forEach((f) => {
      lines.push(`표: ${f.head.join(' | ')}`, ...f.rows.map((r) => `  ${r.join(' | ')}`));
    });
    (card.causality || []).forEach((n) => lines.push(`흐름(${n.kind}): ${n.label}`));
    if (card.keywords) lines.push(`핵심어: ${card.keywords.map((k) => k.split('|')[0]).join(', ')}`);
    return lines.join('\n').replace(/\[\[|\]\]/g, '');
  }

  return { PROVIDERS, settings, save, clear, connected, label, ask, askJSON, test, cardFacts };
})();
