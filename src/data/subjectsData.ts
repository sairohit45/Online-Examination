export interface CsSubject {
  id: string;
  title: string;
  track: 'Programming' | 'Core CS' | 'Systems & Web' | 'AI & Data';
  shortSummary: string;
  examFocus: string[];
  featuredArticleSlug: string;
}

export interface CodingPracticeSample {
  module: string;
  title: string;
  difficulty: 'Easy' | 'Medium';
  problemStatement: string;
  sampleInput: string;
  sampleOutput: string;
  approachSummary: string;
  complexity: string;
}

export interface ResourceGuideItem {
  id: string;
  category: 'Interview Preparation' | 'Laboratory Preparation' | 'Technical Concepts';
  title: string;
  description: string;
  checklist: string[];
}

export const CS_SUBJECTS: CsSubject[] = [
  {
    id: 'c-programming',
    title: 'Programming in C',
    track: 'Programming',
    shortSummary:
      'Foundational procedural programming covering pointers, arrays, structs, dynamic allocation, and memory layout.',
    examFocus: ['Pointer arithmetic & arrays', 'Call by value vs. reference', 'Structures, unions & file I/O', 'Dynamic memory (malloc/free)'],
    featuredArticleSlug: 'c-pointers-and-memory-fundamentals',
  },
  {
    id: 'cpp-programming',
    title: 'Programming in C++',
    track: 'Programming',
    shortSummary:
      'High-performance systems and competitive programming using references, classes, templates, and the Standard Template Library.',
    examFocus: ['STL vector, map & unordered_map', 'References vs. pointers', 'Constructors & destructors', 'Time-efficient I/O & sorting'],
    featuredArticleSlug: 'cpp-stl-containers-and-references',
  },
  {
    id: 'java-programming',
    title: 'Java Programming',
    track: 'Programming',
    shortSummary:
      'Object-oriented enterprise and academic coding with JVM fundamentals, Collections Framework, exception handling, and Scanner I/O.',
    examFocus: ['String vs. StringBuilder', 'Interfaces & abstract classes', 'ArrayList, HashMap & HashSet', 'Checked vs. unchecked exceptions'],
    featuredArticleSlug: 'java-collections-and-oop-fundamentals',
  },
  {
    id: 'python-programming',
    title: 'Python Programming',
    track: 'Programming',
    shortSummary:
      'Expressive problem solving and scientific scripting using lists, dictionaries, sets, functions, and comprehensions.',
    examFocus: ['List & dict comprehensions', 'Mutability (list vs. tuple)', 'Lambda, map, filter & slicing', 'Standard stdin parsing'],
    featuredArticleSlug: 'python-data-structures-and-comprehensions',
  },
  {
    id: 'dsa',
    title: 'Data Structures and Algorithms',
    track: 'Core CS',
    shortSummary:
      'Asymptotic analysis and core problem-solving structures including arrays, linked lists, stacks, queues, trees, and DP.',
    examFocus: ['Big-O time & space complexity', 'Sliding window & two pointers', 'Recursion & backtracking', 'Dynamic programming states'],
    featuredArticleSlug: 'time-complexity-and-sliding-window-dsa',
  },
  {
    id: 'dbms',
    title: 'Database Management Systems',
    track: 'Core CS',
    shortSummary:
      'Relational data modeling, SQL queries, joins, indexing, functional dependencies, normalization, and ACID transactions.',
    examFocus: ['INNER, LEFT & SELF JOINs', '1NF, 2NF, 3NF & BCNF', 'Primary, foreign & candidate keys', 'ACID properties & isolation'],
    featuredArticleSlug: 'sql-joins-and-database-normalization',
  },
  {
    id: 'operating-systems',
    title: 'Operating Systems',
    track: 'Systems & Web',
    shortSummary:
      'Process lifecycles, CPU scheduling algorithms, synchronization primitives, deadlock prevention, and virtual memory.',
    examFocus: ['FCFS, SJF & Round Robin', 'Mutexes, semaphores & race conditions', 'Coffman deadlock conditions', 'Paging & page replacement'],
    featuredArticleSlug: 'os-process-scheduling-and-deadlocks',
  },
  {
    id: 'computer-networks',
    title: 'Computer Networks',
    track: 'Systems & Web',
    shortSummary:
      'OSI and TCP/IP layered architectures, IPv4 subnetting, transport reliability, DNS resolution, and HTTP request lifecycles.',
    examFocus: ['OSI vs. TCP/IP layers', 'TCP 3-way handshake vs. UDP', 'HTTP status codes & TLS', 'DNS lookup & routing basics'],
    featuredArticleSlug: 'tcp-ip-http-and-computer-networks',
  },
  {
    id: 'oop',
    title: 'Object-Oriented Programming',
    track: 'Core CS',
    shortSummary:
      'Software design principles centered on encapsulation, abstraction, inheritance, polymorphism, and clean class relationships.',
    examFocus: ['Encapsulation & access control', 'Compile-time vs. runtime polymorphism', 'Composition vs. inheritance', 'SOLID basics'],
    featuredArticleSlug: 'object-oriented-programming-four-pillars',
  },
  {
    id: 'machine-learning',
    title: 'Machine Learning Fundamentals',
    track: 'AI & Data',
    shortSummary:
      'Supervised and unsupervised learning pipelines, feature preprocessing, train/test splits, overfitting prevention, and metrics.',
    examFocus: ['Bias-variance tradeoff', 'Train/validation/test leakage', 'Accuracy, precision, recall & F1', 'Linear & tree-based models'],
    featuredArticleSlug: 'machine-learning-train-test-evaluation',
  },
  {
    id: 'artificial-intelligence',
    title: 'Artificial Intelligence',
    track: 'AI & Data',
    shortSummary:
      'Intelligent agents, uninformed and heuristic graph search (BFS, DFS, A*), constraint satisfaction, and knowledge representation.',
    examFocus: ['BFS, DFS & UCS trade-offs', 'Admissible heuristics in A*', 'Minimax & alpha-beta pruning', 'Propositional logic basics'],
    featuredArticleSlug: 'artificial-intelligence-search-algorithms',
  },
  {
    id: 'web-development',
    title: 'Web Development',
    track: 'Systems & Web',
    shortSummary:
      'Modern frontend and backend web architecture covering semantic HTML, RESTful APIs, JSON, CORS security, and SPA routing.',
    examFocus: ['Semantic HTML & accessibility', 'REST verbs & HTTP status codes', 'CORS & JWT authentication flow', 'Client-side routing & caching'],
    featuredArticleSlug: 'modern-web-development-rest-and-spa',
  },
];

