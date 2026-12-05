/**
 * backend/services/assistantFallbackResponder.js
 * Intent-aware academic, interview, letter-writing, and general responder used when
 * an external LLM is not yet reachable from the server.
 */
'use strict';

const { detectDomainPack } = require('./topicKnowledgeEnricher');

function formatRelatedSection(relatedTopics) {
  if (!Array.isArray(relatedTopics) || relatedTopics.length === 0) return '';
  return (
    '\n\n**Related Study Lessons:**\n' +
    relatedTopics
      .slice(0, 3)
      .map((t) => `- **${t.title}** (${t.subjectTitle})`)
      .join('\n')
  );
}

function detectProgrammingOrCsTopic(msg) {
  const low = String(msg || '').toLowerCase();
  if (/\bpython\b|numpy|pandas|\bdef\s+\w+/.test(low)) return 'Python';
  if (/\bjavascript\b|\btypescript\b|\breact\b|\bnode\.?js\b|console\.log/.test(low)) return 'JavaScript';
  if (/\bjava\b|jvm|jdbc|public\s+static\s+void/.test(low)) return 'Java';
  if (/\bc\+\+\b|\bcpp\b|cout|stl|vector<|#include\s*<iostream>/.test(low)) return 'C++';
  if (/\bdevops\b|docker|kubernetes|jenkins|git|ci\/cd/.test(low)) return 'DevOps';
  if (/\bdsa\b|data structure|linked list|binary search|tree|graph|stack|queue|sorting/.test(low)) return 'DSA';
  if (/\bdbms\b|\bsql\b|normalization|acid|transaction|database/.test(low)) return 'DBMS';
  if (/\boperating system\b|deadlock|paging|scheduling|semaphore/.test(low)) return 'Operating Systems';
  if (/\bnetwork\b|osi model|tcp\/ip|subnet|routing|\bhttp\b|\bdns\b/.test(low)) return 'Computer Networks';
  if (/\bmachine learning\b|\bdeep learning\b|neural network|regression|classification/.test(low)) return 'Machine Learning';
  if (/\bc\s+programming\b|\bteach me c\b|\bpointers?\b|#include\s*<stdio\.h>/.test(low)) return 'C Programming';
  return '';
}

function buildLetterOrDocumentReply(rawMessage) {
  const low = String(rawMessage || '').toLowerCase();

  if (/\bresign|resignation\b/.test(low)) {
    return [
      '**Subject:** Resignation from the Position of [Your Job Title]',
      '',
      'Dear [Manager Name],',
      '',
      'Please accept this letter as formal notification that I am resigning from my position as **[Your Job Title]** at **[Company Name]**. In accordance with my notice period, my final working day will be **[Last Working Date]**.',
      '',
      'I am grateful for the opportunities, guidance, and experience I gained during my time with the team. Over the remaining weeks, I will do my best to document ongoing tasks and ensure a smooth handover of my responsibilities.',
      '',
      'Thank you once again for your support. I wish you and the team continued success.',
      '',
      'Sincerely,',
      '**[Your Full Name]**',
      '[Your Phone Number] | [Your Email Address]',
    ].join('\n');
  }

  if (/\bpermission\b/.test(low)) {
    return [
      'To,',
      'The Head of Department / [Recipient Title],',
      '[Department / Institution Name]',
      '',
      '**Subject:** Request for Permission to [Purpose — e.g., Attend Technical Workshop / Event]',
      '',
      'Respected Sir/Madam,',
      '',
      'I am **[Your Name]**, Roll Number **[Roll Number]**, studying in **[Year / Class]**. I kindly request your permission to **[clearly state purpose, e.g., attend the workshop / leave early / participate in the event]** on **[Date(s)]**.',
      '',
      'I assure you that I will complete all missed coursework and assignments promptly. Kindly grant me permission for the same.',
      '',
      'Thanking you,',
      '',
      'Yours sincerely,',
      '**[Your Name]**',
      '[Roll Number] | [Date]',
    ].join('\n');
  }

  if (/\bleave\b|\bsick\b|\babsent\b/.test(low)) {
    return [
      'To,',
      'The Head of Department / Manager,',
      '[Institution / Company Name]',
      '',
      '**Subject:** Application for Leave from [Start Date] to [End Date]',
      '',
      'Respected Sir/Madam,',
      '',
      'I am writing to request leave for **[Number of Days] day(s)** from **[Start Date]** to **[End Date]** due to **[reason, e.g., medical recovery / family commitment]**.',
      '',
      'I have arranged to catch up on any pending work/notes and will resume regular responsibilities on **[Return Date]**. Kindly approve my leave request.',
      '',
      'Thanking you,',
      '',
      'Yours sincerely,',
      '**[Your Name]**',
      '[Roll Number / Employee ID] | [Contact Details]',
    ].join('\n');
  }

  return [
    `**Subject:** [Clear Subject Line for: ${String(rawMessage || '').trim()}]`,
    '',
    'Dear [Recipient Name],',
    '',
    `I am writing regarding **${String(rawMessage || '').trim()}**. [Insert the main request or key details concisely in 2–3 clear sentences with relevant dates or identifiers.]`,
    '',
    'Please let me know if you need any further information or supporting details. Thank you for your time and consideration.',
    '',
    'Best regards,',
    '**[Your Full Name]**',
    '[Your Title / Roll Number] | [Contact Details]',
  ].join('\n');
}

function buildInterviewPrepReply(rawMessage) {
  const topic = detectProgrammingOrCsTopic(rawMessage);
  const low = String(rawMessage || '').toLowerCase();

  if (/\bresume\b/.test(low)) {
    return [
      '### Practical Resume Guidance',
      '1. **Keep it 1 page** with clean sections: Education, Technical Skills, Projects, Internships/Achievements.',
      '2. **Use strong action + impact bullets:** *"Built a REST API with Node.js & MySQL reducing query latency by 35%"* rather than *"Worked on backend project."*',
      '3. **Tailor skills honestly:** Group by Languages, Frameworks, Databases, and Tools — only list what you can defend live in an interview.',
      '4. **Highlight 2–3 solid projects** with problem solved, tech stack, and measurable outcome or live link.',
    ].join('\n');
  }

  if (topic) {
    return [
      `### ${topic} Technical Interview Preparation`,
      '**High-Frequency Interview Questions & How to Answer Them:**',
      `1. **Core Fundamentals:** Be ready to explain how ${topic} works internally (memory, lifecycle, or execution model) in 60 seconds with a real project example.`,
      `2. **Tradeoffs & Best Practices:** Expect *"Why choose this approach over alternatives?"* — explain complexity, scalability, or maintainability.`,
      '3. **Live Coding / Debugging:** Talk through edge cases first (empty inputs, nulls, duplicates, bounds) before writing code, then verify time and space complexity.',
      `4. **Project Defense:** Explain the hardest bug you fixed using ${topic} and how you verified the fix.`,
    ].join('\n');
  }

  return [
    '### Practical Interview Preparation Guide',
    '**Top HR Questions with Winning Answer Frameworks:**',
    '1. **"Tell me about yourself."**\n   - **Formula (Present -> Past -> Future):** Start with your current degree/role and core skills, highlight 1 strong project or achievement, and close with why you fit this role.',
    '2. **"What are your strengths and weaknesses?"**\n   - **Strength:** Pick one directly tied to the job (e.g., structured debugging) and back it with a quick example.\n   - **Weakness:** Pick a real non-fatal skill you actively improve (e.g., public speaking -> taking weekly mock demos).',
    '3. **"Tell me about a challenge you overcame." (STAR Method)**\n   - **S**ituation -> **T**ask -> **A**ction you personally took -> measurable **R**esult.',
    '',
    '**Quick Interview Tips:**',
    '- Listen carefully and ask clarifying questions before answering.',
    '- Keep answers concise (60–90 seconds) and concrete rather than memorized.',
    '- Prepare 2 thoughtful questions to ask the interviewer at the end (team workflow, onboarding expectations).',
  ].join('\n');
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
      if (!trimmed) return `Line ${idx + 1}: Blank spacing line.`;
      if (/^#include/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Includes standard library headers for I/O or utilities.`;
      if (/^import\s+/.test(trimmed) || /^from\s+/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Imports required modules or classes into scope.`;
      if (/^(int|void|public|def|function|const|let)\b/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Declares a function, method, or variable.`;
      if (/^(for|while)\b/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Loops while the condition stays true.`;
      if (/^(if|else)\b/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Evaluates a conditional branch.`;
      if (/^return\b/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Returns the result back to the caller.`;
      if (/(printf|cout|System\.out|print|console\.log)/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Prints output to the console.`;
      if (/^[{}]+$/.test(trimmed)) return `Line ${idx + 1} (\`${trimmed}\`): Opens or closes a block scope.`;
      return `Line ${idx + 1} (\`${trimmed}\`): Executes statement / updates program state.`;
    });

    return ['### Line-by-Line Code Walkthrough', ...explanations.map((e) => `- ${e}`)].join('\n');
  }

  return 'Please paste the **C, C++, Java, JavaScript, SQL, or Python** code you want me to explain line by line.';
}

function buildVivaQuestionsReply(topicLabel) {
  const subject = topicLabel || 'Computer Science';
  if (subject === 'Python') {
    const qs = [
      ['What is the difference between a list and a tuple?', 'Lists (`[]`) are mutable; tuples (`()`) are immutable and faster to iterate.'],
      ['What is PEP 8?', 'Python Enhancement Proposal 8 — the official code formatting and style guide.'],
      ['How does Python manage memory?', 'Reference counting combined with a cyclic garbage collector in a private heap.'],
      ['What is the difference between `is` and `==`?', '`==` compares values; `is` checks if both variables refer to the exact same object in memory.'],
      ['What are `*args` and `**kwargs`?', '`*args` collects variable positional arguments as a tuple; `**kwargs` collects keyword arguments as a dictionary.'],
      ['What is a decorator?', 'A higher-order function modifying another function using `@decorator` syntax.'],
      ['Explain list comprehension with an example.', '`[x * x for x in range(5) if x % 2 == 0]` builds `[0, 4, 16]` concisely.'],
      ['What does `yield` do?', 'Turns a function into a lazy generator producing one item at a time without storing everything in memory.'],
      ['Difference between shallow copy and deep copy?', '`copy.copy()` copies outer references only; `copy.deepcopy()` clones nested objects recursively.'],
      ['How do `try / except / else / finally` work?', '`try` runs risky code, `except` handles errors, `else` runs if no error occurred, and `finally` always executes cleanup.'],
    ];
    return [
      '### Python Viva Questions & Answers',
      ...qs.map(([q, a], i) => `**${i + 1}. ${q}**\nAnswer: ${a}`),
    ].join('\n\n');
  }

  return [
    `### Viva Questions & Answers (${subject})`,
    `1. **What core problem does ${subject} solve?**\nAnswer: It structures data, logic, or system execution cleanly with predictable reliability and complexity.`,
    `2. **What are the primary operations or components in ${subject}?**\nAnswer: Explain the core building blocks, inputs/outputs, and edge conditions clearly.`,
    `3. **Explain one key tradeoff engineers watch for in ${subject}.**\nAnswer: Time vs space efficiency, synchronization/consistency guarantees, or scalability under real workloads.`,
  ].join('\n\n');
}

function buildRoadmapReply(topicLabel) {
  const subject = topicLabel || 'Software Development';
  return [
    `### 30-Day ${subject} Learning Roadmap`,
    '**Week 1 (Days 1–7) — Foundations:** Core syntax/concepts, setup, data types, control flow, and 15 starter exercises.',
    '**Week 2 (Days 8–14) — Core Mechanics:** Modular design, core data structures or architecture, and 20 hand-traced problems.',
    '**Week 3 (Days 15–21) — Applied Building:** Error handling, standard libraries/APIs, and building 1 end-to-end mini project.',
    '**Week 4 (Days 22–30) — Interview & Exam Prep:** Timed practice tests, optimization/debugging, and revision.',
  ].join('\n\n');
}

function buildMcqReply(topicLabel) {
  const subject = topicLabel || 'Computer Science';
  return [
    `### Practice MCQs (${subject})`,
    '1. Which metric best captures how algorithm runtime grows with input size `n`?\nA) Line count\nB) Asymptotic time complexity (Big-O)\nC) File extension\nD) Screen resolution\n**Answer:** B — Big-O measures scaling behavior independent of hardware.',
    '',
    '2. What is the main goal of validating boundary inputs before processing?\nA) Prevent off-by-one, null, or overflow defects early\nB) Slow execution\nC) Increase memory use\nD) Skip testing\n**Answer:** A — Boundary checks catch edge-case failures immediately.',
  ].join('\n');
}

function buildTopicKnowledgeReply(query, relatedTopics) {
  const q = String(query || '').trim();
  const low = q.toLowerCase();

  if (/^(hi|hello|hey|good\s+(morning|afternoon|evening))\b/.test(low)) {
    return "Hello! How can I help you today? You can ask academic CS questions, debug or write code (Java, C, Python, JS, SQL), practice for interviews, draft official letters/emails, or get explanations in Telugu.";
  }

  if (/^(thanks|thank\s+you)\b/.test(low)) {
    return "You're welcome! Let me know if you need help with anything else.";
  }

  if (/introduce\s+your\s*self|who\s+are\s+you|about\s+yourself|what\s+can\s+you\s+do/.test(low)) {
    return [
      "Hello! I'm **GNITS AI Assistant**, a general-purpose AI assistant with specialized knowledge of GNITS academics.",
      '',
      'I can help you with:',
      '- **Academic & CS Subjects:** Algorithms, DSA, DBMS, OS, Networks, Math, Science, Java, C, C++, Python, JavaScript, SQL, DevOps',
      '- **Career, Resume & Interviews:** HR/technical interview prep, resume improvements, and career guidance',
      '- **Letters, Emails & Writing:** Resignation letters, leave/permission letters, official emails, and creative writing',
      '- **General Knowledge, Productivity & Planning:** Travel itineraries, study/work productivity, everyday questions, and Telugu explanations',
    ].join('\n');
  }

  if (/what\s+is\s+chatgpt/.test(low)) {
    return '**ChatGPT** is a conversational AI model built by OpenAI based on the Transformer architecture (*Generative Pre-trained Transformer*). It generates explanations, writes/debugs code, drafts documents, and answers questions in natural language based on patterns learned during training and human-feedback fine-tuning.';
  }

  const lang = detectProgrammingOrCsTopic(q);
  if (lang === 'Java') {
    return [
      '### Java Programming Overview',
      '**Java** is an object-oriented, strongly typed language compiled to platform-independent bytecode that runs on the JVM.',
      '```java',
      'public class Main {',
      '    public static void main(String[] args) {',
      '        System.out.println("Hello from Java!");',
      '    }',
      '}',
      '```',
      'Core areas: OOP (Encapsulation, Inheritance, Polymorphism, Abstraction), Collections (`List`, `Map`, `Set`), Exception Handling, Multithreading, and Streams.',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  if (lang === 'C Programming') {
    return [
      '### C Programming Overview',
      '**C** is a fast procedural systems language giving direct control over memory via pointers and structs.',
      '```c',
      '#include <stdio.h>',
      'int main(void) {',
      '    int nums[] = {10, 20, 30};',
      '    printf("First = %d\\n", *nums);',
      '    return 0;',
      '}',
      '```',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  if (lang === 'DSA') {
    return [
      '### Data Structures & Algorithms (DSA)',
      '- **Array:** Contiguous O(1) indexed access',
      '- **Linked List:** Node pointers for O(1) insert/delete at known positions',
      '- **Stack (LIFO) & Queue (FIFO):** Expression parsing, undo history, BFS, task scheduling',
      '- **Trees & Graphs:** BST/AVL O(log n) search, BFS/DFS, Dijkstra shortest path',
      '- **Algorithms:** Binary Search O(log n), Merge/Quick Sort O(n log n), Dynamic Programming',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  if (lang === 'DBMS') {
    return [
      '### Database Management System (DBMS)',
      'A **DBMS** manages structured databases safely with SQL, schemas, indexing, and transactions (`ACID`: Atomicity, Consistency, Isolation, Durability).',
      '```sql',
      'SELECT name, department FROM students WHERE year = 3;',
      '```',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  if (lang === 'Operating Systems') {
    return [
      '### Operating Systems',
      'Core responsibilities: **Process & CPU Scheduling** (FCFS, SJF, Round Robin), **Synchronization** (Mutex/Semaphores), **Deadlocks** (Banker’s Algorithm), **Virtual Memory** (Paging, TLB, Page Replacement), and **File Systems**.',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  if (lang === 'Machine Learning') {
    return [
      '### Machine Learning',
      '**Supervised Learning** trains on labeled examples (Regression, Decision Trees, SVM); **Unsupervised Learning** discovers clusters/patterns (K-Means, PCA); **Reinforcement Learning** learns policies from rewards.',
      formatRelatedSection(relatedTopics),
    ].join('\n');
  }

  if (lang) {
    const pack = detectDomainPack(q);
    return [
      `### ${lang}: ${q}`,
      `Key concepts: ${pack.stages.join(' -> ')}.`,
      pack.codeTemplate ? `\n\`\`\`${pack.language || 'text'}\n${pack.codeTemplate(q)}\n\`\`\`` : '',
      formatRelatedSection(relatedTopics),
    ].filter(Boolean).join('\n');
  }

  // Natural general answer — do NOT force academic syllabus templates or random Python snippets
  return `I'd be glad to help with **"${q}"** cleanly right here. Currently the live AI model server key is not connected on this backend instance, so for open-ended questions please connect your Groq/OpenAI/Gemini key on the server (or let me know if you want a **letter/document, interview prep, MCQ/viva set, Telugu explanation, or Java/C/Python/SQL walkthrough**).`;
}

function buildBuiltInAssistantReply({ message, mode = 'general', relatedTopics = [] }) {
  const cleanMsg = String(message || '').trim();
  const low = cleanMsg.toLowerCase();
  const detectedTopic = detectProgrammingOrCsTopic(cleanMsg);

  // 1. Letters & Official Documents take priority when explicitly asked
  if (/\b(resignation|leave\s+application|leave\s+letter|permission\s+letter|cover\s+letter|bonafide|write\s+(a|an)\s+(letter|email)|draft\s+(a|an)\s+(letter|email)|sick\s+leave)\b/.test(low)) {
    return buildLetterOrDocumentReply(cleanMsg);
  }

  // 2. Interview Preparation & Resume Guidance
  if (/\b(hr\s+question|hr\s+interview|interview\s+tips|resume|tell\s+me\s+about\s+yourself|mock\s+interview|interview\s+prep)\b/.test(low)) {
    return buildInterviewPrepReply(cleanMsg);
  }

  // 3. Telugu Explanations
  if (mode === 'telugu' || /\btelugu\b/.test(low)) {
    const cleanTopic = cleanMsg.replace(/\bin\s+telugu\b/gi, '').trim() || 'ఈ అంశం';
    return [
      `### తెలుగులో సులభ వివరణ: ${cleanTopic}`,
      `${cleanTopic} గురించి ముఖ్యమైన విషయాలు:`,
      '',
      buildTopicKnowledgeReply(cleanTopic, []),
    ].join('\n');
  }

  // 4. Programming / Code Line-by-Line Explanation
  if (mode === 'code_explain' || /line\s*by\s*line|explain\s+this\s+program|trace\s+this\s+code/.test(low) || (cleanMsg.includes('\n') && /[;{}()]/.test(cleanMsg))) {
    return buildLineByLineExplanation(cleanMsg);
  }

  // 5. Viva & MCQs
  if (mode === 'viva' || /\bviva\b|\binterview\s+questions?\b/.test(low)) {
    return buildVivaQuestionsReply(detectedTopic);
  }
  if (mode === 'mcq' || /\bmcqs?\b|\bmultiple\s+choice\b/.test(low)) {
    return buildMcqReply(detectedTopic);
  }

  // 6. Roadmaps & Comparisons
  if (mode === 'roadmap' || /\broadmap\b|\b30[- ]day\b|\bstudy\s+plan\b/.test(low)) {
    return buildRoadmapReply(detectedTopic);
  }
  if (mode === 'compare' || /\bdifference\s+between\b|\bcompare\b/.test(low)) {
    return [
      `### Comparison: ${cleanMsg}`,
      '1. **Primary Purpose:** Compare what problem each option is built to solve.',
      '2. **Behavior & Performance:** Compare syntax/architecture, runtime speed, and resource use.',
      '3. **When to Choose Which:** State clear real-world scenarios for both.',
    ].join('\n');
  }

  // 7. General & Academic Knowledge
  return buildTopicKnowledgeReply(cleanMsg, relatedTopics);
}

module.exports = {
  buildBuiltInAssistantReply,
};
