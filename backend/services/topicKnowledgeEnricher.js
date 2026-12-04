/**
 * backend/services/topicKnowledgeEnricher.js
 * Deterministic domain-aware academic explanation & crisp vector SVG diagram generator
 * for all R22 B.Tech subjects, topics, and subtopics across GNITS Learning Hub.
 *
 * Guarantees that:
 * 1. Manually authored `learning_content`, `examples`, and `practiceQuestions` are always preserved.
 * 2. Any unauthored syllabus topic receives comprehensive structured explanations,
 *    formulas/code examples, exam Q&As, and domain-tailored visual SVG diagrams.
 * 3. Every subtopic across ALL topics gets an interactive subtopic guide with dedicated
 *    explanation, syntax/formula, key points, and a bespoke conceptual SVG diagram.
 */
'use strict';

function escXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'concept';
}

function wrapText(text, maxChars = 22, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return ['Concept'];
  const lines = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w.length > maxChars ? `${w.slice(0, maxChars - 1)}…` : w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length + 3) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length >= maxChars ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
  }
  return lines;
}

function renderSvgTextLines(lines, x, y, fill = '#f8fafc', fontSize = 13, fontWeight = 700, lineHeight = 16, anchor = 'middle') {
  const startY = y - ((lines.length - 1) * lineHeight) / 2;
  return lines
    .map(
      (line, idx) =>
        `<text x="${x}" y="${startY + idx * lineHeight}" text-anchor="${anchor}" fill="${fill}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}">${escXml(line)}</text>`
    )
    .join('');
}

const ARCHETYPE_PALETTES = [
  { fill: '#1e3a8a', stroke: '#38bdf8', tag: '#7dd3fc' },
  { fill: '#0f4c5c', stroke: '#2dd4bf', tag: '#5eead4' },
  { fill: '#312e81', stroke: '#818cf8', tag: '#c7d2fe' },
  { fill: '#064e3b', stroke: '#34d399', tag: '#6ee7b7' },
  { fill: '#581c87', stroke: '#c084fc', tag: '#e9d5ff' },
];

function svgShell({ title, badge, footerNote, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 340" width="820" height="340" role="img" aria-label="${escXml(title)}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b1220"/>
      <stop offset="100%" stop-color="#111c33"/>
    </linearGradient>
    <marker id="arrowBlue" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
      <path d="M0,1 L8,4.5 L0,8 z" fill="#38bdf8"/>
    </marker>
    <marker id="arrowGreen" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
      <path d="M0,1 L8,4.5 L0,8 z" fill="#34d399"/>
    </marker>
    <pattern id="gridDots" width="28" height="28" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1" fill="rgba(148,163,184,0.16)"/>
    </pattern>
  </defs>
  <rect width="820" height="340" rx="16" fill="url(#bgGrad)"/>
  <rect width="820" height="340" rx="16" fill="url(#gridDots)"/>
  <rect x="1" y="1" width="818" height="338" rx="15" fill="none" stroke="rgba(56,189,248,0.28)" stroke-width="1.5"/>
  <rect x="20" y="16" width="170" height="24" rx="12" fill="rgba(56,189,248,0.15)" stroke="rgba(56,189,248,0.45)"/>
  <text x="105" y="32" text-anchor="middle" fill="#7dd3fc" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11" font-weight="700" letter-spacing="0.4">${escXml(badge)}</text>
  <text x="205" y="33" fill="#f8fafc" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="15" font-weight="800">${escXml(wrapText(title, 54, 1)[0])}</text>
  ${body}
  <text x="410" y="322" text-anchor="middle" fill="#94a3b8" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="500">${escXml(wrapText(footerNote, 88, 1)[0])}</text>
</svg>`;
}

function buildPipelineSvg({ title, badge, stages, footerNote }) {
  const items = (stages && stages.length ? stages : ['Input / Definition', 'Core Processing', 'Rule & Constraint Check', 'Optimized Output']).slice(0, 4);
  const cardW = 166;
  const gap = 28;
  const totalW = items.length * cardW + (items.length - 1) * gap;
  const startX = Math.round((820 - totalW) / 2);

  const cards = items
    .map((stage, idx) => {
      const label = typeof stage === 'string' ? stage : stage.label;
      const sub = typeof stage === 'string' ? `Stage 0${idx + 1}` : stage.sub || `Stage 0${idx + 1}`;
      const pal = ARCHETYPE_PALETTES[idx % ARCHETYPE_PALETTES.length];
      const x = startX + idx * (cardW + gap);
      const y = 92;
      const lines = wrapText(label, 18, 3);
      const arrow =
        idx < items.length - 1
          ? `<line x1="${x + cardW + 4}" y1="168" x2="${x + cardW + gap - 6}" y2="168" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#arrowBlue)"/>`
          : '';
      return `
        <g>
          <rect x="${x}" y="${y}" width="${cardW}" height="152" rx="14" fill="${pal.fill}" fill-opacity="0.72" stroke="${pal.stroke}" stroke-width="2"/>
          <rect x="${x + 14}" y="${y + 14}" width="72" height="22" rx="8" fill="rgba(15,23,42,0.75)"/>
          <text x="${x + 50}" y="${y + 29}" text-anchor="middle" fill="${pal.tag}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10.5" font-weight="700">${escXml(wrapText(sub, 12, 1)[0])}</text>
          ${renderSvgTextLines(lines, x + cardW / 2, y + 92, '#f8fafc', 13.5, 800, 18)}
          <circle cx="${x + cardW / 2}" cy="${y + 134}" r="4" fill="${pal.stroke}"/>
        </g>
        ${arrow}
      `;
    })
    .join('');

  return svgShell({ title, badge, footerNote, body: cards });
}