export const CODING_PRACTICE_SAMPLES: CodingPracticeSample[] = [
  {
    module: 'Module 1 – Basic Programming',
    title: 'Reverse Digits & Palindrome Check',
    difficulty: 'Easy',
    problemStatement:
      'Given a non-negative integer N, determine whether N reads the same forward and backward without converting it into a string.',
    sampleInput: '12321',
    sampleOutput: 'Palindrome',
    approachSummary:
      'Repeatedly extract the last digit with N % 10, build the reversed number as rev = rev * 10 + digit, and compare rev with the original N.',
    complexity: 'Time: O(log10 N) | Space: O(1)',
  },
  {
    module: 'Module 2 – Pattern Programs',
    title: 'Centered Numeric Pyramid',
    difficulty: 'Easy',
    problemStatement:
      'Print an N-row symmetric numeric pyramid where row i prints ascending integers from 1 to i and descending back to 1.',
    sampleInput: '3',
    sampleOutput: '  1\n 121\n12321',
    approachSummary:
      'Use an outer loop for rows 1..N and three inner steps: leading spaces (N - i), ascending digits (1..i), and descending digits (i - 1..1).',
    complexity: 'Time: O(N^2) | Space: O(1)',
  },
  {
    module: 'Module 3 – Arrays',
    title: 'Maximum Subarray Sum of Size K',
    difficulty: 'Easy',
    problemStatement:
      'Given an array of N integers and an integer K, find the maximum possible sum of any contiguous subarray of length K.',
    sampleInput: 'N = 6, K = 3\n2 1 5 1 3 2',
    sampleOutput: '9',
    approachSummary:
      'Compute the first window of size K, then slide one element right at a time by adding arr[i] and subtracting arr[i - K] to avoid O(N*K) nested loops.',
    complexity: 'Time: O(N) | Space: O(1)',
  },
  {
    module: 'Module 4 – Strings',
    title: 'First Non-Repeating Character',
    difficulty: 'Easy',
    problemStatement:
      'Given a lowercase string S, return the first character whose total frequency in S is exactly 1, or -1 if none exists.',
    sampleInput: 'examination',
    sampleOutput: 'e',
    approachSummary:
      'Make a first pass with a 26-element frequency array, then scan S left-to-right and return the first character with count == 1.',
    complexity: 'Time: O(N) | Space: O(1)',
  },
  {
    module: 'Module 5 – Matrix',
    title: 'Primary & Secondary Diagonal Sum',
    difficulty: 'Easy',
    problemStatement:
      'Given an N x N square matrix, calculate the sum of all elements lying on either the primary or secondary diagonal without double-counting the center.',
    sampleInput: '3\n1 2 3\n4 5 6\n7 8 9',
    sampleOutput: '25',
    approachSummary:
      'Sum mat[i][i] and mat[i][N - 1 - i] in a single loop from 0 to N - 1; when N is odd, subtract the center element mat[N / 2][N / 2] once.',
    complexity: 'Time: O(N) | Space: O(1)',
  },
  {
    module: 'Module 6 – Recursion',
    title: 'Binary Search via Divide & Conquer',
    difficulty: 'Easy',
    problemStatement:
      'Given a sorted array of N distinct integers and a target T, return the 0-based index of T using recursive binary search, or -1 if absent.',
    sampleInput: '5\n10 20 30 40 50\n40',
    sampleOutput: '3',
    approachSummary:
      'Check mid = low + (high - low) / 2. Stop when low > high or arr[mid] == target; otherwise recurse on the left or right half.',
    complexity: 'Time: O(log N) | Space: O(log N)',
  },
  {
    module: 'Module 7 – Data Structures',
    title: 'Balanced Brackets Validator',
    difficulty: 'Medium',
    problemStatement:
      'Determine whether an expression containing (), {}, and [] is properly nested and balanced.',
    sampleInput: '{[()]}',
    sampleOutput: 'Valid',
    approachSummary:
      'Push opening brackets onto a stack. When a closing bracket appears, verify the stack is non-empty and its top matches the opening pair.',
    complexity: 'Time: O(N) | Space: O(N)',
  },
  {
    module: 'Module 8 – Dynamic Programming',
    title: 'Climbing Stairs Ways Count',
    difficulty: 'Medium',
    problemStatement:
      'You can climb either 1 or 2 steps at a time. Find how many distinct ways exist to reach step N.',
    sampleInput: '5',
    sampleOutput: '8',
    approachSummary:
      'Recognize the recurrence dp[i] = dp[i - 1] + dp[i - 2] with base cases dp[1] = 1, dp[2] = 2, optimized to two rolling variables.',
    complexity: 'Time: O(N) | Space: O(1)',
  },
];

