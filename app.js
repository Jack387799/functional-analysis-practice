'use strict';

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'functional-analysis-progress-v1';
const labels = { struggling: '不会', learning: '不熟', mastered: '已掌握' };
const chapters = [
  ['all', '全部题目', '∑'],
  ['first3', '前三章', 'Ⅰ'],
  ['1', '度量空间', 'd'],
  ['2', '连续映射', 'f'],
  ['3', '赋范空间与线性映射', '∥'],
  ['4', 'Hilbert 空间', 'H'],
  ['5', 'Baire 定理及其应用', 'B']
];
const titles = [
  '内部与闭包的基本性质','开闭集与相对拓扑','从旧度量构造新度量','闭包与到集合的距离','加权度量中的开球与闭球',
  '连续映射的等价刻画','多项式空间的正交化','带权空间的最佳逼近','Gram 行列式与距离','Baire 定理与函数极限',
  '真子空间的内部与完备性','逐点收敛与一致有界性','积分近似与泛函范数','闭图像与不连续求导算子','拓扑等价与完备性',
  '函数空间上两种拓扑的比较','有限支撑序列的不完备性','Cauchy 列与无界连续函数','扩张映射与不动点','减少距离与压缩映射',
  '紧集的闭性与有界性','紧集上的一致连续性','紧集上的最值定理','相对紧与全有界','紧空间中的不动点',
  '等度连续族与逐点极限','直径与闭集套','完备空间的等价刻画','集合之和的拓扑性质','连续函数空间的两种范数',
  '趋零序列空间的完备性','加权积分范数与等价性','算子的指数级数','紧空间中的等距映射','多项式上的连续线性泛函',
  '矩阵表示与算子范数','加权范数下的矩阵算子','积分算子的范数','不连续泛函的核与稠密性','求导算子的核与连续性',
  'Neumann 级数与可逆算子','无穷矩阵与有界延拓','矩阵的 Schur 范数','函数乘积的可积性','有限测度下的 Lᵖ 空间',
  '卷积的可积性与范数','内积收敛与范数收敛','Hilbert 空间与等价内积范数','正交补的集合运算','投影算子与正交性',
  '有限支撑序列中的正交补','非完备内积空间中的稠密性','自伴算子的范数','伴随算子的计算','算子核与不变子空间','闭子空间之和的反例'
];
const topicGroups = [
  ['开闭集与闭包',[1,2,4]],['度量的构造',[3,5]],['连续性与拓扑',[6,16]],
  ['完备性',[15,17,18,27,28]],['不动点',[19,20,25]],['紧性',[21,22,23,24,26,34]],
  ['范数与 Banach 空间',[29,30,31,32,33]],['有界线性映射',[35,36,37,38,39,40,41,42,43]],
  ['Lᵖ 空间',[44,45,46]],['内积与正交',[7,8,9,47,48,49,50,51,52]],
  ['伴随算子',[53,54,55,56]],['Baire 与基本定理',[10,11,12,13,14]]
];
let questions = [];
let byId = new Map();
let progress = Object.create(null);
let activeChapter = 'first3';
let mode = 'random';
let activeTopic = 'all';
let deck = [];
let history = [];
let cursor = -1;
let round = 1;
let roundSize = 0;
let drawn = new Set();
let renderVersion = 0;
let toastTimer;

