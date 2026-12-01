export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export interface PublicMcqQuestion {
  id: string;
  subjectId: string;
  subjectLabel: string;
  topic: string;
  difficulty: DifficultyLevel;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface DailyChallengeItem {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  topic: string;
  description: string;
  constraints: string[];
  sampleInput: string;
  sampleOutput: string;
  testCases: { input: string; expectedOutput: string }[];
  solutionExplanation: string;
  starterCode: Record<'python' | 'cpp' | 'java' | 'c' | 'js', string>;
}

export const PUBLIC_MCQ_BANK: PublicMcqQuestion[] = [
  {
    id: 'mcq-c-1',
    subjectId: 'c-programming',
    subjectLabel: 'C Programming',
    topic: 'Pointers & Memory',
    difficulty: 'Easy',
    question: 'If p is an int* pointer on a 64-bit machine where sizeof(int) = 4, by how many bytes does p + 1 advance?',
    options: ['1 byte', '2 bytes', '4 bytes', '8 bytes'],
    correctIndex: 2,
    explanation: 'C pointer arithmetic scales additions by sizeof(*p). Adding 1 to an int* moves forward by sizeof(int) = 4 bytes.',
  },
  {
    id: 'mcq-c-2',
    subjectId: 'c-programming',
    subjectLabel: 'C Programming',
    topic: 'Strings',
    difficulty: 'Medium',
    question: 'Which standard C library call safely compares whether two null-terminated strings s1 and s2 contain identical text?',
    options: ['s1 == s2', 'strcmp(s1, s2) == 0', 'strcpy(s1, s2)', 'strlen(s1) == strlen(s2)'],
    correctIndex: 1,
    explanation: 'Using == compares base pointer addresses rather than characters; strcmp returns 0 when both strings match byte-for-byte.',
  },
  {
    id: 'mcq-cpp-1',
    subjectId: 'cpp-programming',
    subjectLabel: 'C++ Programming',
    topic: 'STL Maps',
    difficulty: 'Easy',
    question: 'What is the guaranteed worst-case lookup time complexity of std::map<int, int>::find(key)?',
    options: ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)'],
    correctIndex: 1,
    explanation: 'std::map uses a self-balancing Red-Black tree internally, guaranteeing O(log N) lookup in the worst case.',
  },
  {
    id: 'mcq-cpp-2',
    subjectId: 'cpp-programming',
    subjectLabel: 'C++ Programming',
    topic: 'Polymorphism',
    difficulty: 'Hard',
    question: 'What bug occurs if a derived object is passed by value to a function taking a Base parameter?',
    options: ['Dynamic binding', 'Object slicing', 'Null dereference', 'Heap corruption'],
    correctIndex: 1,
    explanation: 'Copying Derived into a Base value parameter slices off derived member fields and derived virtual table behavior.',
  },
  {
    id: 'mcq-java-1',
    subjectId: 'java-programming',
    subjectLabel: 'Java Programming',
    topic: 'Strings & Collections',
    difficulty: 'Easy',
    question: 'Which Java class is recommended for appending thousands of substrings inside a loop without O(N^2) allocations?',
    options: ['String', 'StringBuilder', 'Objects', 'Scanner'],
    correctIndex: 1,
    explanation: 'String is immutable so += creates a new object per iteration; StringBuilder appends in amortized O(1) inside a resizable character array.',
  },
  {
    id: 'mcq-java-2',
    subjectId: 'java-programming',
    subjectLabel: 'Java Programming',
    topic: 'Collections Framework',
    difficulty: 'Medium',
    question: 'Which pair of Object methods must stay mutually consistent when custom classes serve as HashMap keys?',
    options: ['toString() and clone()', 'equals() and hashCode()', 'compareTo() and wait()', 'finalize() and notify()'],
    correctIndex: 1,
    explanation: 'HashMap locates a bucket via hashCode() and checks exact key match via equals(); equal objects must produce equal hash codes.',
  },
  {
    id: 'mcq-py-1',
    subjectId: 'python-programming',
    subjectLabel: 'Python Programming',
    topic: 'Data Structures',
    difficulty: 'Easy',
    question: 'What is the time complexity of checking x in my_set vs. x in my_list on N elements in Python?',
    options: ['O(N) vs O(N)', 'O(1) avg vs O(N)', 'O(log N) vs O(1)', 'O(N) vs O(1)'],
    correctIndex: 1,
    explanation: 'Python sets use hash tables giving O(1) average containment checks, whereas lists scan sequentially in O(N).',
  },
  {
    id: 'mcq-py-2',
    subjectId: 'python-programming',
    subjectLabel: 'Python Programming',
    topic: 'Functions & Pitfalls',
    difficulty: 'Medium',
    question: 'What happens if a Python function defines def append_val(v, arr=[]): across repeated calls without passing arr?',
    options: ['SyntaxError is thrown', 'arr resets to [] every call', 'All calls mutate the same shared list object', 'arr becomes immutable'],
    correctIndex: 2,
    explanation: 'Default parameter expressions evaluate once at function definition time; use arr=None and initialize arr = [] inside the body.',
  },
  {
    id: 'mcq-dsa-1',
    subjectId: 'dsa',
    subjectLabel: 'Data Structures & Algorithms',
    topic: 'Sliding Window & Graphs',
    difficulty: 'Medium',
    question: 'Which traversal finds the minimum-edge shortest path between two vertices in an unweighted graph?',
    options: ['Depth-First Search (DFS)', 'Breadth-First Search (BFS)', 'Post-order Traversal', 'Topological Sort'],
    correctIndex: 1,
    explanation: 'BFS explores all vertices at distance d before distance d+1, so the first visit to the target gives the fewest edges.',
  },
  {
    id: 'mcq-dsa-2',
    subjectId: 'dsa',
    subjectLabel: 'Data Structures & Algorithms',
    topic: 'Complexity & DP',
    difficulty: 'Hard',
    question: 'Which two properties qualify a problem cleanly for Dynamic Programming optimization?',
    options: [
      'Balanced trees and hashing',
      'Optimal substructure and overlapping subproblems',
      'Disjoint cycles and greedy choice',
      'Constant space and quadratic loops',
    ],
    correctIndex: 1,
    explanation: 'DP avoids exponential recomputation when subproblems overlap repeatedly and optimal global solutions compose from optimal subsolutions.',
  },
  {
    id: 'mcq-dbms-1',
    subjectId: 'dbms',
    subjectLabel: 'DBMS',
    topic: 'SQL Clauses',
    difficulty: 'Medium',
    question: 'Which SQL clause filters grouped rows AFTER COUNT(), SUM(), or AVG() aggregation runs?',
    options: ['WHERE', 'ORDER BY', 'HAVING', 'DISTINCT'],
    correctIndex: 2,
    explanation: 'WHERE filters individual input rows prior to grouping, whereas HAVING filters groups produced by GROUP BY.',
  },
  {
    id: 'mcq-dbms-2',
    subjectId: 'dbms',
    subjectLabel: 'DBMS',
    topic: 'Normalization',
    difficulty: 'Hard',
    question: 'Which normal form strictly eliminates ALL non-trivial functional dependencies X -> Y where X is not a superkey?',
    options: ['1NF', '2NF', '3NF', 'BCNF'],
    correctIndex: 3,
    explanation: 'BCNF requires the determinant X of every non-trivial dependency X -> Y to be a superkey (3NF permits prime-attribute RHS exceptions).',
  },
  {
    id: 'mcq-os-1',
    subjectId: 'operating-systems',
    subjectLabel: 'Operating Systems',
    topic: 'Deadlocks',
    difficulty: 'Medium',
    question: 'Breaking which condition prevents deadlock simply by enforcing a global numeric lock ordering?',
    options: ['Mutual Exclusion', 'Hold and Wait', 'Circular Wait', 'Preemption'],
    correctIndex: 2,
    explanation: 'If processes must acquire locks in strictly increasing lock IDs, no cycle of waiting processes can ever form (Circular Wait cannot occur).',
  },
  {
    id: 'mcq-os-2',
    subjectId: 'operating-systems',
    subjectLabel: 'Operating Systems',
    topic: 'CPU Scheduling',
    difficulty: 'Easy',
    question: 'Which CPU scheduling algorithm minimizes average waiting time for a fixed set of processes available at t = 0?',
    options: ['FCFS', 'Round Robin', 'Shortest Job First (SJF)', 'Priority with Aging'],
    correctIndex: 2,
    explanation: 'Executing the shortest remaining CPU burst first minimizes cumulative waiting duration across queued tasks.',
  },
  {
    id: 'mcq-cn-1',
    subjectId: 'computer-networks',
    subjectLabel: 'Computer Networks',
    topic: 'Transport & Subnetting',
    difficulty: 'Easy',
    question: 'What packet sequence establishes a reliable TCP connection between client and server?',
    options: ['REQ -> RESP', 'SYN -> SYN-ACK -> ACK', 'DNS -> HTTP -> FIN', 'ACK -> SYN -> RST'],
    correctIndex: 1,
    explanation: 'TCP uses a 3-way handshake (SYN, SYN-ACK, ACK) to synchronize initial sequence numbers bidirectionally.',
  },
  {
    id: 'mcq-cn-2',
    subjectId: 'computer-networks',
    subjectLabel: 'Computer Networks',
    topic: 'CIDR Subnetting',
    difficulty: 'Medium',
    question: 'How many usable host IPv4 addresses are available inside a /26 subnet?',
    options: ['30', '62', '64', '126'],
    correctIndex: 1,
    explanation: '32 - 26 = 6 host bits -> 2^6 = 64 total addresses minus network ID and broadcast = 62 usable host IPs.',
  },
  {
    id: 'mcq-oop-1',
    subjectId: 'oop',
    subjectLabel: 'Object-Oriented Programming',
    topic: 'Four Pillars',
    difficulty: 'Easy',
    question: 'Which OOP principle lets different subclass implementations respond cleanly to the same interface method call at runtime?',
    options: ['Encapsulation', 'Polymorphism', 'Static linking', 'Data redundancy'],
    correctIndex: 1,
    explanation: 'Runtime polymorphism dispatches method invocations according to the concrete runtime object rather than static reference type.',
  },
  {
    id: 'mcq-ml-1',
    subjectId: 'machine-learning',
    subjectLabel: 'Machine Learning',
    topic: 'Evaluation & Leakage',
    difficulty: 'Medium',
    question: 'Why must feature scaling parameters (mean & standard deviation) be computed ONLY on the training split?',
    options: [
      'To reduce GPU memory only',
      'To prevent test data statistics from leaking into training',
      'Because StandardScaler crashes on test rows',
      'To increase bias deliberately',
    ],
    correctIndex: 1,
    explanation: 'Fitting scalers on combined train+test data leaks held-out test distribution information, invalidating generalization estimates.',
  },
  {
    id: 'mcq-ai-1',
    subjectId: 'artificial-intelligence',
    subjectLabel: 'Artificial Intelligence',
    topic: 'Search Algorithms',
    difficulty: 'Medium',
    question: 'What property must heuristic h(n) satisfy for tree-search A* to guarantee finding a minimum-cost optimal path?',
    options: [
      'h(n) >= true remaining cost',
      '0 <= h(n) <= true remaining cost (Admissible)',
      'h(n) = g(n)^2',
      'h(n) is randomized per node',
    ],
    correctIndex: 1,
    explanation: 'An admissible heuristic never overestimates actual remaining path cost, guaranteeing A* cannot overlook a cheaper solution.',
  },
  {
    id: 'mcq-web-1',
    subjectId: 'web-development',
    subjectLabel: 'Web Development',
    topic: 'HTTP & Security',
    difficulty: 'Easy',
    question: 'Which HTTP status code properly indicates that a caller provided valid identity credentials, yet lacks permission for the target resource?',
    options: ['400 Bad Request', '401 Unauthorized', '403 Forbidden', '404 Not Found'],
    correctIndex: 2,
    explanation: '401 signals missing or invalid authentication; 403 signals authenticated identity lacks authorization/role permission.',
  },
];