export const RESOURCE_GUIDES: ResourceGuideItem[] = [
  {
    id: 'interview-prep',
    category: 'Interview Preparation',
    title: 'Technical Interview Roadmap for CS Students',
    description:
      'A structured four-week revision order covering coding fundamentals, core CS theory, SQL queries, and behavioral explanations.',
    checklist: [
      'Week 1: Master arrays, strings, hashing, and two-pointer patterns in your primary language (Java, Python, or C++).',
      'Week 2: Revise stacks, queues, linked lists, binary trees, recursion, and dynamic programming fundamentals.',
      'Week 3: Practice DBMS SQL joins/normalization, OS scheduling/deadlocks, and TCP/IP + HTTP networking questions.',
      'Week 4: Rehearse explaining your project architecture, database choices, and time/space trade-offs aloud.',
    ],
  },
  {
    id: 'lab-prep',
    category: 'Laboratory Preparation',
    title: 'Online Coding Lab & Examination Checklist',
    description:
      'Practical rules for writing clean stdin/stdout solutions that pass automated hidden test cases in coding assessments.',
    checklist: [
      'Match output formatting strictly: avoid extra prompt text like "Enter number:" when standard input/output judging is used.',
      'In Java assessments, verify whether the judge expects "public class Main" or "public class Solution" and always close/avoid unused warnings.',
      'Test edge cases locally in your head: empty input, single element, negative values, duplicates, and large bounds (use 64-bit long/long long when sums overflow 32-bit int).',
      'Check time limits before submitting nested O(N^2) loops for constraints above N = 10,000.',
    ],
  },
  {
    id: 'technical-concepts',
    category: 'Technical Concepts',
    title: 'High-Yield Core CS Concepts for Objective Quizzes',
    description:
      'Frequently tested theoretical distinctions across university quizzes and placement screening exams.',
    checklist: [
      'Memory: Stack allocation (local variables, fast LIFO) vs. Heap allocation (dynamic objects, manual/GC lifetime).',
      'Databases: WHERE filters individual rows before grouping; HAVING filters aggregated groups after GROUP BY.',
      'Operating Systems: Process (isolated address space) vs. Thread (shared heap/code, independent stack & registers).',
      'Networks: TCP (connection-oriented, ordered, reliable) vs. UDP (connectionless, low-overhead datagrams).',
    ],
  },
];