function showNotice(message) {
  $('notice').textContent = message;
  $('notice').hidden = !message;
}
function toast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3500);
}
function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, records: progress }));
  } catch {
    showNotice('浏览器暂时无法保存记录，请使用“导出记录”备份本次进度。');
  }
}
function readRecords(payload) {
  if (!payload || payload.version !== 1 || !payload.records || typeof payload.records !== 'object' || Array.isArray(payload.records)) {
    throw new Error('记录文件格式不正确，请选择从本网站导出的 JSON 文件。');
  }
  const records = Object.create(null);
  for (const [id, record] of Object.entries(payload.records)) {
    if (!byId.has(id) || !record || !Object.hasOwn(labels, record.rating)) continue;
    records[id] = {
      rating: record.rating,
      updatedAt: typeof record.updatedAt === 'string' && Number.isFinite(Date.parse(record.updatedAt))
        ? record.updatedAt : new Date().toISOString()
    };
  }
  return records;
}
function chapterFor(number) {
  if (number <= 5) return '1';
  if (number === 6 || (number >= 15 && number <= 28) || number === 34) return '2';
  if ((number >= 7 && number <= 9) || number >= 47) return '4';
  if (number >= 10 && number <= 14) return '5';
  return '3';
}
function inChapter(question) {
  return activeChapter === 'all' || question.chapter === activeChapter
    || (activeChapter === 'first3' && Number(question.chapter) <= 3);
}
function pool() {
  return questions.filter((question) => inChapter(question)
    && (activeTopic === 'all' || question.topic === activeTopic)
    && (mode !== 'review' || ['struggling', 'learning'].includes(progress[question.id]?.rating)));
}
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function updateStats() {
  const mastered = questions.filter((question) => progress[question.id]?.rating === 'mastered').length;
  $('mastered-count').textContent = mastered + ' / ' + questions.length;
  $('mastered-bar').style.width = (questions.length ? mastered / questions.length * 100 : 0) + '%';
  const id = history[cursor];
  const rating = progress[id]?.rating;
  $('question-state').textContent = labels[rating] || '尚未标记';
  $('question-state').dataset.state = rating || '';
  document.querySelectorAll('[data-rating]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.rating === rating));
    button.disabled = !id;
  });
}
function renderChapters() {
  const nav = $('chapters');
  nav.replaceChildren();
  for (const [id, label, icon] of chapters) {
    const count = questions.filter((question) => id === 'all' || question.chapter === id
      || (id === 'first3' && Number(question.chapter) <= 3)).length;
    const button = document.createElement('button');
    button.className = 'chapter-button' + (id === activeChapter ? ' active' : '');
    button.setAttribute('aria-pressed', String(id === activeChapter));
    const name = document.createElement('span');
    name.className = 'chapter-name';
    const symbol = document.createElement('span');
    symbol.className = 'nav-icon';
    symbol.setAttribute('aria-hidden', 'true');
    symbol.textContent = icon;
    name.append(symbol, document.createTextNode(label));
    const badge = document.createElement('span');
    badge.className = 'count';
    badge.textContent = count;
    button.append(name, badge);
    button.addEventListener('click', () => {
      activeChapter = id;
      activeTopic = 'all';
      renderChapters();
      renderTopics();
      resetPractice();
    });
    nav.append(button);
  }
}
function renderTopics() {
  $('topic').replaceChildren(new Option('全部知识点', 'all'));
  for (const topic of new Set(questions.filter(inChapter).map((question) => question.topic))) {
    $('topic').append(new Option(topic, topic));
  }
  $('topic').value = activeTopic;
}

/* Render text as DOM nodes so imported text never becomes executable HTML.
   Protect math spans before interpreting Markdown punctuation or line breaks. */