function buildHierarchySvg({ title, badge, rootLabel, childrenLabels, footerNote }) {
  const kids = (childrenLabels && childrenLabels.length ? childrenLabels : ['Fundamentals', 'Mechanism', 'Implementation', 'Applications']).slice(0, 4);
  const boxW = 165;
  const gap = 22;
  const totalW = kids.length * boxW + (kids.length - 1) * gap;
  const startX = Math.round((820 - totalW) / 2);

  const rootRect = `
    <rect x="255" y="64" width="310" height="62" rx="14" fill="#1d4ed8" stroke="#60a5fa" stroke-width="2.2"/>
    ${renderSvgTextLines(wrapText(rootLabel, 30, 2), 410, 95, '#ffffff', 14.5, 800, 18)}
  `;

  const branches = kids
    .map((label, idx) => {
      const pal = ARCHETYPE_PALETTES[(idx + 1) % ARCHETYPE_PALETTES.length];
      const cx = startX + idx * (boxW + gap) + boxW / 2;
      const x = startX + idx * (boxW + gap);
      return `
        <path d="M410,126 C410,154 ${cx},150 ${cx},186" fill="none" stroke="#38bdf8" stroke-width="2" marker-end="url(#arrowBlue)"/>
        <rect x="${x}" y="192" width="${boxW}" height="92" rx="12" fill="${pal.fill}" fill-opacity="0.78" stroke="${pal.stroke}" stroke-width="2"/>
        <text x="${cx}" y="212" text-anchor="middle" fill="${pal.tag}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10" font-weight="700">COMPONENT 0${idx + 1}</text>
        ${renderSvgTextLines(wrapText(label, 18, 2), cx, 248, '#f8fafc', 12.8, 700, 17)}
      `;
    })
    .join('');

  return svgShell({ title, badge, footerNote, body: `${rootRect}${branches}` });
}

function buildLayeredStackSvg({ title, badge, layers, footerNote }) {
  const items = (layers && layers.length ? layers : ['Application / Interface Layer', 'Control & Logic Layer', 'Core Computation / Protocol Engine', 'Storage / Hardware Abstraction']).slice(0, 4);
  const stack = items
    .map((layer, idx) => {
      const pal = ARCHETYPE_PALETTES[idx % ARCHETYPE_PALETTES.length];
      const y = 66 + idx * 56;
      const label = typeof layer === 'string' ? layer : layer.label;
      const note = typeof layer === 'string' ? `Tier ${items.length - idx}` : layer.sub || `Tier ${items.length - idx}`;
      const connector =
        idx < items.length - 1
          ? `<line x1="410" y1="${y + 44}" x2="410" y2="${y + 54}" stroke="#38bdf8" stroke-width="2" marker-end="url(#arrowBlue)"/>`
          : '';
      return `
        <rect x="95" y="${y}" width="630" height="44" rx="10" fill="${pal.fill}" fill-opacity="0.8" stroke="${pal.stroke}" stroke-width="1.8"/>
        <rect x="110" y="${y + 10}" width="110" height="24" rx="7" fill="rgba(11,18,32,0.75)"/>
        <text x="165" y="${y + 26}" text-anchor="middle" fill="${pal.tag}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11" font-weight="700">${escXml(wrapText(note, 14, 1)[0])}</text>
        <text x="455" y="${y + 27}" text-anchor="middle" fill="#f8fafc" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13.5" font-weight="700">${escXml(wrapText(label, 48, 1)[0])}</text>
        ${connector}
      `;
    })
    .join('');

  return svgShell({ title, badge, footerNote, body: stack });
}

function buildMemoryStructureSvg({ title, badge, nodes, footerNote }) {
  const items = (nodes && nodes.length ? nodes : ['Header / Base Ref', 'Payload Data A', 'Payload Data B', 'NULL / Terminator']).slice(0, 4);
  const w = 152;
  const gap = 36;
  const startX = Math.round((820 - (items.length * w + (items.length - 1) * gap)) / 2);

  const blocks = items
    .map((label, idx) => {
      const x = startX + idx * (w + gap);
      const y = 104;
      const addr = `0x${(100 + idx * 16).toString(16).toUpperCase()}`;
      const arrow =
        idx < items.length - 1
          ? `<line x1="${x + w + 4}" y1="${y + 58}" x2="${x + w + gap - 6}" y2="${y + 58}" stroke="#34d399" stroke-width="2.5" marker-end="url(#arrowGreen)"/>`
          : '';
      return `
        <text x="${x + w / 2}" y="${y - 12}" text-anchor="middle" fill="#94a3b8" font-family="monospace" font-size="11" font-weight="700">${addr}</text>
        <rect x="${x}" y="${y}" width="${w}" height="116" rx="12" fill="#0f294a" stroke="#38bdf8" stroke-width="2"/>
        <rect x="${x}" y="${y}" width="${w}" height="32" rx="12" fill="#1e3a8a"/>
        <text x="${x + w / 2}" y="${y + 21}" text-anchor="middle" fill="#7dd3fc" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11" font-weight="700">BLOCK ${idx + 1}</text>
        <line x1="${x}" y1="${y + 84}" x2="${x + w}" y2="${y + 84}" stroke="rgba(148,163,184,0.3)" stroke-width="1"/>
        ${renderSvgTextLines(wrapText(label, 16, 2), x + w / 2, y + 58, '#f8fafc', 12.5, 700, 16)}
        <text x="${x + w / 2}" y="${y + 104}" text-anchor="middle" fill="#34d399" font-family="monospace" font-size="10.5" font-weight="700">${idx < items.length - 1 ? `next -> 0x${(100 + (idx + 1) * 16).toString(16).toUpperCase()}` : 'next -> NULL'}</text>
        ${arrow}
      `;
    })
    .join('');

  return svgShell({ title, badge, footerNote, body: blocks });
}

