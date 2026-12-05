/**
 * backend/services/assistantFallbackResponder.js
 * Rich academic & conversational responder used when an external LLM (n8n, Ollama,
 * Groq, Gemini, OpenAI, Hugging Face) is not yet reachable from the server.
 */
'use strict';

const { detectDomainPack } = require('./topicKnowledgeEnricher');

function formatRelatedSection(relatedTopics) {
  if (!Array.isArray(relatedTopics) || relatedTopics.length === 0) return '';
  return (
    '\n\n**Recommended GNITS Syllabus Lessons:**\n' +
    relatedTopics
      .slice(0, 3)
      .map((t) => `- **${t.title}** (${t.subjectTitle})`)
      .join('\n')
  );
}

function detectLanguage(msg) {
  const low = String(msg || '').toLowerCase();
  if (/\bpython\b|numpy|pandas|\bdef\s+\w+/.test(low)) return 'Python';
  if (/\bjava\b|jvm|jdbc|public\s+static\s+void/.test(low)) return 'Java';
  if (/\bc\+\+\b|\bcpp\b|cout|stl|vector<|#include\s*<iostream>/.test(low)) return 'C++';
  if (/\bdevops\b|docker|kubernetes|jenkins|git|ci\/cd/.test(low)) return 'DevOps';
  if (/\bdsa\b|data structure|linked list|tree|graph|stack|queue|sorting/.test(low)) return 'DSA';
  if (/\bdbms\b|sql|normalization|acid|transaction/.test(low)) return 'DBMS';
  if (/\boperating system\b|\bos\b|deadlock|paging|scheduling|semaphore/.test(low)) return 'Operating Systems';
  if (/\bnetwork\b|osi|tcp|ip|subnet|routing|http/.test(low)) return 'Computer Networks';
  if (/\bmachine learning\b|\bml\b|\bai\b|neural|regression|classification/.test(low)) return 'Machine Learning';
  if (/\bc\s+programming\b|\bteach me c\b|\bpointers?\b|#include\s*<stdio\.h>/.test(low)) return 'C Programming';
  return '';
}

function buildLineByLineExplanation(rawMessage) {
  const codeBlockMatch = rawMessage.match(/```(?:\w+)?\n([\s\S]*?)```/);
  const extractedCode = codeBlockMatch
    ? codeBlockMatch[1].trim()
    : rawMessage.includes('\n') || /[;{}()#]/.test(rawMessage)
      ? rawMessage.replace(/^explain\s+this\s+program\s*(line\s+by\s+line)?[:\s]*/i, '').trim()
      : '';

  if (extractedCode && extractedCode.split('\n').length >= 2) {
    const lines = extractedCode.split('\n').slice(0, 25);
    const explanations = lines.map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return `Line ${idx + 1}: Blank spacing line for readability.`;
      if (/^#include/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Includes standard library headers needed for I/O or memory utilities.`;
      if (/^import\s+/.test(trimmed) || /^from\s+/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Imports required modules or classes into scope.`;
      if (/^(int|void|public|def|function|const|let)\b/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Declares a function/method or typed variable entry point.`;
      if (/^(for|while)\b/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Starts an iterative loop checking a condition before executing the loop body.`;
      if (/^(if|else)\b/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Evaluates a conditional branch to control execution flow.`;
      if (/^(return)\b/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Returns the computed value or exit status back to the caller.`;
      if (/(printf|cout|System\.out|print|console\.log)/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Prints formatted program output to standard output.`;
      if (/^[{}]+$/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Marks the start or end of a lexical block scope.`;
      return `Line ${idx + 1} (\`${trimmed}\`): Executes statement / updates program state before moving to the next instruction.`;
    });

    return [
      '### Line-by-Line Code Walkthrough',
      ...explanations.map((e) => `- ${e}`),
      '',
      '**Tip:** Paste another snippet anytime (with C, C++, Java, or Python) and ask for time/space complexity analysis too.',
    ].join('\n');
  }

  return [
    '### Example Line-by-Line Walkthrough (Binary Search in C)',
    '```c',
    '#include <stdio.h>',
    'int binarySearch(int arr[], int n, int target) {',
    '    int low = 0, high = n - 1;',
    '    while (low <= high) {',
    '        int mid = low + (high - low) / 2;',
    '        if (arr[mid] == target) return mid;',
    '        if (arr[mid] < target) low = mid + 1;',
    '        else high = mid - 1;',
    '    }',
    '    return -1;',
    '}',
    '```',
    '- **Line 1:** Imports `<stdio.h>` for standard I/O functions.',
    '- **Line 2:** Defines `binarySearch` taking a sorted array `arr`, length `n`, and search key `target`.',
    '- **Line 3:** Initializes search bounds `low = 0` and `high = n - 1`.',
    '- **Line 4:** Loops as long as the search window `[low..high]` stays non-empty.',
    '- **Line 5:** Computes `mid` safely without integer overflow (`low + (high - low) / 2`).',
    '- **Line 6:** If `arr[mid]` matches `target`, immediately returns index `mid`.',
    '- **Line 7–8:** Narrows the search window by discarding the left or right half in **O(log n)** time.',
    '- **Line 10:** Returns `-1` when `target` is absent.',
    '',
    'Paste your own **C, C++, Java, or Python** program here and I will walk through every single line of your code!',
  ].join('\n');
}

function buildVivaQuestionsReply(topicLabel) {
  const subject = topicLabel || 'Python & Computer Science';
  if (subject === 'Python') {
    const qs = [
      ['What is the difference between a list and a tuple in Python?', 'Lists (`[]`) are mutable (can change size/elements), whereas tuples (`()`) are immutable, faster to iterate, and hashable when elements are immutable.'],
      ['What is PEP 8?', 'Python Enhancement Proposal 8 — the official style guide covering indentation (4 spaces), naming conventions, and clean code formatting.'],
      ['How does Python manage memory?', 'Through reference counting plus a cyclic garbage collector managed by a private heap space.'],
      ['What is the difference between `is` and `==`?', '`==` checks value equality, while `is` checks object identity (`id(a) == id(b)`).'],
      ['What are `*args` and `**kwargs`?', '`*args` collects variable positional arguments as a tuple; `**kwargs` collects keyword arguments as a dictionary.'],
      ['What is a decorator in Python?', 'A higher-order function wrapping another function to add reusable pre/post behavior using `@decorator_name`.'],
      ['Explain list comprehension with an example.', 'A concise syntax to build lists: `[x*x for x in range(5) if x % 2 == 0]` produces `[0, 4, 16]`.'],
      ['What is a generator and `yield`?', 'A generator returns an iterator lazily producing one value at a time via `yield`, saving memory on large streams.'],
      ['What is the difference between deep copy and shallow copy?', '`copy.copy()` copies only outer container references; `copy.deepcopy()` recursively clones all nested objects.'],
      ['How are exceptions handled in Python?', 'Using `try`, `except`, `else` (runs if no error), and `finally` (always runs for cleanup).'],
      ['What is the Global Interpreter Lock (GIL)?', 'A mutex in CPython ensuring only one thread executes Python bytecode at a time; CPU-bound parallelism uses `multiprocessing`.'],
      ['Explain `__init__` vs `__new__`.', '`__new__` allocates and returns the new instance; `__init__` initializes attributes on the already created instance.'],
      ['What are sets and why are lookups fast?', 'Unordered collections of unique hashable elements using hash tables for O(1) average membership checks.'],
      ['What is slicing in Python?', 'Extracting subsequences via `seq[start:stop:step]`, e.g., `s[::-1]` reverses a string.'],
      ['What are lambda functions?', 'Small anonymous single-expression functions written as `lambda x, y: x + y`.'],
      ['How do modules and packages differ?', 'A module is a single `.py` file; a package is a directory containing modules (and optionally `__init__.py`).'],
      ['What is the difference between `append()` and `extend()`?', '`append(x)` adds `x` as a single item; `extend(iter)` unpacks and appends every element of `iter`.'],
      ['Explain `with` statement (context managers).', 'Automatically manages setup and teardown (like closing files cleanly via `__enter__`/`__exit__`).'],
      ['What is duck typing in Python?', 'Behavior matters more than explicit type: "If it walks and quacks like a duck, treat it as a duck" (polymorphism without strict inheritance).'],
      ['How do `staticmethod` and `classmethod` differ?', '`@classmethod` receives `cls` and can inspect/modify class state; `@staticmethod` takes neither `self` nor `cls`.'],
    ];
    return [
      '### 20 Viva Questions & Answers for Python',
      ...qs.map(([q, a], i) => `**${i + 1}. ${q}**\nAnswer: ${a}`),
    ].join('\n\n');
  }

  return [
    `### Viva Preparation Questions for ${subject}`,
    `1. **What core problem does ${subject} solve in real-world engineering systems?**\nAnswer: It provides structured abstractions, predictable performance guarantees, and reliable execution/storage workflows.`,
    `2. **What are the fundamental building blocks or principles in ${subject}?**\nAnswer: State clearly the primary architecture/data model, core operations, and complexity/efficiency constraints.`,
    `3. **Explain one common tradeoff or pitfall engineers watch for in ${subject}.**\nAnswer: Time vs space tradeoffs, concurrency/synchronization safety, boundary conditions, and maintainability under scale.`,
    `4. **Walk through a real-world example applying ${subject}.**\nAnswer: Connect classroom definitions directly to production backends, compilers, OS schedulers, or enterprise apps.`,
    `5. **How do you compare two primary approaches inside ${subject}?**\nAnswer: Compare asymptotic cost, memory footprint, fault tolerance, and ideal workload size.`,
  ].join('\n\n');
}

function buildRoadmapReply(topicLabel) {
  const subject = topicLabel || 'Programming & DSA';
  return [
    `### 30-Day ${subject} Learning Roadmap`,
    '**Week 1 (Days 1–7) — Core Foundations:**',
    `- Install tools, understand basic syntax/architecture of ${subject}, variables, data types, control flow, and basic I/O.`,
    '- Solve 15 beginner exercises and write notes summarizing rules cleanly.',
    '',
    '**Week 2 (Days 8–14) — Core Mechanisms & Modular Design:**',
    `- Practice functions, modular decomposition, memory behavior, and core structures inside ${subject}.`,
    '- Complete 20 structured practice problems + trace execution step-by-step on paper.',
    '',
    '**Week 3 (Days 15–21) — Intermediate Problem Solving & Architecture:**',
    `- Deep dive into core libraries/collections/patterns in ${subject}, exception safety, and edge-case testing.`,
    '- Build 1 mini project module demonstrating real-world concepts end-to-end.',
    '',
    '**Week 4 (Days 22–30) — Interview Prep, Timed MCQs & Revision:**',
    '- Take timed MCQ quizzes and coding challenges under exam conditions.',
    '- Revise cheat sheets, time/space complexities, and top 25 viva questions.',
  ].join('\n');
}

function buildMcqReply(topicLabel) {
  const subject = topicLabel || 'Computer Science';
  return [
    `### Practice MCQs for ${subject}`,
    '1. Which factor most directly governs scalability when designing algorithms or queries?\nA) Variable naming style\nB) Asymptotic time and space complexity\nC) Number of blank lines\nD) Compiler UI theme\n**Answer:** B — Asymptotic complexity determines how resource cost grows with input size `n`.',
    '',
    '2. Which practice reduces defects and makes code easier to debug?\nA) Writing everything in one 500-line function\nB) Modular small functions with boundary validation\nC) Ignoring edge cases\nD) Hardcoding inputs\n**Answer:** B — Modularity + input validation isolate bugs early.',
    '',
    '3. What is the key purpose of dry-running with a small trace table before coding?\nA) Slow down execution\nB) Verify loop invariants, base cases, and state transitions\nC) Bypass compilation\nD) Increase memory allocation\n**Answer:** B — Tracing confirms correctness at boundary conditions before running code.',
  ].join('\n');
}

function buildTopicKnowledgeReply(query, relatedTopics) {
  const q = String(query || '').trim();
  const low = q.toLowerCase();

  // Direct conversational queries (self-intro, ChatGPT, AI)
  if (/^(hi|hello|hey|good morning|good evening)\b/.test(low) || /introduce\s+your\s*self|who\s+are\s+you|about\s+yourself|what\s+can\s+you\s+do/.test(low)) {
    return [
      "Hello! I'm the **GNITS AI Learning Assistant**, built to help engineering students learn faster and prepare for exams.",
      '',
      '**What I can help you with right now:**',
      '- Explain **C, C++, Java, Python, DSA, DBMS, OS, Networks, Machine Learning, and DevOps** clearly in simple English.',
      '- Walk through your **programs line by line** with time & space complexity.',
      '- Generate **MCQs**, **20-question Viva prep**, and **30-day study roadmaps**.',
      '- Connect you straight to unit-wise lessons across all **143 GNITS syllabus subjects**.',
      '',
      'Try asking: *"Explain Data Structures with examples"*, *"What is DBMS?"*, or paste any code snippet!',
    ].join('\n');
  }

  if (/what\s+is\s+chatgpt|chatgpt|explain\s+gpt|how\s+does\s+chatgpt\s+work/.test(low)) {
    return [
      '### What is ChatGPT?',
      '**ChatGPT** is a conversational AI assistant developed by **OpenAI**, powered by Large Language Models (LLMs) based on the **Transformer** neural network architecture (GPT = *Generative Pre-trained Transformer*).',
      '',
      '**How it works (in simple steps):**',
      '1. **Pre-training:** The model reads massive amounts of text and code to learn grammar, facts, reasoning patterns, and programming syntax by predicting the next token.',
      '2. **Attention Mechanism:** Self-attention layers help the model understand context across long paragraphs or entire programs at once.',
      '3. **Fine-Tuning & RLHF:** Human reviewers rank responses (Reinforcement Learning from Human Feedback) so the assistant answers helpfully, accurately, and safely.',
      '',
      '**How students use it effectively:**',
      '- Breaking down difficult concepts in simple language and real-world analogies.',
      '- Debugging errors and explaining code line by line.',
      '- Generating practice MCQs, viva questions, and study schedules.',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  const lang = detectLanguage(q);
  if (lang === 'C Programming') {
    return [
      '### C Programming — Core Foundations',
      '**C** is a fast, procedural, compiled systems language known for direct memory control and deterministic performance.',
      '',
      '**Core Concepts to Master First:**',
      '1. **Data Types & Operators:** `int`, `float`, `double`, `char`, arithmetic/bitwise operators.',
      '2. **Control Flow & Loops:** `if/else`, `switch`, `for`, `while`, `do-while`.',
      '3. **Functions & Recursion:** Breaking logic into modular functions with call-by-value vs call-by-reference.',
      '4. **Pointers & Dynamic Memory:** Storing addresses (`int *p = &x`), pointer arithmetic, `malloc()`/`free()`.',
      '5. **Structures & File I/O:** Grouping heterogeneous fields with `struct` and reading/writing files (`fopen`, `fprintf`).',
      '',
      '```c',
      '#include <stdio.h>',
      'int main(void) {',
      '    int nums[] = {10, 20, 30};',
      '    int *ptr = nums;',
      '    printf("First = %d, Second = %d\\n", *ptr, *(ptr + 1));',
      '    return 0;',
      '}',
      '```',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  if (lang === 'DSA') {
    return [
      '### Data Structures & Algorithms (DSA) with Examples',
      '**Data Structures** organize data efficiently in memory; **Algorithms** define step-by-step procedures to process that data with optimal time and space cost.',
      '',
      '| Data Structure | Core Mechanism | Typical Use Case | Lookup / Access |',
      '|---|---|---|---|',
      '| **Array** | Contiguous memory | Fast indexed reads | O(1) access |',
      '| **Linked List** | Nodes + pointers | Frequent insert/delete | O(n) search |',
      '| **Stack (LIFO)** | Top push/pop | Recursion, undo, brackets | O(1) push/pop |',
      '| **Queue (FIFO)** | Front/rear pointers | BFS, CPU task scheduling | O(1) enqueue/dequeue |',
      '| **BST / AVL Tree** | Sorted hierarchy | Ordered search & range queries | O(log n) balanced |',
      '| **Hash Table** | Key -> hash bucket | Dictionaries, caching | O(1) average |',
      '| **Graph** | Vertices + edges | Shortest paths (Dijkstra), networks | O(V + E) BFS/DFS |',
      '',
      '**Example (Stack in Python):**',
      '```python',
      'stack = []',
      'stack.append(10)  # push',
      'stack.append(20)',
      'print("Popped:", stack.pop())  # 20 (Last-In, First-Out)',
      '```',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  if (lang === 'DBMS') {
    return [
      '### What is DBMS (Database Management System)?',
      'A **DBMS** is software that lets users and applications store, retrieve, update, and secure structured data reliably (examples: **MySQL, PostgreSQL, Oracle, MongoDB**).',
      '',
      '**Key Concepts for Exams & Interviews:**',
      '- **Relational Model & Keys:** Tables (relations) connected by **Primary Keys** and **Foreign Keys**.',
      '- **Normalization (1NF, 2NF, 3NF, BCNF):** Eliminating data redundancy and update anomalies.',
      '- **SQL Queries:** `SELECT`, `INNER JOIN`, `LEFT JOIN`, `GROUP BY`, subqueries, indexes (B+ Trees).',
      '- **ACID Properties for Transactions:** **A**tomicity, **C**onsistency, **I**solation, **D**urability.',
      '',
      '```sql',
      'SELECT d.dept_name, COUNT(s.id) AS total_students',
      'FROM departments d',
      'LEFT JOIN students s ON s.department_id = d.id',
      'GROUP BY d.dept_name;',
      '```',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  if (lang === 'Operating Systems') {
    return [
      '### Operating Systems (OS) — Core Architecture',
      'An **Operating System** manages computer hardware (CPU, RAM, disk, I/O devices) and provides services for user programs.',
      '',
      '**5 Essential OS Pillars:**',
      '1. **Process Management & CPU Scheduling:** States (New -> Ready -> Running -> Waiting -> Terminated); FCFS, SJF, Round Robin.',
      '2. **Synchronization:** Avoiding race conditions with critical sections, mutex locks, and semaphores.',
      '3. **Deadlocks:** Coffman’s 4 conditions (Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait) and Banker’s Algorithm.',
      '4. **Memory Management & Virtual Memory:** Paging, Page Tables, TLB, Page Replacement (FIFO, LRU, Optimal).',
      '5. **File Systems & Disk Scheduling:** Contiguous/indexed allocation, SCAN/C-SCAN algorithms.',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  if (lang === 'Machine Learning') {
    return [
      '### What is Machine Learning?',
      '**Machine Learning (ML)** enables computers to learn patterns from data and make predictions or decisions without hard-coded `if/else` rules.',
      '',
      '**Main Learning Paradigms:**',
      '1. **Supervised Learning** (labeled inputs + outputs): Linear Regression, Logistic Regression, Decision Trees, SVM, Random Forests.',
      '2. **Unsupervised Learning** (finding hidden structure in unlabeled data): K-Means Clustering, PCA dimensionality reduction.',
      '3. **Reinforcement Learning:** Agents learning actions through trial-and-error rewards.',
      '',
      '**Standard ML Workflow:** Collect Data -> Clean & Split (Train/Test) -> Train Model -> Evaluate (Accuracy, F1-Score, RMSE) -> Deploy.',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  if (lang === 'DevOps') {
    return [
      '### DevOps — Concepts & Toolchain',
      '**DevOps** bridges software development (Dev) and IT operations (Ops) to ship tested code reliably and continuously.',
      '',
      '- **Version Control:** Git branching, pull requests, and code reviews.',
      '- **CI/CD Pipelines:** Automated build, test, and deployment via Jenkins or GitHub Actions.',
      '- **Containers & Orchestration:** **Docker** packages apps consistently; **Kubernetes** scales containers with Pods and Services.',
      '- **Infrastructure & Monitoring:** Terraform/Ansible + centralized logs and metrics.',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  // General domain synthesis using our curriculum knowledge packs
  const pack = detectDomainPack(q);
  return [
    `### Explanation: ${q}`,
    `This topic falls under **${pack.contextTag}**.`,
    '',
    '**Core Concept & Workflow:**',
    ...pack.stages.map((st, idx) => `${idx + 1}. **${st}**`),
    '',
    '**Key Principle / Formula:**',
    `\`${pack.coreEquation}\``,
    '',
    `**Example Illustration (${pack.language || 'code'}):**`,
    '```' + (pack.language || 'python'),
    pack.codeTemplate(q),
    '```',
    formatRelatedSection(relatedTopics),
  ].join('\n');
}

function buildBuiltInAssistantReply({ message, mode = 'general', relatedTopics = [] }) {
  const cleanMsg = String(message || '').trim();
  const low = cleanMsg.toLowerCase();
  const detectedTopic = detectLanguage(cleanMsg);

  if (mode === 'code_explain' || /line\s*by\s*line|explain\s+this\s+program|trace\s+this\s+code/.test(low) || (cleanMsg.includes('\n') && /[;{}()]/.test(cleanMsg))) {
    return buildLineByLineExplanation(cleanMsg) + formatRelatedSection(relatedTopics);
  }
  if (mode === 'viva' || /\bviva\b|\binterview\s+questions?\b/.test(low)) {
    return buildVivaQuestionsReply(detectedTopic) + formatRelatedSection(relatedTopics);
  }
  if (mode === 'roadmap' || /\broadmap\b|\b30[- ]day\b|\bstudy\s+plan\b/.test(low)) {
    return buildRoadmapReply(detectedTopic) + formatRelatedSection(relatedTopics);
  }
  if (mode === 'mcq' || /\bmcqs?\b|\bquiz\b|\bmultiple\s+choice\b/.test(low)) {
    return buildMcqReply(detectedTopic) + formatRelatedSection(relatedTopics);
  }
  if (mode === 'compare' || /\bdifference\s+between\b|\bvs\b|\bcompare\b/.test(low)) {
    return [
      `### Structured Comparison: ${cleanMsg}`,
      '1. **Core Purpose:** Identify the exact problem each concept/approach is designed to optimize.',
      '2. **Performance & Resource Cost:** Compare runtime complexity (Big-O), memory layout, and I/O overhead.',
      '3. **When to Choose Which:** State concrete engineering scenarios where each approach wins.',
      '',
      buildTopicKnowledgeReply(cleanMsg, relatedTopics),
    ].join('\n');
  }
  if (mode === 'telugu' || /\btelugu\b/.test(low)) {
    return [
      `### సులభ వివరణ (Simple English + Telugu Summary): ${cleanMsg}`,
      'ఈ కాన్సెప్ట్ యొక్క ముఖ్య ఉద్దేశ్యం మరియు దశల వారీగా పనితీరు క్రింది విధంగా ఉంటుంది:',
      '',
      buildTopicKnowledgeReply(cleanMsg, relatedTopics),
    ].join('\n');
  }

  return buildTopicKnowledgeReply(cleanMsg, relatedTopics);
}

module.exports = {
  buildBuiltInAssistantReply,
};