function appendInline(parent, text, mathTokens) {
  const tokenPattern = /@@MATH(\d+)@@|\*\*([^*]+)\*\*|\*([^*\n]+)\*/g;
  let position = 0;
  for (const match of text.matchAll(tokenPattern)) {
    parent.append(document.createTextNode(text.slice(position, match.index)));
    if (match[1] !== undefined) {
      const token = mathTokens[Number(match[1])];
      const span = document.createElement(token.display ? 'div' : 'span');
      span.className = token.display ? 'math-display' : 'math-inline';
      span.dataset.tex = token.source;
      span.dataset.display = String(token.display);
      span.textContent = token.display ? '\\[' + token.source + '\\]' : '\\(' + token.source + '\\)';
      parent.append(span);
    } else {
      const element = document.createElement(match[2] ? 'strong' : 'em');
      element.textContent = match[2] || match[3];
      parent.append(element);
    }
    position = match.index + match[0].length;
  }
  parent.append(document.createTextNode(text.slice(position)));
}
function displayText(question, field) {
  let text = question[field];
  if (question.id === 'fa-1' && field === 'solution') {
    text = text.replace('\\[A=\\bigcup_{O\\subset A\\]\n\n开}O', '\\[A=\\bigcup_{\\substack{O\\subset A\\\\ O\\text{ 开}}}O\\]');
  }
  // Repair damaged source delimiters and matrix row breaks in the display layer.
  if (question.id === 'fa-37' && field === 'content') {
    text = text.replace('x_1  x_2', 'x_1 \\\\ x_2').replace('2 & -6  0 & 1', '2 & -6 \\\\ 0 & 1');
  }
  if (question.id === 'fa-52' && field === 'content') {
    text = text.replace(/\\\(H=([\s\S]*?)1\. 验证/, '\\(H=\\{f \\in E: f(1)=0\\}\\) 且 \\(H_0=E_0\\cap H\\).\n\n1. 验证');
  }
  return text;
}
function makeContent(text) {
  const fragment = document.createDocumentFragment();
  const tokens = [];
  const protectedText = text.replace(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)|\$\$([\s\S]*?)\$\$/g, (match, display, inline, dollar) => {
    const index = tokens.length;
    tokens.push({ source: display ?? inline ?? dollar, display: inline === undefined });
    return '@@MATH' + index + '@@';
  });
  let list = null;
  for (const line of protectedText.split(/\r?\n/)) {
    if (!line.trim()) { list = null; continue; }
    const item = line.match(/^\s*(?:(\d+)\.\s+|[-•]\s+)(.*)$/);
    if (item) {
      const type = item[1] ? 'OL' : 'UL';
      if (!list || list.tagName !== type) {
        list = document.createElement(type.toLowerCase());
        if (item[1]) list.start = Number(item[1]);
        fragment.append(list);
      }
      const li = document.createElement('li');
      if (item[1]) li.value = Number(item[1]);
      appendInline(li, item[2], tokens);
      list.append(li);
    } else {
      list = null;
      const paragraph = document.createElement('p');
      appendInline(paragraph, line, tokens);
      fragment.append(paragraph);
    }
  }
  return fragment;
}
function typesetVisible() {
  if (!window.MathJax?.tex2svgPromise) return;
  const version = renderVersion;
  const nodes = [...document.querySelectorAll('.math-content [data-tex]')]
    .filter((node) => !node.closest('[hidden]') && !node.dataset.rendered);
  mathQueue = mathQueue.catch(() => {}).then(async () => {
    for (const node of nodes) {
      if (version !== renderVersion) return;
      if (node.dataset.rendered) continue;
      try {
        const math = await MathJax.tex2svgPromise(node.dataset.tex, { display: node.dataset.display === 'true' });
        if (version !== renderVersion || !node.isConnected) return;
        node.replaceChildren(math);
        node.dataset.rendered = 'true';
      } catch {
        node.classList.add('raw-math');
        node.title = '此处原始公式需核对';
      }
    }
  });
}
let mathQueue = Promise.resolve();
function showCurrent() {
  renderVersion++;
  const question = byId.get(history[cursor]);
  if (!question) return showEmpty();
  $('empty-actions').hidden = true;
  $('practice-controls').hidden = false;
  $('question-title').textContent = question.title;
  $('chapter-tag').textContent = chapters.find(([id]) => id === question.chapter)[1];
  $('question-id').textContent = question.id.toUpperCase();
  $('topic-label').textContent = question.topic;
  $('question-body').replaceChildren(makeContent(displayText(question, 'content')));
  $('solution-body').replaceChildren();
  document.querySelector('.source-note').textContent = question.id === 'fa-1'
    ? '此题原解析存在包含方向、补集和量词的符号疑点，请结合讲义核对。'
    : '解析沿用原题库内容，尚未逐题校订。';
  $('solution-panel').hidden = true;
  $('solution-toggle').textContent = '查看解析';
  $('solution-toggle').setAttribute('aria-expanded', 'false');
  $('solution-toggle').disabled = false;
  $('next').disabled = false;
  $('previous').disabled = cursor <= 0;
  $('session-progress').textContent = '本轮已抽 ' + drawn.size + ' / ' + roundSize;
  $('round-indicator').textContent = '第 ' + round + ' 轮 · 共 ' + pool().length + ' 道可练';
  const url = new URL(location.href);
  url.searchParams.set('question', question.id);
  window.history.replaceState(null, '', url);
  updateStats();
  typesetVisible();
}
function showEmpty() {
  renderVersion++;
  $('question-title').textContent = mode === 'review' ? '当前范围没有薄弱题' : '当前范围没有题目';
  $('question-body').textContent = mode === 'review'
    ? '练习时标记“不会”或“不熟”，题目就会出现在这里。你也可以切换章节或练习模式。'
    : '试着切换章节，或选择其他知识点。';
  $('chapter-tag').textContent = '练习范围';
  $('question-id').textContent = '';
  $('question-state').textContent = '';
  $('topic-label').textContent = '';
  $('solution-panel').hidden = true;
  $('solution-toggle').disabled = true;
  $('solution-toggle').textContent = '查看解析';
  $('solution-toggle').setAttribute('aria-expanded', 'false');
  $('empty-actions').hidden = false;
  $('practice-controls').hidden = true;
  $('session-progress').textContent = '本轮 0 / 0';
  $('round-indicator').textContent = '共 0 道可练';
  const url = new URL(location.href);
  url.searchParams.delete('question');
  window.history.replaceState(null, '', url);
}
function nextQuestion() {
  if (cursor < history.length - 1) {
    cursor++;
    showCurrent();
    return;
  }
  const available = pool();
  if (!available.length) return showEmpty();
  const eligible = new Set(available.map((question) => question.id));
  deck = deck.filter((id) => eligible.has(id));
  if (!deck.length) {
    if (drawn.size) {
      round++;
      toast('本轮练习完成，开始第 ' + round + ' 轮。');
    }
    drawn = new Set();
    roundSize = available.length;
    deck = available.map((question) => question.id);
    if (mode !== 'ordered') deck = shuffle(deck);
    const current = history[cursor];
    if (deck.length > 1 && deck[0] === current) [deck[0], deck[1]] = [deck[1], deck[0]];
  }
  const id = deck.shift();
  drawn.add(id);
  history.push(id);
  cursor = history.length - 1;
  showCurrent();
}
function resetPractice(initialId) {
  history = [];
  cursor = -1;
  deck = [];
  drawn = new Set();
  round = 1;
  roundSize = 0;
  $('scope-title').textContent = chapters.find(([id]) => id === activeChapter)[1];
  if (initialId && pool().some((question) => question.id === initialId)) {
    const available = pool();
    roundSize = available.length;
    deck = available.filter((question) => question.id !== initialId).map((question) => question.id);
    if (mode !== 'ordered') deck = shuffle(deck);
    history = [initialId];
    cursor = 0;
    drawn.add(initialId);
    showCurrent();
  } else nextQuestion();
}
$('next').addEventListener('click', nextQuestion);
$('previous').addEventListener('click', () => {
  if (cursor > 0) { cursor--; showCurrent(); }
});
$('mode').addEventListener('change', (event) => {
  mode = event.target.value;
  resetPractice();
});
$('topic').addEventListener('change', (event) => {
  activeTopic = event.target.value;
  resetPractice();
});
$('show-all').addEventListener('click', () => {
  activeChapter = 'all';
  activeTopic = 'all';
  mode = 'random';
  $('mode').value = mode;
  renderChapters();
  renderTopics();
  resetPractice();
});
$('solution-toggle').addEventListener('click', () => {
  const question = byId.get(history[cursor]);
  if (!question) return;
  const show = $('solution-panel').hidden;
  $('solution-panel').hidden = !show;
  $('solution-toggle').textContent = show ? '收起解析' : '查看解析';
  $('solution-toggle').setAttribute('aria-expanded', String(show));
  if (show) {
    $('solution-body').replaceChildren(makeContent(displayText(question, 'solution')));
    typesetVisible();
  }
});
document.querySelectorAll('[data-rating]').forEach((button) => {
  button.addEventListener('click', () => {
    const id = history[cursor];
    if (!id) return;
    if (progress[id]?.rating === button.dataset.rating) {
      delete progress[id];
    } else {
      progress[id] = { rating: button.dataset.rating, updatedAt: new Date().toISOString() };
    }
    saveProgress();
    updateStats();
  });
});
$('export-progress').addEventListener('click', () => {
  const payload = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), records: progress }, null, 2);
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = '泛函练习记录-' + new Date().toISOString().slice(0, 10) + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('复习记录已导出。');
});
$('import-progress').addEventListener('click', () => $('import-file').click());
$('import-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error('记录文件过大，请选择本网站导出的 JSON 文件。');
    const incoming = readRecords(JSON.parse(await file.text()));
    for (const [id, record] of Object.entries(incoming)) {
      if (!progress[id] || Date.parse(record.updatedAt) >= Date.parse(progress[id].updatedAt)) progress[id] = record;
    }
    saveProgress();
    updateStats();
    resetPractice();
    toast('已合并 ' + Object.keys(incoming).length + ' 道题的记录。');
  } catch (error) {
    toast(error instanceof SyntaxError ? '无法读取 JSON，请选择有效的记录文件。' : error.message);
  } finally { event.target.value = ''; }
});
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  try {
    progress = event.newValue ? readRecords(JSON.parse(event.newValue)) : Object.create(null);
    updateStats();
  } catch { /* Keep the current valid records when another tab writes invalid data. */ }
});
window.addEventListener('math-ready', () => {
  $('math-notice').hidden = true;
  typesetVisible();
});
$('math-engine').addEventListener('error', () => {
  $('math-notice').textContent = '公式组件暂时未能加载，当前显示 LaTeX 原文。请检查网络后刷新页面。';
  $('math-notice').hidden = false;
});
async function loadQuestions() {
  showNotice('');
  try {
    const response = await fetch('questions.json');
    if (!response.ok) throw new Error('题库读取失败，请稍后重试。');
    const data = await response.json();
    if (!data.questions || typeof data.questions !== 'object') throw new Error('题库格式不正确。');
    questions = Object.values(data.questions).map((question) => {
      const number = Number(question.id.split('-')[1]);
      const topic = topicGroups.find(([, ids]) => ids.includes(number))?.[0] || '综合练习';
      if (!question.content || typeof question.solution !== 'string') throw new Error('有题目缺少题干或解析。');
      return { ...question, number, chapter: chapterFor(number), title: titles[number - 1] || question.id, topic };
    }).sort((a, b) => a.number - b.number);
    byId = new Map(questions.map((question) => [question.id, question]));
    if (byId.size !== questions.length || !questions.length) throw new Error('题库包含重复编号或没有题目。');
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) progress = readRecords(JSON.parse(saved));
    } catch { showNotice('暂时无法读取旧练习记录，可以通过“导入记录”恢复备份。'); }
    const initialId = new URL(location.href).searchParams.get('question');
    if (byId.has(initialId)) activeChapter = byId.get(initialId).chapter;
    renderChapters();
    renderTopics();
    resetPractice(initialId);
    updateStats();
  } catch (error) {
    $('question-title').textContent = '暂时无法载入题库';
    $('question-body').textContent = error.message;
    $('empty-actions').hidden = false;
    $('retry-load').hidden = false;
    $('show-all').hidden = true;
    $('practice-controls').hidden = true;
    $('round-indicator').textContent = '连接失败';
  }
}
$('retry-load').addEventListener('click', () => {
  $('retry-load').hidden = true;
  $('show-all').hidden = false;
  loadQuestions();
});
loadQuestions();