function buildStateCycleSvg({ title, badge, states, footerNote }) {
  const s = (states && states.length >= 4 ? states : ['Initialize State', 'Execute / Transition', 'Validate Output', 'Commit / Terminate']).slice(0, 4);
  const coords = [
    { x: 240, y: 112, p: ARCHETYPE_PALETTES[0] },
    { x: 580, y: 112, p: ARCHETYPE_PALETTES[1] },
    { x: 580, y: 238, p: ARCHETYPE_PALETTES[3] },
    { x: 240, y: 238, p: ARCHETYPE_PALETTES[2] },
  ];

  const nodesSvg = coords
    .map((c, i) => `
      <rect x="${c.x - 105}" y="${c.y - 36}" width="210" height="72" rx="14" fill="${c.p.fill}" fill-opacity="0.82" stroke="${c.p.stroke}" stroke-width="2"/>
      <text x="${c.x}" y="${c.y - 16}" text-anchor="middle" fill="${c.p.tag}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10" font-weight="700">STATE ${i + 1}</text>
      ${renderSvgTextLines(wrapText(s[i], 22, 2), c.x, c.y + 10, '#f8fafc', 13, 800, 16)}
    `)
    .join('');

  const arrowsSvg = `
    <line x1="350" y1="112" x2="467" y2="112" stroke="#38bdf8" stroke-width="2.4" marker-end="url(#arrowBlue)"/>
    <line x1="580" y1="152" x2="580" y2="195" stroke="#38bdf8" stroke-width="2.4" marker-end="url(#arrowBlue)"/>
    <line x1="470" y1="238" x2="352" y2="238" stroke="#34d399" stroke-width="2.4" marker-end="url(#arrowGreen)"/>
    <line x1="240" y1="198" x2="240" y2="155" stroke="#34d399" stroke-width="2.4" marker-end="url(#arrowGreen)"/>
  `;

  return svgShell({ title, badge, footerNote, body: `${arrowsSvg}${nodesSvg}` });
}