export const DAILY_CHALLENGES: DailyChallengeItem[] = [
  {
    id: 'daily-palindrome-num',
    title: 'Numeric Palindrome Check',
    difficulty: 'Easy',
    topic: 'Math & Loops',
    description:
      'Given an integer N on standard input, print "Palindrome" if N reads identically forward and backward (non-negative), otherwise print "Not Palindrome".',
    constraints: ['-10^9 <= N <= 10^9', 'Avoid converting to a string if practicing numeric extraction'],
    sampleInput: '12321',
    sampleOutput: 'Palindrome',
    testCases: [
      { input: '12321', expectedOutput: 'Palindrome' },
      { input: '1234', expectedOutput: 'Not Palindrome' },
      { input: '-121', expectedOutput: 'Not Palindrome' },
    ],
    solutionExplanation:
      'Negative integers cannot be palindromes. For non-negative N, build reversed = reversed * 10 + (n % 10) in O(log10 N) time and compare against original N.',
    starterCode: {
      python: `n = int(input().strip())\nif n < 0:\n    print("Not Palindrome")\nelse:\n    orig, rev = n, 0\n    while n > 0:\n        rev = rev * 10 + (n % 10)\n        n //= 10\n    print("Palindrome" if rev == orig else "Not Palindrome")`,
      cpp: `#include <iostream>\nusing namespace std;\nint main() {\n    long long n; cin >> n;\n    if (n < 0) { cout << "Not Palindrome\\n"; return 0; }\n    long long orig = n, rev = 0;\n    while (n > 0) { rev = rev * 10 + (n % 10); n /= 10; }\n    cout << (rev == orig ? "Palindrome" : "Not Palindrome") << "\\n";\n    return 0;\n}`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        long n = sc.nextLong();\n        if (n < 0) { System.out.println("Not Palindrome"); return; }\n        long orig = n, rev = 0;\n        while (n > 0) { rev = rev * 10 + (n % 10); n /= 10; }\n        System.out.println(rev == orig ? "Palindrome" : "Not Palindrome");\n    }\n}`,
      c: `#include <stdio.h>\nint main(void) {\n    long long n; scanf("%lld", &n);\n    if (n < 0) { printf("Not Palindrome\\n"); return 0; }\n    long long orig = n, rev = 0;\n    while (n > 0) { rev = rev * 10 + (n % 10); n /= 10; }\n    printf("%s\\n", rev == orig ? "Palindrome" : "Not Palindrome");\n    return 0;\n}`,
      js: `const fs = require("fs");\nconst n = Number(fs.readFileSync(0, "utf8").trim());\nif (n < 0) console.log("Not Palindrome");\nelse {\n  let t = n, rev = 0;\n  while (t > 0) { rev = rev * 10 + (t % 10); t = Math.floor(t / 10); }\n  console.log(rev === n ? "Palindrome" : "Not Palindrome");\n}`,
    },
  },
  {
    id: 'daily-max-window-sum',
    title: 'Maximum Subarray Sum of Size K',
    difficulty: 'Medium',
    topic: 'Sliding Window',
    description:
      'First line contains two integers N and K. Second line contains N space-separated integers. Print the maximum sum of any contiguous subarray of length K.',
    constraints: ['1 <= K <= N <= 10^5', '-10^4 <= arr[i] <= 10^4'],
    sampleInput: `6 3\n2 1 5 1 3 2`,
    sampleOutput: '9',
    testCases: [
      { input: `6 3\n2 1 5 1 3 2`, expectedOutput: '9' },
      { input: `4 2\n10 20 5 30`, expectedOutput: '35' },
    ],
    solutionExplanation:
      'Compute the initial sum of indices 0..K-1, then slide the window one position at a time adding arr[i] and removing arr[i - K] in O(N) total time.',
    starterCode: {
      python: `n, k = map(int, input().split())\narr = list(map(int, input().split()))\ncur = sum(arr[:k])\nbest = cur\nfor i in range(k, n):\n    cur += arr[i] - arr[i - k]\n    best = max(best, cur)\nprint(best)`,
      cpp: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main() {\n    int n, k; cin >> n >> k;\n    vector<long long> a(n);\n    for (int i = 0; i < n; i++) cin >> a[i];\n    long long cur = 0;\n    for (int i = 0; i < k; i++) cur += a[i];\n    long long best = cur;\n    for (int i = k; i < n; i++) { cur += a[i] - a[i - k]; best = max(best, cur); }\n    cout << best << "\\n";\n}`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt(), k = sc.nextInt();\n        long[] a = new long[n];\n        for (int i = 0; i < n; i++) a[i] = sc.nextLong();\n        long cur = 0;\n        for (int i = 0; i < k; i++) cur += a[i];\n        long best = cur;\n        for (int i = k; i < n; i++) { cur += a[i] - a[i - k]; best = Math.max(best, cur); }\n        System.out.println(best);\n    }\n}`,
      c: `#include <stdio.h>\nint main(void) {\n    int n, k; scanf("%d %d", &n, &k);\n    long long a[100005], cur = 0;\n    for (int i = 0; i < n; i++) scanf("%lld", &a[i]);\n    for (int i = 0; i < k; i++) cur += a[i];\n    long long best = cur;\n    for (int i = k; i < n; i++) { cur += a[i] - a[i - k]; if (cur > best) best = cur; }\n    printf("%lld\\n", best);\n    return 0;\n}`,
      js: `const fs = require("fs");\nconst tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);\nconst [n, k] = tokens;\nconst a = tokens.slice(2, 2 + n);\nlet cur = a.slice(0, k).reduce((s, x) => s + x, 0), best = cur;\nfor (let i = k; i < n; i++) { cur += a[i] - a[i - k]; if (cur > best) best = cur; }\nconsole.log(best);`,
    },
  },
  {
    id: 'daily-balanced-brackets',
    title: 'Balanced Parentheses Validator',
    difficulty: 'Medium',
    topic: 'Stacks',
    description:
      'Given a string containing only brackets (), [], {}, print "Valid" if every bracket opens and closes in proper nested order, otherwise print "Invalid".',
    constraints: ['1 <= |s| <= 10^4'],
    sampleInput: '({[]})',
    sampleOutput: 'Valid',
    testCases: [
      { input: '({[]})', expectedOutput: 'Valid' },
      { input: '([)]', expectedOutput: 'Invalid' },
      { input: '(((', expectedOutput: 'Invalid' },
    ],
    solutionExplanation:
      'Push opening brackets onto a stack; on each closing bracket verify the stack is non-empty and the top matches its pair, then confirm stack emptiness at completion.',
    starterCode: {
      python: `s = input().strip()\npairs = {')': '(', ']': '[', '}': '{'}\nst = []\nok = True\nfor ch in s:\n    if ch in '([{':\n        st.append(ch)\n    elif not st or st.pop() != pairs.get(ch):\n        ok = False\n        break\nprint("Valid" if ok and not st else "Invalid")`,
      cpp: `#include <iostream>\n#include <stack>\nusing namespace std;\nint main() {\n    string s; cin >> s;\n    stack<char> st;\n    bool ok = true;\n    for (char c : s) {\n        if (c == '(' || c == '[' || c == '{') st.push(c);\n        else if (st.empty() || (c == ')' && st.top() != '(') || (c == ']' && st.top() != '[') || (c == '}' && st.top() != '{')) { ok = false; break; }\n        else st.pop();\n    }\n    cout << (ok && st.empty() ? "Valid" : "Invalid") << "\\n";\n}`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        String s = new Scanner(System.in).next().trim();\n        Deque<Character> st = new ArrayDeque<>();\n        boolean ok = true;\n        for (char c : s.toCharArray()) {\n            if (c == '(' || c == '[' || c == '{') st.push(c);\n            else if (st.isEmpty() || (c == ')' && st.pop() != '(') || (c == ']' && st.pop() != '[') || (c == '}' && st.pop() != '{')) { ok = false; break; }\n        }\n        System.out.println(ok && st.isEmpty() ? "Valid" : "Invalid");\n    }\n}`,
      c: `#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char s[10005], st[10005]; scanf("%10000s", s);\n    int top = -1, ok = 1;\n    for (int i = 0; s[i]; i++) {\n        char c = s[i];\n        if (c == '(' || c == '[' || c == '{') st[++top] = c;\n        else if (top < 0 || (c == ')' && st[top] != '(') || (c == ']' && st[top] != '[') || (c == '}' && st[top] != '{')) { ok = 0; break; }\n        else top--;\n    }\n    printf("%s\\n", (ok && top == -1) ? "Valid" : "Invalid");\n    return 0;\n}`,
      js: `const fs = require("fs");\nconst s = fs.readFileSync(0, "utf8").trim();\nconst pairs = { ')': '(', ']': '[', '}': '{' }, st = [];\nlet ok = true;\nfor (const ch of s) {\n  if ("([{".includes(ch)) st.push(ch);\n  else if (!st.length || st.pop() !== pairs[ch]) { ok = false; break; }\n}\nconsole.log(ok && !st.length ? "Valid" : "Invalid");`,
    },
  },
];

export function getDailyChallengeForToday(): DailyChallengeItem {
  const now = new Date();
  const dayIndex = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86400000);
  return DAILY_CHALLENGES[dayIndex % DAILY_CHALLENGES.length];
}