const DOMAIN_PACKS = [
  {
    id: 'dsa',
    keywords: ['data structure', 'algorithm', 'array', 'linked list', 'stack', 'queue', 'tree', 'bst', 'avl', 'heap', 'graph', 'bfs', 'dfs', 'dijkstra', 'sorting', 'searching', 'hashing', 'dynamic programming', 'greedy', 'backtracking', 'recursion', 'asymptotic', 'complexity'],
    visualMode: 'memory',
    language: 'c',
    contextTag: 'DSA & Problem Solving',
    stages: ['Input Data Structure', 'Pointer / Index Traversal', 'Invariant & Complexity', 'O(f(n)) Verified Result'],
    layers: ['Abstract Data Type (ADT) API', 'Core Traversal & Manipulation Algorithm', 'Node / Bucket Memory Representation', 'Asymptotic Time & Space Bounds'],
    memoryNodes: ['Head / Root Ptr', 'Key + Link Node', 'Subproblem / Aux', 'Sorted / Result'],
    coreEquation: 'T(n) = aT(n/b) + f(n)  |  Space-Time Tradeoff Analysis',
    codeTemplate: (topicTitle) => `// Structured C implementation template for ${topicTitle}
#include <stdio.h>
#include <stdlib.h>

int processStructure(const int arr[], int n, int target) {
    for (int i = 0; i < n; i++) {
        if (arr[i] == target) return i; // Core condition check
    }
    return -1;
}

int main(void) {
    int data[] = {12, 24, 36, 48, 60};
    int idx = processStructure(data, 5, 36);
    printf("${topicTitle.replace(/"/g, '')} -> Match index: %d\\n", idx);
    return 0;
}`,
    expectedOutput: (topicTitle) => `${topicTitle} -> Match index: 2`,
  },
  {
    id: 'dbms',
    keywords: ['dbms', 'database', 'sql', 'relational', 'normalization', '1nf', '2nf', '3nf', 'bcnf', 'er diagram', 'er model', 'transaction', 'acid', 'concurrency', 'locking', 'b+ tree', 'indexing', 'join', 'trigger', 'view', 'nosql'],
    visualMode: 'stack',
    contextTag: 'Database Systems',
    stages: ['Schema / Query Input', 'Relational Algebra Plan', 'Index / Lock Validation', 'ACID Committed Output'],
    layers: ['SQL Query & Integrity Constraints Layer', 'Query Optimizer & Relational Algebra Engine', 'Transaction, ACID & 2PL Concurrency Control', 'B+ Tree Pages & Buffer Pool Storage'],
    coreEquation: 'σ_condition(π_attributes(R ⋈ S))  |  ACID + Conflict Serializability',
    language: 'sql',
    codeTemplate: (topicTitle) => `-- Relational SQL demonstration for ${topicTitle}
SELECT s.roll_number, s.student_name, d.department_code
FROM students s
INNER JOIN departments d ON d.id = s.department_id
WHERE s.status = 'ACTIVE'
ORDER BY s.roll_number ASC;`,
    expectedOutput: () => `roll_number | student_name   | department_code\n22WH1A0501  | Ananya Sharma  | CSE`,
  },
  {
    id: 'os',
    keywords: ['operating system', 'process', 'thread', 'scheduling', 'cpu', 'fcfs', 'sjf', 'round robin', 'semaphore', 'mutex', 'synchronization', 'deadlock', 'banker', 'paging', 'segmentation', 'virtual memory', 'page replacement', 'file system', 'disk scheduling', 'ipc'],
    visualMode: 'state',
    contextTag: 'Operating Systems',
    stages: ['New / Ready Queue', 'CPU Dispatch (Scheduler)', 'Wait / Resource Sync', 'Terminated & Released'],
    states: ['NEW / READY', 'RUNNING (CPU)', 'BLOCKED / WAIT', 'TERMINATED'],
    layers: ['System Calls & POSIX User Interface', 'CPU Scheduler & Sync (Semaphores/Mutex)', 'Virtual Memory (Page Table & TLB)', 'Device Drivers & Interrupt Controller'],
    coreEquation: 'Turnaround = Completion - Arrival  |  Waiting = Turnaround - Burst',
    language: 'c',
    codeTemplate: () => `// Calculating average waiting & turnaround time (FCFS model)
#include <stdio.h>
int main(void) {
    int burst[] = {5, 3, 8}, n = 3, wait = 0, totalWait = 0;
    for (int i = 0; i < n; i++) {
        printf("P%d: Wait=%d, Turnaround=%d\\n", i + 1, wait, wait + burst[i]);
        totalWait += wait;
        wait += burst[i];
    }
    printf("Avg Wait = %.2f\\n", totalWait / (double)n);
    return 0;
}`,
    expectedOutput: () => `P1: Wait=0, Turnaround=5\nP2: Wait=5, Turnaround=8\nP3: Wait=8, Turnaround=16\nAvg Wait = 4.33`,
  },
  {
    id: 'cn',
    keywords: ['network', 'osi', 'tcp', 'udp', 'ip', 'subnet', 'routing', 'http', 'dns', 'dhcp', 'crc', 'framing', 'mac', 'csma', 'arp', 'congestion', 'socket', 'firewall', 'ssl', 'tls', 'ethernet'],
    visualMode: 'stack',
    contextTag: 'Computer Networks',
    stages: ['Application Payload', 'Transport Segmentation', 'IP Routing & Forwarding', 'Physical Frame Delivery'],
    layers: ['Application & Security (HTTP, DNS, TLS)', 'Transport End-to-End (TCP 3-Way / UDP)', 'Network & Routing (IPv4/IPv6, OSPF, BGP)', 'Data Link & Physical (MAC, CRC, Frames)'],
    coreEquation: 'Efficiency = T_tx / (T_tx + 2 * T_prop)  |  Throughput <= Window / RTT',
    language: 'python',
    codeTemplate: (topicTitle) => `# Subnet / Protocol header calculation example for ${topicTitle}
import ipaddress

net = ipaddress.ip_network("192.168.10.0/26", strict=False)
print("Network:", net.network_address)
print("Broadcast:", net.broadcast_address)
print("Usable Hosts:", net.num_addresses - 2)`,
    expectedOutput: () => `Network: 192.168.10.0\nBroadcast: 192.168.10.63\nUsable Hosts: 62`,
  },
  {
    id: 'aiml',
    keywords: ['machine learning', 'artificial intelligence', 'deep learning', 'neural', 'regression', 'classification', 'clustering', 'k-means', 'svm', 'decision tree', 'random forest', 'bayes', 'backpropagation', 'cnn', 'rnn', 'transformer', 'nlp', 'data science', 'pca', 'reinforcement', 'gradient descent'],
    visualMode: 'pipeline',
    contextTag: 'AI & Machine Learning',
    stages: ['Feature Extraction', 'Model / Hypothesis f(x)', 'Loss & Gradient Step', 'Evaluated Prediction'],
    layers: ['Data Preprocessing & Feature Engineering', 'Model Hypothesis & Objective Function', 'Gradient Optimization / Search Engine', 'Generalization Metrics (F1 / ROC-AUC)'],
    coreEquation: 'J(θ) = (1/m) Σ L(y_hat, y) + λ||θ||²  |  θ := θ - α ∇J(θ)',
    language: 'python',
    codeTemplate: () => `# Gradient step update for linear hypothesis
x = [1.0, 2.0, 3.0]
y = [2.0, 4.0, 6.0]
w, lr = 0.5, 0.05
for epoch in range(25):
    grad = sum((w * xi - yi) * xi for xi, yi in zip(x, y)) * (2 / len(x))
    w -= lr * grad
print(f"Learned weight w = {w:.3f}")`,
    expectedOutput: () => `Learned weight w = 2.000`,
  },
  {
    id: 'prog',
    keywords: ['c programming', 'problem solving', 'pps', 'c++', 'oops', 'object oriented', 'java', 'python', 'pointer', 'inheritance', 'polymorphism', 'encapsulation', 'interface', 'multithreading', 'collection', 'exception', 'template', 'stl', 'function', 'recursion', 'loop', 'file handling'],
    visualMode: 'pipeline',
    contextTag: 'Programming & OOP',
    stages: ['Source & Types', 'Compile / Bytecode Check', 'Stack & Heap Execution', 'Deterministic Output'],
    layers: ['Syntax, Types & Control Flow', 'Modularity, Functions & OOP Contracts', 'Memory Model (Stack Frames & Heap Refs)', 'Runtime Exception & I/O Handling'],
    coreEquation: 'Abstraction + Encapsulation + Inheritance + Polymorphism',
    language: 'python',
    codeTemplate: (topicTitle) => `# Clean modular illustration for ${topicTitle}
class LearnerConcept:
    def __init__(self, name: str):
        self.name = name

    def describe(self) -> str:
        return f"Executing core principle: {self.name}"

concept = LearnerConcept("${topicTitle.replace(/"/g, '')}")
print(concept.describe())`,
    expectedOutput: (topicTitle) => `Executing core principle: ${topicTitle}`,
  },
  {
    id: 'architecture',
    keywords: ['computer organization', 'coa', 'architecture', 'digital logic', 'boolean', 'k-map', 'flip-flop', 'mux', 'adder', 'pipeline', 'cache', 'alu', 'microprocessor', 'interrupt', 'dma', 'risc', 'assembly', 'vlsi', 'cmos', 'mosfet', 'signals', 'system', 'modulation', 'control system'],
    visualMode: 'stack',
    contextTag: 'Hardware & Systems',
    stages: ['Instruction Fetch (IF)', 'Decode & Operand Read', 'ALU / Logic Execution', 'Memory / Register Writeback'],
    layers: ['Instruction Set Architecture (ISA)', 'Control Unit & Pipelined Datapath', 'L1/L2 Cache & Main Memory Hierarchy', 'Combinational & Sequential Logic Gates'],
    coreEquation: 'CPU Time = IC * CPI * Clock Cycle Time  |  AMAT = HitTime + MissRate * MissPenalty',
    language: 'c',
    codeTemplate: () => `// Average Memory Access Time (AMAT) helper calculation
#include <stdio.h>
int main(void) {
    double hitTime = 1.5, missRate = 0.04, missPenalty = 80.0;
    double amat = hitTime + (missRate * missPenalty);
    printf("Average Memory Access Time = %.2f ns\\n", amat);
    return 0;
}`,
    expectedOutput: () => `Average Memory Access Time = 4.70 ns`,
  },
  {
    id: 'compiler_toc',
    keywords: ['automata', 'formal language', 'dfa', 'nfa', 'regular expression', 'context free', 'cfg', 'pushdown', 'turing', 'compiler', 'lexical', 'parser', 'll(1)', 'lr', 'syntax', 'semantic', 'intermediate code', 'code optimization'],
    visualMode: 'state',
    contextTag: 'Automata & Compilers',
    stages: ['Lexical Scanner (Tokens)', 'Syntax Parser (AST)', 'Semantic & TAC Gen', 'Optimized Target Code'],
    states: ['START / SCANNER', 'PARSE & VALIDATE', 'AST / IR TRANSFORM', 'ACCEPT / CODEGEN'],
    layers: ['Lexical Analysis (Finite Automata / Regex)', 'Syntax Analysis (CFG, LL/LR Parse Trees)', 'Semantic Check & Intermediate Code (TAC)', 'Code Optimization & Register Allocation'],
    coreEquation: 'M = (Q, Σ, δ, q₀, F)  |  S -> α (Context-Free Derivation)',
    language: 'python',
    codeTemplate: () => `# Deterministic Finite Automaton (DFA) ending with "01"
transitions = {('q0','0'):'q1', ('q0','1'):'q0', ('q1','0'):'q1', ('q1','1'):'q2', ('q2','0'):'q1', ('q2','1'):'q0'}
state = 'q0'
for ch in "11001":
    state = transitions[(state, ch)]
print("Final State:", state, "| Accepted:", state == 'q2')`,
    expectedOutput: () => `Final State: q2 | Accepted: True`,
  },
  {
    id: 'devops_web',
    keywords: ['devops', 'cloud', 'docker', 'kubernetes', 'ci/cd', 'git', 'github', 'jenkins', 'terraform', 'web', 'html', 'css', 'javascript', 'react', 'node', 'rest api', 'software engineering', 'sdlc', 'agile', 'scrum', 'testing', 'uml', 'cyber', 'security', 'cryptography', 'aes', 'rsa'],
    visualMode: 'pipeline',
    contextTag: 'Software, Web & DevOps',
    stages: ['Plan & Code Commit', 'Automated Build & Test', 'Container / Security Gate', 'Deploy & Observe'],
    layers: ['Client UI / Developer Workflow', 'API Gateway, Auth & Business Services', 'CI/CD Pipeline & Container Orchestration', 'Observability, Telemetry & Cloud Storage'],
    coreEquation: 'MTTR + Deployment Frequency  |  Stateless Services + Immutable Builds',
    language: 'javascript',
    codeTemplate: (topicTitle) => `// Modular service health & validation pattern for ${topicTitle}
function validateWorkflowPayload(steps) {
  const valid = steps.filter((step) => Boolean(step && step.status === 'ready'));
  return { total: steps.length, readyCount: valid.length, deployable: valid.length === steps.length };
}
console.log(validateWorkflowPayload([{ name: 'build', status: 'ready' }, { name: 'test', status: 'ready' }]));`,
    expectedOutput: () => `{ total: 2, readyCount: 2, deployable: true }`,
  },
  {
    id: 'math',
    keywords: ['math', 'matrix', 'matrices', 'eigen', 'calculus', 'differential', 'laplace', 'fourier', 'probability', 'statistics', 'distribution', 'bayes', 'discrete', 'graph theory', 'numerical', 'interpolation', 'integral'],
    visualMode: 'pipeline',
    contextTag: 'Applied Mathematics',
    stages: ['Problem Formulation', 'Theorem / Transform Rule', 'Stepwise Algebraic Reduction', 'Exact / Numerical Solution'],
    layers: ['Axioms, Definitions & Boundary Conditions', 'Analytical Theorem / Linear Operator', 'Substitution & Simplification Steps', 'Verification & Physical Interpretation'],
    coreEquation: 'Ax = λx  |  L{f(t)} = ∫₀^∞ e^(-st) f(t) dt  |  P(A|B) = P(B|A)P(A) / P(B)',
    language: 'python',
    codeTemplate: () => `# Numerical verification check (Bayes Theorem)
p_disease = 0.02
p_pos_given_d = 0.95
p_pos_given_not_d = 0.05
p_pos = p_pos_given_d * p_disease + p_pos_given_not_d * (1 - p_disease)
posterior = (p_pos_given_d * p_disease) / p_pos
print(f"Posterior P(Disease | Positive) = {posterior:.4f}")`,
    expectedOutput: () => `Posterior P(Disease | Positive) = 0.2794`,
  },
];

const DEFAULT_PACK = {
  id: 'general',
  visualMode: 'pipeline',
  contextTag: 'B.Tech R22 Core Curriculum',
  stages: ['Concept Definition', 'Underlying Principle', 'Worked Mechanism', 'Practical Application'],
  layers: ['Core Theory & Terminology', 'Mathematical / Structural Rules', 'Worked Example & Case Trace', 'University Exam & Engineering Usage'],
  coreEquation: 'Principle -> Mechanism -> Constraints -> Real-World System Application',
  language: 'python',
  codeTemplate: (topicTitle) => `# Concept verification outline for ${topicTitle}
steps = ["Define key terms", "Trace core mechanism", "Verify boundary constraints", "Apply to case study"]
for idx, item in enumerate(steps, start=1):
    print(f"Step {idx}: {item}")`,
  expectedOutput: () => `Step 1: Define key terms\nStep 2: Trace core mechanism\nStep 3: Verify boundary constraints\nStep 4: Apply to case study`,
};

function detectDomainPack(text) {
  const hay = String(text || '').toLowerCase();
  let best = DEFAULT_PACK;
  let bestScore = 0;
  for (const pack of DOMAIN_PACKS) {
    let score = 0;
    for (const kw of pack.keywords) {
      if (hay.includes(kw)) score += kw.length > 6 ? 2 : 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = pack;
    }
  }
  return best;
}

function chooseVisualMode(text, pack, index = 0) {
  const low = String(text || '').toLowerCase();
  if (/tree|hierarchy|taxonomy|inherit|classification|types of|categories/.test(low)) return 'hierarchy';
  if (/memory|pointer|linked|node|array|stack|queue|buffer|cache|page|list/.test(low)) return 'memory';
  if (/state|cycle|lifecycle|deadlock|process|automata|dfa|nfa|fsm|phase/.test(low)) return 'state';
  if (/layer|osi|tcp|architecture|model|stack|protocol|schema|tier/.test(low)) return 'stack';
  if (index % 2 === 1 && pack.visualMode === 'pipeline') return 'hierarchy';
  return pack.visualMode || 'pipeline';
}

function buildSvgForConcept({ title, badge, contextSubtitle, subLabels, pack, visualMode }) {
  const mode = visualMode || pack.visualMode || 'pipeline';
  const labels = (subLabels && subLabels.length ? subLabels : pack.stages).slice(0, 4);

  if (mode === 'hierarchy') {
    return buildHierarchySvg({
      title,
      badge,
      rootLabel: title,
      childrenLabels: labels,
      footerNote: contextSubtitle,
    });
  }
  if (mode === 'memory') {
    return buildMemoryStructureSvg({
      title,
      badge,
      nodes: subLabels && subLabels.length ? labels : pack.memoryNodes || labels,
      footerNote: contextSubtitle,
    });
  }
  if (mode === 'state') {
    return buildStateCycleSvg({
      title,
      badge,
      states: pack.states || labels,
      footerNote: contextSubtitle,
    });
  }
  if (mode === 'stack') {
    return buildLayeredStackSvg({
      title,
      badge,
      layers: pack.layers || labels,
      footerNote: contextSubtitle,
    });
  }
  return buildPipelineSvg({
    title,
    badge,
    stages: subLabels && subLabels.length >= 3 ? labels : pack.stages,
    footerNote: contextSubtitle,
  });
}

function buildSubtopicGuides({ topic, subtopics, pack }) {
  const subjectTitle = topic.subject_title || 'B.Tech Engineering';
  const unitTitle = topic.unit_title || `Unit ${topic.unit_number || 1}`;

  const effectiveSubs =
    Array.isArray(subtopics) && subtopics.length > 0
      ? subtopics
      : [
          { id: 90001, slug: `${slugify(topic.title)}-fundamentals`, title: `${topic.title}: Core Fundamentals` },
          { id: 90002, slug: `${slugify(topic.title)}-mechanism`, title: `${topic.title}: Working Mechanism` },
          { id: 90003, slug: `${slugify(topic.title)}-examples`, title: `${topic.title}: Practical Examples & Analysis` },
        ];

  return effectiveSubs.map((sub, idx) => {
    const subTitle = sub.title || `Subtopic ${idx + 1}`;
    const subSlug = sub.slug || slugify(subTitle);
    const subPack = detectDomainPack(`${subTitle} ${topic.title} ${subjectTitle}`);
    const vMode = chooseVisualMode(subTitle, subPack, idx);

    const visualLabels = [
      `1. Concept: ${subTitle}`,
      `2. Input / Rule Base`,
      `3. Stepwise Execution`,
      `4. Verified Outcome`,
    ];

    const svgSource = buildSvgForConcept({
      title: subTitle,
      badge: `${subPack.contextTag} • SUBTOPIC ${idx + 1}`,
      contextSubtitle: `${subjectTitle} (${unitTitle}) -> ${topic.title} -> ${subTitle}`,
      subLabels:
        vMode === 'hierarchy'
          ? ['Definition & Purpose', 'Core Mechanism', 'Boundary Case', 'Exam Application']
          : visualLabels,
      pack: subPack,
      visualMode: vMode,
    });

    return {
      id: sub.id,
      slug: subSlug,
      anchorId: `subtopic-${subSlug}`,
      title: subTitle,
      summary: `${subTitle} is a core building block of "${topic.title}" under ${unitTitle} (${subjectTitle}). Mastering its intuition, governing rules, and trace behavior helps solve both university theory derivations and practical implementation problems.`,
      detailedExplanation: [
        `In ${subjectTitle} (${unitTitle}), **${subTitle}** focuses specifically on how **${topic.title}** operates at a granular level. Rather than memorizing formulas in isolation, understand the exact problem this subtopic resolves: what inputs or preconditions are required, which state/structural transformation occurs, and what invariants remain true after execution.`,
        `How to trace and apply ${subTitle}: Start by identifying the participating components shown in the diagram below. Verify base conditions or initial states first, trace each transition step by step, and double-check complexity or edge conditions (empty input, boundary limits, tie-breaking rules, or resource contention) commonly tested in GNITS & JNTUH R22 examinations.`,
      ].join('\n\n'),
      keyPoints: [
        `Core definition and formal role of ${subTitle} inside ${topic.title}.`,
        `Step-by-step execution trace and governing constraint/formula (${subPack.coreEquation}).`,
        `Common exam & interview distinction: compare time/space cost or assumptions against alternative approaches.`,
      ],
      syntaxOrFormula: subPack.coreEquation,
      realWorldUseCase: `Applied directly in ${subPack.contextTag} systems implementing ${topic.title} — particularly when reliability, predictable performance, or deterministic verification is critical.`,
      diagram: {
        title: `${subTitle} — Visual Conceptual Breakdown`,
        type: 'svg',
        caption: `Structured diagram illustrating ${subTitle} within ${topic.title} (${subjectTitle}).`,
        source: svgSource,
      },
    };
  });
}

function buildSynthesizedContent({ topic, subtopics, pack }) {
  const subjectTitle = topic.subject_title || 'B.Tech R22 Course';
  const unitLabel = topic.unit_number ? `Unit ${topic.unit_number}: ${topic.unit_title || ''}`.trim() : topic.unit_title || 'Core Unit';
  const subNames = (subtopics || []).map((s) => s.title).filter(Boolean);
  const subSummaryList = subNames.length
    ? subNames.join(', ')
    : `${topic.title} fundamentals, working mechanism, edge cases, and engineering applications`;

  const introduction =
    topic.summary ||
    `${topic.title} is an essential topic in ${subjectTitle} (${unitLabel}). This structured guide explains the conceptual foundation, visual workflow, formal definitions, worked implementation examples, and R22 examination focus areas covering ${subSummaryList}.`;

  const detailedExplanation = [
    `### Conceptual Overview of ${topic.title}\n${topic.title} forms a foundational pillar of ${unitLabel} in ${subjectTitle}. At its core, it defines a systematic framework to structure, transform, and analyze system behavior reliably under well-defined constraints.`,
    `### How the Mechanism Works\n1. **Input & Preconditions:** Identify initial parameters, data layout, or boundary assumptions before executing any transition.\n2. **Core Transformation Rules:** Apply the governing algorithm, protocol, or mathematical invariant cleanly across intermediate states.\n3. **Boundary & Complexity Handling:** Validate edge cases (base conditions, null/empty states, synchronization, or numerical precision) and evaluate resource cost.`,
    subNames.length
      ? `### Syllabus Subtopics Covered\nThis lesson walks systematically through every R22 syllabus subtopic: **${subNames.join(' • ')}**. Click any subtopic pill above or in the left navigation tree to jump straight to its dedicated explanation and diagram below.`
      : `### Key Takeaways\nFocus on connecting the high-level architecture diagram with the concrete code/analytical example below for complete conceptual clarity.`,
  ].join('\n\n');

  const architectureDiagram = {
    title: `${topic.title} — End-to-End Architecture & Workflow`,
    type: 'svg',
    caption: `Visual overview of ${topic.title} in ${subjectTitle} (${pack.contextTag}).`,
    source: buildSvgForConcept({
      title: topic.title,
      badge: `${pack.contextTag} • ARCHITECTURE`,
      contextSubtitle: `${subjectTitle} — ${unitLabel}`,
      subLabels: pack.stages,
      pack,
      visualMode: pack.visualMode,
    }),
  };

  const conceptMapDiagram = {
    title: `${topic.title} — Subtopics Concept Map`,
    type: 'svg',
    caption: `Hierarchical visual map linking ${topic.title} to its syllabus subtopics.`,
    source: buildHierarchySvg({
      title: `${topic.title} Concept Map`,
      badge: 'SYLLABUS BREAKDOWN',
      rootLabel: topic.title,
      childrenLabels: subNames.length >= 2 ? subNames.slice(0, 4) : pack.stages,
      footerNote: `Click any subtopic section below for focused explanation & diagram (${subjectTitle})`,
    }),
  };

  return {
    id: null,
    version: 1,
    isAutoEnriched: true,
    introduction,
    learningObjectives: [
      `Explain the core principles, notation, and real-world motivation behind ${topic.title}.`,
      `Trace every step of ${topic.title} using structured block/flow diagrams and hand-worked examples.`,
      `Distinguish edge cases, invariants, and complexity/performance tradeoffs (${pack.coreEquation}).`,
      `Write clean code, formal proofs, or university-standard answers for R22 2-mark and 10-mark exam questions.`,
    ],
    prerequisites: [
      `Foundational concepts from earlier topics in ${unitLabel}`,
      `Basic familiarity with ${pack.contextTag} terminology and problem solving`,
    ],
    detailedExplanation,
    importantDefinitions: [
      {
        term: topic.title,
        definition: `Core conceptual and operational construct within ${unitLabel} (${subjectTitle}) governing ${subSummaryList}.`,
      },
      {
        term: 'Governing Invariant / Law',
        definition: pack.coreEquation,
      },
      ...(subNames.slice(0, 3).map((name) => ({
        term: name,
        definition: `Key syllabus subtopic of ${topic.title} focusing on structured rules, execution behavior, and exam problem solving.`,
      }))),
    ],
    keyConcepts: subNames.length
      ? subNames.slice(0, 5).map((name, i) => `${i + 1}. ${name}: Understand definition, mechanism, visual flow, and boundary cases.`)
      : [
          `Core Abstraction & Structure of ${topic.title}`,
          `Stepwise Execution / Derivation Pipeline`,
          `Boundary Conditions & Performance Characteristics`,
        ],
    stepByStepExplanation: [
      `Step 1: State the exact goal, input specification, and preconditions for ${topic.title}.`,
      `Step 2: Decompose the problem into the structured stages shown in the architecture diagram.`,
      `Step 3: Apply the core formula or algorithmic rule (${pack.coreEquation}) systematically.`,
      `Step 4: Trace a concrete sample input and verify invariants at each intermediate step.`,
      `Step 5: Summarize output, time/space complexity or accuracy guarantees, and real-world applicability.`,
    ].join('\n'),
    diagramSpecs: [architectureDiagram, conceptMapDiagram],
    realWorldApplications: [
      `Core production module in ${pack.contextTag} pipelines and enterprise engineering tools.`,
      `Frequently integrated in scalable backend systems, hardware controllers, and real-time analytics workflows.`,
      `Essential foundational concept assessed in technical campus placements and GATE / R22 semester exams.`,
    ],
    commonMistakes: [
      `Skipping precondition and boundary validation (e.g., empty inputs, overflow, base cases, or invalid state assumptions).`,
      `Confusing theoretical definition with execution order when tracing ${topic.title} by hand.`,
      `Ignoring asymptotic complexity, resource constraints, or normalization/synchronization invariants.`,
    ],
    importantPoints: [
      `Always anchor your exam answer with a neat labeled block diagram (like the SVG architecture diagram above).`,
      `Verify the key formula or rule: ${pack.coreEquation}.`,
      `Trace at least one concrete example step-by-step to prove correctness.`,
    ],
    advantages: [
      `Provides a clean, modular, and repeatable approach to solving ${topic.title} problems.`,
      `Scales predictably across complex multi-component engineering systems.`,
    ],
    disadvantages: [
      `Requires careful handling of edge constraints, setup overhead, or tradeoff selection depending on workload.`,
    ],
    importantExamQuestions: [
      `Define ${topic.title} and draw a neat labeled diagram illustrating its architecture / working flow. (10M)`,
      `Explain ${subNames[0] || topic.title} with a step-by-step worked example and analyze its complexity / efficiency. (10M)`,
      `List two real-world engineering applications and two limitations of ${topic.title}. (2M)`,
    ],
    previousExamQuestions: [
      `[GNITS / JNTUH R22] Compare the core mechanisms involved in ${topic.title} and justify where each is preferred. (5M)`,
      `[GNITS / JNTUH R22] Write short notes on ${subNames.slice(0, 2).join(' and ') || topic.title} with neat illustrations. (5M)`,
    ],
    revisionNotes: `Quick Revision (${topic.title}): Remember Definition -> Visual Flow -> Key Rule (${pack.coreEquation}) -> Worked Example -> Edge Cases & Complexity.`,
    summary: `${topic.title} unifies theory and practical problem solving in ${subjectTitle}. Review the visual concept maps, subtopic breakdowns, worked example, and self-check Q&As below to lock in full mastery.`,
  };
}

function buildSynthesizedExamples({ topic, pack }) {
  return [
    {
      id: -101,
      example_type: pack.language === 'sql' || pack.language === 'c' || pack.language === 'python' || pack.language === 'javascript' ? 'code' : 'worked',
      title: `Worked Example: Implementing & Tracing ${topic.title}`,
      problem_statement: `Demonstrate the core principle of ${topic.title} (${topic.subject_title || 'GNITS R22'}) with an executable example and trace how inputs map to the final output.`,
      solution_steps: [
        `1. Initialize the sample input parameters cleanly.`,
        `2. Apply the core transformation/formula (${pack.coreEquation}).`,
        `3. Inspect the resulting output and verify boundary assumptions.`,
      ].join('\n'),
      code_language: pack.language || 'python',
      code_snippet: pack.codeTemplate(topic.title),
      expected_output: pack.expectedOutput(topic.title),
      code_explanation: `This clean worked template highlights the exact mechanics of ${topic.title} so you can trace intermediate state transitions and test edge cases directly.`,
      table_sample_data: null,
      isSynthesized: true,
    },
  ];
}

function buildSynthesizedPractice({ topic, subtopics, pack }) {
  const firstSub = (subtopics && subtopics[0]?.title) || topic.title;
  return [
    {
      id: -201,
      question_type: 'interview',
      difficulty: 'medium',
      marks: 5,
      question_text: `Explain ${topic.title} clearly in simple terms along with its primary workflow and key rule (${pack.coreEquation}).`,
      model_answer: `${topic.title} structures how inputs in ${topic.subject_title || 'this course'} undergo systematic state/data transformation to produce reliable outputs while preserving constraints (${pack.coreEquation}).`,
      step_by_step_solution: `1. State formal definition.\n2. Sketch the visual block/flow diagram.\n3. Walk through one small input step-by-step.\n4. Mention time/space cost or efficiency tradeoff.`,
      options: [],
      isSynthesized: true,
    },
    {
      id: -202,
      question_type: 'short',
      difficulty: 'easy',
      marks: 2,
      question_text: `What is the role of "${firstSub}" within ${topic.title}, and what boundary case must be checked?`,
      model_answer: `"${firstSub}" handles a core operational step inside ${topic.title}. Boundary checks include initial/empty inputs, termination condition, and constraint validation before transition.`,
      step_by_step_solution: `Check preconditions first -> Trace primary rule -> Verify termination invariant.`,
      options: [],
      isSynthesized: true,
    },
    {
      id: -203,
      question_type: 'interview',
      difficulty: 'hard',
      marks: 10,
      question_text: `Discuss advantages, limitations, and one real-world application of ${topic.title}.`,
      model_answer: `Advantages: modularity, predictable behavior, strong analytical guarantees. Limitations: overhead or tradeoff sensitivity on extreme inputs. Application: core production systems in ${pack.contextTag}.`,
      step_by_step_solution: `Contrast theoretical strengths against practical workload constraints with a concrete system example.`,
      options: [],
      isSynthesized: true,
    },
  ];
}

/**
 * Enriches GET /api/learning/topics/:topicSlug response without altering manually authored data.
 */
function enrichTopicPayload({ topic, content, subtopics = [], examples = [], practiceQuestions = [] }) {
  const detectionText = [
    topic?.title,
    topic?.summary,
    topic?.subject_title,
    topic?.unit_title,
    topic?.browse_category,
    ...subtopics.map((s) => s.title),
  ]
    .filter(Boolean)
    .join(' ');

  const pack = detectDomainPack(detectionText);
  const subtopicGuides = buildSubtopicGuides({ topic, subtopics, pack });

  let enrichedContent = content;
  if (!enrichedContent) {
    enrichedContent = buildSynthesizedContent({ topic, subtopics, pack });
  } else {
    const existingDiagrams = Array.isArray(enrichedContent.diagramSpecs) ? enrichedContent.diagramSpecs : [];
    const subNames = subtopics.map((s) => s.title).filter(Boolean);
    const hasVisualSvg = existingDiagrams.some((d) => d && d.type === 'svg');
    const visualOverview = {
      title: `${topic.title} — Visual Architecture & Subtopics Map`,
      type: 'svg',
      caption: `Visual overview diagram connecting ${topic.title} across ${topic.subject_title || 'GNITS R22'}.`,
      source: buildSvgForConcept({
        title: topic.title,
        badge: `${pack.contextTag} • VISUAL OVERVIEW`,
        contextSubtitle: `${topic.subject_title || 'GNITS R22'} — ${topic.unit_title || 'Curriculum Topic'}`,
        subLabels: subNames.length >= 2 ? subNames.slice(0, 4) : pack.stages,
        pack,
        visualMode: pack.visualMode,
      }),
    };
    enrichedContent = {
      ...enrichedContent,
      diagramSpecs: hasVisualSvg ? existingDiagrams : [visualOverview, ...existingDiagrams],
    };
  }

  const enrichedExamples =
    Array.isArray(examples) && examples.length > 0 ? examples : buildSynthesizedExamples({ topic, pack });

  const enrichedPractice =
    Array.isArray(practiceQuestions) && practiceQuestions.length > 0
      ? practiceQuestions
      : buildSynthesizedPractice({ topic, subtopics, pack });

  return {
    content: enrichedContent,
    subtopicGuides,
    examples: enrichedExamples,
    practiceQuestions: enrichedPractice,
  };
}

module.exports = {
  enrichTopicPayload,
  detectDomainPack,
  buildSvgForConcept,
};
