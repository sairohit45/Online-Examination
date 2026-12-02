/**
 * backend/data/contentPacks/packCoreCS.js
 * Reviewed educational packs for Core CS: DAA, DBMS, OS, Computer Networks,
 * Automata & Compiler Design, Software Engineering, Cloud, DevOps & Security.
 */
'use strict';

module.exports = [
  {
    batch: 'batch-2-core-cs',
    subjectSlug: 'design-and-analysis-of-algorithms',
    unitNumber: 1,
    topicMatch: 'Divide and Conquer',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Divide and Conquer decomposes a problem of size n into a smaller subproblems of size n/b, solves each recursively, and merges results in f(n) work. The Master Theorem characterizes recurrence T(n) = aT(n/b) + f(n) without expanding full recursion trees every time.',
      learningObjectives: [
        'Solve recurrences via Recursion Trees, Substitution, and the Master Theorem (all 3 cases)',
        'Analyze Merge Sort (guaranteed O(n log n)) vs Quick Sort (expected O(n log n), worst-case O(n^2))',
        'Explain Strassen 7-multiplication sub-cubic O(n^2.81) matrix product',
      ],
      prerequisites: ['Asymptotic notation Big-O/Theta/Omega', 'Recursion call stack tracing'],
      detailedExplanation:
        'Given T(n) = a T(n/b) + f(n) where a >= 1 and b > 1, compare f(n) with critical exponent c_crit = log_b(a):\n1. Case 1 (Leaf-heavy): If f(n) = O(n^(c_crit - eps)), then T(n) = Theta(n^c_crit).\n2. Case 2 (Balanced across log n levels): If f(n) = Theta(n^c_crit * (log n)^k) for k >= 0, then T(n) = Theta(n^c_crit * (log n)^(k+1)).\n3. Case 3 (Root-heavy): If f(n) = Omega(n^(c_crit + eps)) and regularity a*f(n/b) <= c*f(n) holds, T(n) = Theta(f(n)).\n\nIntermediate Depth — Sorting Trade-offs: Merge Sort splits in half (a=2, b=2, f(n)=Theta(n)) matching Case 2 with k=0 -> Theta(n log n) always, stable, needing O(n) extra array space. Quick Sort partitions in-place around a pivot; worst-case already-sorted fixed pivot degrades to T(n) = T(n-1) + O(n) = O(n^2), whereas randomized pivot yields expected O(n log n) with superior cache locality.',
      importantDefinitions: [
        { term: 'Critical Exponent c_crit', definition: 'log_b(a) governing the asymptotic count of leaves n^(log_b a) in the recursion tree.' },
        { term: 'Stability in Sorting', definition: 'Equal-key elements preserve their original relative input order after sorting.' },
      ],
      keyConcepts: [
        'Binary Search: T(n) = T(n/2) + O(1) -> a=1, b=2, c_crit=0 -> Theta(log n)',
        'Merge Sort: T(n) = 2T(n/2) + O(n) -> Theta(n log n) worst case',
        'Strassen Multiplication reduces recursive sub-multiplications from 8 to 7 -> O(n^log2(7)) = O(n^2.807)',
      ],
      stepByStepExplanation:
        'To apply Master Theorem on T(n) = 4T(n/2) + n^2:\n1. Identify a=4, b=2, f(n)=n^2.\n2. Compute n^(log_2 4) = n^2.\n3. Compare f(n)=n^2 with n^2: exact match (Case 2, k=0).\n4. Multiply by log n -> Theta(n^2 log n).',
      diagramSpecs: [
        {
          title: 'Merge Sort Recursion Tree (T(n) = 2T(n/2) + cn)',
          type: 'ascii',
          caption: 'log2(n) tree levels each costing cn combine work -> Theta(n log n)',
          source:
            'Level 0:            [cn]              -> cn\n' +
            '                   /    \\\n' +
            'Level 1:      [cn/2]    [cn/2]        -> cn\n' +
            '             /   \\      /   \\\n' +
            'Leaves:    T(1) T(1)  T(1) T(1)       -> Theta(n)',
        },
      ],
      realWorldApplications: [
        'External disk sorting of multi-gigabyte tables via k-way Merge Sort',
        'Fast Fourier Transform (FFT) polynomial multiplication in O(n log n)',
      ],
      commonMistakes: [
        'Applying Master Theorem directly when f(n) falls in polynomial-vs-logarithmic gap (e.g. T(n) = 2T(n/2) + n / log n requires Recursion Tree/Extended Case 2 -> n log log n)',
        'Using deterministic first/last element pivot in Quick Sort on sorted adversarial input',
      ],
      importantPoints: [
        'Randomized pivot guarantees expected O(n log n) regardless of input permutation',
        'In-place Quick Sort still uses O(log n) avg / O(n) worst recursion stack space',
      ],
      revisionNotes: 'Case 1: n^(log_b a) dominates; Case 2: tie -> multiply log n; Case 3: f(n) dominates (+regularity).',
      summary: 'Master Theorem + recursion trees expose exact divide-and-conquer scaling and space-time trade-offs.',
    },
    examples: [
      {
        exampleType: 'code',
        title: 'Merge Sort Implementation in C++',
        problemStatement: 'Sort an integer array stably in O(n log n) worst-case time.',
        codeLanguage: 'cpp',
        codeSnippet:
          '#include <iostream>\n#include <vector>\nusing namespace std;\nvoid mergeArr(vector<int>& a, int l, int m, int r) {\n    vector<int> tmp;\n    int i = l, j = m + 1;\n    while (i <= m && j <= r) tmp.push_back(a[i] <= a[j] ? a[i++] : a[j++]);\n    while (i <= m) tmp.push_back(a[i++]);\n    while (j <= r) tmp.push_back(a[j++]);\n    for (int k = 0; k < (int)tmp.size(); ++k) a[l + k] = tmp[k];\n}\nvoid mergeSort(vector<int>& a, int l, int r) {\n    if (l >= r) return;\n    int m = l + (r - l) / 2;\n    mergeSort(a, l, m); mergeSort(a, m + 1, r);\n    mergeArr(a, l, m, r);\n}\nint main() {\n    vector<int> a = {38, 27, 43, 3, 9, 82, 10};\n    mergeSort(a, 0, a.size() - 1);\n    for (int x : a) cout << x << " ";\n}',
        expectedOutput: '3 9 10 27 38 43 82',
        codeExplanation: 'Notice <= in a[i] <= a[j] preserves stability by taking left-subarray ties first.',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Medium',
        marks: 1,
        questionText: 'What is the tight asymptotic solution of `T(n) = 7T(n/2) + n^2` (Strassen matrix multiplication)?',
        explanation: 'c_crit = log2(7) ~ 2.807 > 2. By Master Theorem Case 1, T(n) = Theta(n^(log2 7)).',
        options: [
          { text: 'Theta(n^2 log n)', isCorrect: false },
          { text: 'Theta(n^3)', isCorrect: false },
          { text: 'Theta(n^(log2 7))', isCorrect: true },
          { text: 'Theta(7^n)', isCorrect: false },
        ],
      },
      {
        questionType: 'numerical',
        difficulty: 'Medium',
        marks: 3,
        questionText: 'Solve `T(n) = 2T(n/2) + n log n` using Master Theorem / Extended Case 2.',
        stepByStepSolution: 'a=2, b=2 => n^(log_b a) = n^1. Here f(n) = n*(log n)^1 matching Case 2 with k=1 => T(n) = Theta(n (log n)^2).',
        modelAnswer: 'Theta(n log^2 n)',
      },
    ],
    codingProblems: [
      {
        slug: 'count-inversions-merge-sort',
        title: 'Binary Search First & Last Occurrence (O(log n))',
        difficulty: 'Easy',
        executionEngine: 'judge0',
        problemDescription:
          'Given a sorted array of N integers and target X, find the 0-based index of its first occurrence in O(log N) time, or -1 if absent.',
        inputFormat: 'Line 1: N X; Line 2: N sorted integers.',
        outputFormat: 'Single integer index or -1.',
        constraintsText: '1 <= N <= 10^5.',
        sampleInput: '6 5\n1 2 5 5 5 9',
        sampleOutput: '2',
        exampleExplanation: 'First occurrence of 5 is at index 2.',
        supportedLanguages: ['python', 'cpp', 'c', 'java'],
        starterCode: {
          python: 'n, x = map(int, input().split())\na = list(map(int, input().split()))\n# TODO binary search lower bound\n',
        },
        testCases: [
          { isHidden: false, input: '6 5\n1 2 5 5 5 9', expected: '2' },
          { isHidden: true, input: '4 7\n1 2 3 4', expected: '-1' },
        ],
      },
    ],
  },

  {
    batch: 'batch-2-core-cs',
    subjectSlug: 'design-and-analysis-of-algorithms',
    unitNumber: 3,
    topicMatch: '0/1 Knapsack',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Dynamic Programming (DP) solves optimization problems exhibiting Optimal Substructure and Overlapping Subproblems by tabulating subproblem solutions bottom-up (or memoizing top-down) instead of recomputing exponential trees.',
      learningObjectives: [
        'Distinguish Fractional Knapsack (Greedy optimal) from 0/1 Knapsack (DP optimal)',
        'Formulate the 2D and 1D space-optimized 0/1 Knapsack recurrence dp[w]',
        'Trace DP state tables cleanly for exam numericals in O(n * W) time',
      ],
      prerequisites: ['Recursion and Greedy algorithms'],
      detailedExplanation:
        'In 0/1 Knapsack, each of n items has weight w[i] and value v[i]; you either take item i completely or leave it so total weight <= capacity W. Greedy value-per-weight ratio fails on 0/1 instances (e.g., W=50, items (60,10), (100,20), (120,30) -> optimal skips ratio leader or adjusts cleanly; classic counterexample W=10, items (60,6), (50,5), (50,5) where ratio picks (60,6) = 60 vs optimal (50,5)+(50,5) = 100).\n\nRecurrence:\n  dp[i][w] = dp[i-1][w] if w[i] > w\n  dp[i][w] = max(dp[i-1][w], v[i] + dp[i-1][w - w[i]]) otherwise.\nTime complexity is O(nW) (pseudo-polynomial since W is numerical value, exponential in bit-length log W).',
      importantDefinitions: [
        { term: 'Overlapping Subproblems', definition: 'Recursive sub-calls solve the exact same (i, w) states repeatedly.' },
        { term: 'Optimal Substructure', definition: 'Optimal solution of (n, W) contains optimal solutions of smaller capacities.' },
      ],
      keyConcepts: [
        'Greedy solves Fractional Knapsack in O(n log n); 0/1 Knapsack requires DP in O(nW)',
        'When collapsing dp[i][w] to 1D dp[w], iterate w DOWNWARD from W to w[i] so each item is used at most once!',
      ],
      stepByStepExplanation:
        '1. Initialize dp[0..W] = 0.\n2. Loop i = 0..n-1.\n3. Loop w = W down to weights[i].\n4. dp[w] = max(dp[w], values[i] + dp[w - weights[i]]).',
      diagramSpecs: [
        {
          title: '0/1 Knapsack Decision Transition',
          type: 'ascii',
          caption: 'Exclude item i (dp[i-1][w]) vs Include item i (v[i] + dp[i-1][w-wt[i]])',
          source:
            '        dp[i-1][w - wt[i]] (+ v[i])    dp[i-1][w] (+ 0)\n' +
            '                   \\                         /\n' +
            '                    +-------> max() <-------+\n' +
            '                                |\n' +
            '                            dp[i][w]',
        },
      ],
      realWorldApplications: [
        'Cloud VM workload bin packing and portfolio capital allocation under budget cap',
      ],
      commonMistakes: [
        'Iterating w forward from wt[i] to W in 1D DP (that computes Unbounded Knapsack reusing items!)',
        'Assuming Greedy value/weight density always works on discrete whole items',
      ],
      importantPoints: ['Space complexity drops from O(nW) to O(W) via reverse 1D array'],
      revisionNotes: '0/1 DP: reverse w loop! Unbounded DP: forward w loop! Fractional: Greedy by v[i]/w[i].',
      summary: 'DP transforms exponential 2^n item subsets into exact O(nW) pseudo-polynomial optimization.',
    },
    examples: [
      {
        exampleType: 'worked',
        title: '0/1 Knapsack Trace (W = 5)',
        problemStatement: 'Items (wt, val): (2,12), (1,10), (3,20), (2,15). Maximize value for W = 5.',
        solutionSteps:
          'Start dp = [0,0,0,0,0,0].\nAfter (2,12): [0,0,12,12,12,12]\nAfter (1,10): [0,10,12,22,22,22]\nAfter (3,20): [0,10,12,22,30,32]\nAfter (2,15): dp[5]=max(32, 15+22)=37 (items 1+2+4, weights 2+1+2=5).',
        expectedOutput: 'Optimal Value = 37',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Medium',
        marks: 1,
        questionText: 'What is the time complexity of standard bottom-up DP for 0/1 Knapsack with n items and integer capacity W?',
        explanation: 'Filling n x W states taking O(1) transition per state yields O(n * W) pseudo-polynomial time.',
        options: [
          { text: 'O(n log n)', isCorrect: false },
          { text: 'O(n * W)', isCorrect: true },
          { text: 'O(2^n)', isCorrect: false },
          { text: 'O(n + W)', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-2-core-cs',
    subjectSlug: 'database-management-systems',
    unitNumber: 3,
    topicMatch: 'Normalization',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Database Normalization eliminates update, insertion, and deletion anomalies by decomposing relation schemas using Functional Dependencies (FDs) through 1NF, 2NF, 3NF, and Boyce-Codd Normal Form (BCNF).',
      learningObjectives: [
        'Compute attribute closure X+ and identify all candidate keys of a relation schema R(U, F)',
        'Test whether a schema violates 2NF, 3NF, or BCNF using strict FD determinants',
        'Verify Lossless Join and Dependency Preservation properties during decomposition',
      ],
      prerequisites: ['Relational keys, primary/super keys, functional dependencies'],
      detailedExplanation:
        'Unnormalized schemas mix multiple entity facts causing Redundancy + Update/Insert/Delete anomalies. Formal normal form hierarchy (each stricter than the previous):\n- 1NF: Every attribute domain is atomic (no repeating groups/arrays).\n- 2NF: In 1NF AND zero partial dependencies (no non-prime attribute depends on a strict subset of any candidate key).\n- 3NF: In 2NF AND for every non-trivial FD X -> Y, either X is a superkey OR Y is a prime attribute (part of some candidate key).\n- BCNF: For every non-trivial FD X -> Y, X MUST be a superkey.\n\nAdvanced Depth — 3NF vs BCNF Trade-off: Every schema admits a lossless-join AND dependency-preserving decomposition into 3NF (via canonical cover Fc synthesis). BCNF guarantees zero FD redundancy and always admits a lossless decomposition, but may sacrifice dependency preservation when prime attributes depend on non-superkeys.',
      importantDefinitions: [
        { term: 'Candidate Key', definition: 'Minimal superkey K whose closure K+ contains all attributes of relation R.' },
        { term: 'Prime Attribute', definition: 'Any attribute that belongs to at least one candidate key of R.' },
        { term: 'Lossless Join', definition: 'Decomposing R into R1, R2 preserves exact tuples on natural join iff R1 intersect R2 is a superkey of R1 or R2.' },
      ],
      keyConcepts: [
        'Attribute Closure X+ algorithm repeatedly adds Y whenever X_cur contains LHS of an FD',
        'Two-attribute relations R(A, B) are ALWAYS in BCNF!',
        'Dependency preservation allows checking FD constraints without expensive joins on every INSERT',
      ],
      stepByStepExplanation:
        '1. Find attributes missing from RHS of all FDs -> they belong to every candidate key.\n2. Compute closure of minimal candidates to list ALL candidate keys -> split attributes into Prime vs Non-Prime.\n3. Check every non-trivial FD X -> Y against 2NF (no partial prime subset -> non-prime), 3NF (superkey OR prime RHS), and BCNF (superkey LHS).',
      diagramSpecs: [
        {
          title: 'Normal Form Strictness Hierarchy',
          type: 'ascii',
          caption: '1NF (atomic) -> 2NF (no partial) -> 3NF (no transitive) -> BCNF (superkey LHS)',
          source: '[1NF] > [2NF] > [3NF] > [BCNF] > [4NF (MVDs)] > [5NF (Join Deps)]',
        },
      ],
      realWorldApplications: [
        'Designing OLTP banking/examination relational schemas without duplicated student-dept anomalies',
      ],
      commonMistakes: [
        'Checking only ONE primary key instead of ALL candidate keys when identifying prime attributes!',
        'Forgetting lossless join test (common attribute must determine either R1 or R2)',
      ],
      importantPoints: [
        '3NF always achieves both Lossless Join AND Dependency Preservation',
        'BCNF always achieves Lossless Join but may lose dependency preservation',
      ],
      revisionNotes: 'X->Y violates BCNF iff X is not superkey; violates 3NF iff X not superkey AND Y not prime.',
      summary: 'Systematic normalization via attribute closure protects OLTP integrity without sacrificing join correctness.',
    },
    examples: [
      {
        exampleType: 'sql',
        title: 'Decomposing Transitive 3NF Violation in SQL',
        problemStatement: 'Split StudentDept(roll, name, dept_code, dept_name) where dept_code -> dept_name into lossless 3NF/BCNF tables.',
        codeLanguage: 'sql',
        codeSnippet:
          'CREATE TABLE departments_norm (\n' +
          '  dept_code VARCHAR(16) PRIMARY KEY,\n' +
          '  dept_name VARCHAR(120) NOT NULL\n' +
          ');\n' +
          'CREATE TABLE students_norm (\n' +
          '  roll VARCHAR(20) PRIMARY KEY,\n' +
          '  full_name VARCHAR(120) NOT NULL,\n' +
          '  dept_code VARCHAR(16) NOT NULL REFERENCES departments_norm(dept_code)\n' +
          ');',
        expectedOutput: 'Zero duplicate dept_name storage; dept_code is superkey of departments_norm (BCNF).',
        codeExplanation: 'Removing transitive dependency roll -> dept_code -> dept_name eliminates update anomalies when renaming a department.',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Medium',
        marks: 1,
        questionText: 'Relation `R(A, B, C, D)` has FDs `A -> B`, `B -> C`. What is the highest normal form of `R` (key is `AD`)?',
        explanation: 'Candidate key is AD (A+ only gets ABC, D is missing from RHS so AD+=ABCD). B->C has non-prime B (not superkey) -> non-prime C, violating 3NF; Wait: A->B is a partial dependency since A is a strict subset of candidate key AD and B is non-prime -> violates 2NF! Thus highest NF is 1NF.',
        options: [
          { text: '1NF', isCorrect: true },
          { text: '2NF', isCorrect: false },
          { text: '3NF', isCorrect: false },
          { text: 'BCNF', isCorrect: false },
        ],
      },
      {
        questionType: 'short_answer',
        difficulty: 'Medium',
        marks: 2,
        questionText: 'Distinguish between 3NF and BCNF with a concise example.',
        modelAnswer:
          'A relation is in BCNF if every non-trivial FD X->Y has superkey X. 3NF relaxes this when Y is a prime attribute. Example: R(A,B,C) with FDs AB->C and C->B has candidate keys AB and AC (B is prime); it satisfies 3NF (since RHS B is prime) but fails BCNF (C is not a superkey).',
      },
    ],
  },

  {
    batch: 'batch-2-core-cs',
    subjectSlug: 'operating-systems',
    unitNumber: 2,
    topicMatch: 'Process Scheduling',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'CPU Scheduling maximizes processor utilization and minimizes turnaround, waiting, and response times by deciding which READY process in the Process Control Block queue receives the CPU core next.',
      learningObjectives: [
        'Compare non-preemptive (FCFS, SJF) vs preemptive (SRTF, Round Robin, Multilevel Queue) schedulers',
        'Calculate Gantt charts, Completion Time (CT), Turnaround Time (TAT), and Waiting Time (WT)',
        'Diagnose Convoy Effect in FCFS and Starvation/Aging in Priority Scheduling',
      ],
      prerequisites: ['Process states (New, Ready, Running, Waiting, Terminated), PCB'],
      detailedExplanation:
        'Standard definitions (always use exact exam identities):\n- Turnaround Time (TAT) = Completion Time (CT) - Arrival Time (AT)\n- Waiting Time (WT) = Turnaround Time (TAT) - Burst Time (BT)\n- Response Time (RT) = First CPU dispatch time - Arrival Time (AT)\n\nScheduling Algorithms:\n1. FCFS: Simple FIFO queue; non-preemptive; suffers Convoy Effect (short CPU bursts wait behind a long CPU-bound process).\n2. SJF / SRTF: Shortest remaining job first provably minimizes average Waiting Time across non-idle schedules, though future burst length must be predicted via exponential averaging tau_(n+1) = alpha*t_n + (1-alpha)*tau_n.\n3. Round Robin (RR): Preemptive time quantum q gives bounded O(n*q) interactive Response Time. Tiny q explodes context-switch overhead; huge q degenerates to FCFS.',
      importantDefinitions: [
        { term: 'Convoy Effect', definition: 'FCFS phenomenon where several short I/O-bound jobs queue behind one CPU-heavy job, slashing overall throughput.' },
        { term: 'Aging', definition: 'Periodically incrementing priority of long-waiting jobs to prevent indefinite starvation.' },
      ],
      keyConcepts: [
        'TAT = CT - AT and WT = TAT - BT (never mix CT with AT!)',
        'SRTF achieves minimum theoretical average waiting time among all preemptive schedulers',
      ],
      stepByStepExplanation:
        'Gantt Chart Steps for RR (q=2): 1. Maintain FIFO ready queue of arrived processes. 2. Run front process min(remaining, q) ticks. 3. Enqueue newly arrived processes BEFORE re-enqueueing preempted process if simultaneous.',
      diagramSpecs: [
        {
          title: 'OS Process State Transition Diagram',
          type: 'ascii',
          caption: 'Dispatch, time-quantum preemption, I/O wait, and wakeup queues',
          source:
            '[New] -> [Ready Queue] --dispatch--> [Running] -> [Terminated]\n' +
            '            ^    ^                       |\n' +
            '     wakeup |    +---quantum expired-----+--I/O request--> [Waiting]',
        },
      ],
      realWorldApplications: [
        'Linux Completely Fair Scheduler (CFS) / EEVDF red-black tree virtual runtime balancing',
      ],
      commonMistakes: [
        'Forgetting to subtract Arrival Time (AT) when computing Turnaround Time = CT - AT',
        'Placing newly arriving processes AFTER preempted job in Round Robin tie-breaking',
      ],
      importantPoints: ['CPU context switch saves PCB registers cleanly and adds non-productive dispatch latency'],
      revisionNotes: 'TAT = CT - AT; WT = TAT - BT. FCFS -> Convoy; SRTF -> min avg WT; RR -> interactive fairness; Aging -> fixes starvation.',
      summary: 'CPU schedulers balance throughput, average wait time, and interactive responsiveness via preemption and aging.',
    },
    examples: [
      {
        exampleType: 'numerical',
        title: 'Gantt Chart & Average Waiting Time (SRTF)',
        problemStatement: 'Processes (P1 AT=0 BT=7), (P2 AT=2 BT=4), (P3 AT=4 BT=1). Compute average WT and TAT under SRTF.',
        solutionSteps:
          '0-2: P1 runs (rem=5). At t=2, P2(4) < P1(5) -> P2 preempts!\n' +
          '2-4: P2 runs (rem=2). At t=4, P3(1) < P2(2) -> P3 preempts!\n' +
          '4-5: P3 completes (CT3=5).\n' +
          '5-7: P2 resumes and finishes (CT2=7).\n' +
          '7-12: P1 finishes (CT1=12).\n' +
          'TAT1=12, WT1=5; TAT2=7-2=5, WT2=1; TAT3=5-4=1, WT3=0.\n' +
          'Avg WT = (5+1+0)/3 = 2.0 ms; Avg TAT = 6.0 ms.',
        expectedOutput: 'Avg WT = 2.0, Avg TAT = 6.0',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'Which scheduling algorithm is provably optimal in minimizing average waiting time for a given process arrival and burst set?',
        explanation: 'Shortest Remaining Time First (preemptive SJF) minimizes average waiting time cleanly.',
        options: [
          { text: 'FCFS', isCorrect: false },
          { text: 'Round Robin', isCorrect: false },
          { text: 'Shortest Remaining Time First (SRTF)', isCorrect: true },
          { text: 'Static Non-preemptive Priority', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-2-core-cs',
    subjectSlug: 'computer-networks',
    unitNumber: 3,
    topicMatch: 'Routing Algorithms',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Network-layer routing algorithms compute loop-free least-cost packet forwarding paths across global topologies using local hop-by-hop tables (Distance Vector) or synchronized full-graph topology databases (Link State).',
      learningObjectives: [
        'Compare Distance Vector (Bellman-Ford / RIP) vs Link State (Dijkstra / OSPF)',
        'Explain Count-to-Infinity slow convergence and mitigation via Split Horizon / Poison Reverse',
        'Compute shortest-path routing trees manually using Dijkstras relaxation steps',
      ],
      prerequisites: ['Weighted directed graphs, TCP/IP layering'],
      detailedExplanation:
        'In Link State Routing (used in OSPF), every router discovers immediate neighbors via Hello packets, floods Link State Advertisements (LSAs) with sequence numbers reliably to ALL routers, and runs Dijkstras O(E log V) algorithm locally on the full map—yielding fast loop-free convergence.\n\nIn Distance Vector Routing (Bellman-Ford, used in RIP), each router periodically shares ONLY its current cost vector D_x(.) with immediate neighbors and relaxes D_x(y) = min_v { c(x,v) + D_v(y) }. While good news propagates in 1 hop per round, link failures trigger the Count-to-Infinity problem because two neighbors can bounce stale indirect paths back and forth.',
      importantDefinitions: [
        { term: 'Bellman-Ford Equation', definition: 'd_x(y) = min over neighbors v of [c(x,v) + d_v(y)].' },
        { term: 'Split Horizon', definition: 'Distance Vector rule forbidding a router from advertising a route back out the same interface through which it learned it.' },
      ],
      keyConcepts: [
        'Dijkstra assumes NON-NEGATIVE link weights; Bellman-Ford detects negative-weight cycles',
        'RIP limits hop count to 15 (16 = infinity) to cap Count-to-Infinity loops',
        'Leaky Bucket smooths bursty transmission to constant average rate; Token Bucket permits controlled short bursts',
      ],
      stepByStepExplanation:
        'Dijkstra Steps: 1. dist[src]=0, all other=inf. 2. Extract unvisited node u with minimum dist[u]. 3. Relax every edge (u,v): if dist[u]+w < dist[v], update dist[v] and parent[v]=u.',
      diagramSpecs: [
        {
          title: 'Link State (Global) vs Distance Vector (Neighbor-Only)',
          type: 'ascii',
          caption: 'Information exchanged between routers during route convergence',
          source:
            'Link State (OSPF):   [LSA Flood] ====> ALL Routers ====> Dijkstra Tree\n' +
            'Distance Vector (RIP): [Vector]   ====> Neighbors Only ==> Bellman-Ford',
        },
      ],
      realWorldApplications: ['Enterprise campus OSPF backbone routing and ISP autonomous BGP policy peering'],
      commonMistakes: [
        'Confusing Distance Vector (neighbor-only updates) with Link State (full-topology LSA flooding)',
      ],
      importantPoints: ['BGP uses Path Vector routing (carrying full AS-path) to guarantee loop-freedom across ISPs'],
      revisionNotes: 'LS = Global map + Dijkstra (fast converge, no count-to-inf); DV = Neighbor vector + Bellman-Ford.',
      summary: 'Modern internetworks layer fast-converging OSPF internally with policy-driven BGP externally.',
    },
    examples: [
      {
        exampleType: 'worked',
        title: 'Dijkstra Single-Source Shortest Path Calculation',
        problemStatement: 'Edges from A: A-B(4), A-C(2), C-B(1), C-D(5), B-D(3). Find shortest distances from A.',
        solutionSteps:
          'Init: A=0, B=4, C=2, D=inf. Pick C(2): relax B=min(4, 2+1)=3, D=2+5=7.\nPick B(3): relax D=min(7, 3+3)=6.\nPick D(6): done. Distances: A:0, C:2, B:3, D:6.',
        expectedOutput: 'Shortest path A -> C -> B -> D with total cost 6',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'Which routing anomaly causes neighboring Distance Vector routers to increment failed-link path costs gradually toward infinity?',
        explanation: 'Mutual stale advertisements back and forth across a broken link produce Count-to-Infinity in Distance Vector routing.',
        options: [
          { text: 'Head-of-Line Blocking', isCorrect: false },
          { text: 'Count-to-Infinity', isCorrect: true },
          { text: 'ARP Poisoning', isCorrect: false },
          { text: 'Hidden Terminal Problem', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-2-core-cs',
    subjectSlug: 'automata-and-compiler-design',
    unitNumber: 1,
    topicMatch: 'Formal Languages',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Finite Automata (DFA/NFA) recognize Regular Languages in O(n) single-pass linear scans (the theoretical engine behind lexical analyzers like LEX), whereas Context-Free Grammars power hierarchical syntax parsing.',
      learningObjectives: [
        'Construct Deterministic Finite Automata (DFA) and convert NFA/epsilon-NFA via subset construction',
        'Explain Chomsky Type-0..Type-3 grammar hierarchy and why DFA cannot match balanced a^n b^n',
        'Detect ambiguity in Context-Free Grammars via dual distinct parse trees',
      ],
      prerequisites: ['Set theory and proof by contradiction'],
      detailedExplanation:
        'A DFA M = (Q, Sigma, delta, q0, F) has exactly ONE outgoing transition per state-symbol pair, requiring O(1) lookup per input character. An NFA allows zero, multiple, or epsilon transitions per state, yet recognizes the exact same Regular Language class via powerset construction (at most 2^|Q| DFA states).\n\nChomsky Hierarchy:\n- Type 3 (Regular): Left/Right-linear grammars <-> Finite Automata <-> Regex\n- Type 2 (Context-Free): A -> alpha <-> Pushdown Automata (handles nested `if/else`, balanced brackets)\n- Type 1 (Context-Sensitive) -> Linear Bounded Automata\n- Type 0 (Recursively Enumerable) -> Turing Machine.',
      importantDefinitions: [
        { term: 'Ambiguous Grammar', definition: 'A CFG for which at least one string admits two or more distinct parse trees (or leftmost derivations).' },
      ],
      keyConcepts: [
        'A DFA requires infinite states to count unbounded n in {a^n b^n}, so Pumping Lemma rules it non-regular',
        'Compiler Front-End phases: Lexical Analysis (DFA) -> Syntax Analysis (CFG Parser) -> Semantic Analysis -> IR',
      ],
      stepByStepExplanation:
        'Subset Construction (NFA -> DFA): Start at epsilon-closure(q0). For each reachable state subset S and symbol c, transition to union of epsilon-closure(delta(q, c)) for q in S. Any subset hitting an NFA final state becomes accepting.',
      diagramSpecs: [
        {
          title: 'DFA for Binary Strings Ending in 01',
          type: 'ascii',
          caption: 'q0 (start), q1 (saw 0), q2* (saw 01 accepting)',
          source:
            '  --1--> (q0) --0--> (q1) --1--> ((q2))\n' +
            '          ^   \\--0--/  |         |\n' +
            '          |      loop    +--0-> q1 +\n' +
            '          +--------------1---------+',
        },
      ],
      realWorldApplications: ['Tokenizer generation in GCC/LLVM (`flex`/`lex`) and fast URL router regex matching'],
      commonMistakes: [
        'Confusing NFA acceptance (ANY path ends in F) with DFA missing transitions (dead trap state required in complete DFA)',
      ],
      importantPoints: ['All finite languages are regular; infinite balanced nesting requires CFG + Stack'],
      revisionNotes: 'Regex <-> epsilon-NFA <-> NFA <-> DFA (equivalent power!). CFG + Stack parses nested programming syntax.',
      summary: 'Finite automata recognize lexical tokens in linear time while CFGs capture hierarchical program grammar.',
    },
    examples: [
      {
        exampleType: 'worked',
        title: 'Ambiguity Proof for E -> E + E | E * E | id',
        problemStatement: 'Show that E -> E + E | E * E | id is ambiguous on `id + id * id`.',
        solutionSteps:
          'Tree 1 expands root `+` giving `id + (id * id)`.\nTree 2 expands root `*` giving `(id + id) * id`.\nSince one string produces two distinct parse trees, the grammar is ambiguous until stratified into precedence rules E->E+T|T, T->T*F|F.',
        expectedOutput: 'Ambiguous; stratified E -> E + T | T restores unique precedence.',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'In the Chomsky hierarchy, programming language expressions with nested parentheses `((a+b)*c)` require at least which grammar type?',
        explanation: 'Balanced nested parentheses are non-regular and require a Pushdown Automaton / Type-2 Context-Free Grammar.',
        options: [
          { text: 'Type-3 Regular Grammar', isCorrect: false },
          { text: 'Type-2 Context-Free Grammar', isCorrect: true },
          { text: 'Type-0 Unrestricted only', isCorrect: false },
          { text: 'Finite State Transducer only', isCorrect: false },
        ],
      },
    ],
  },
];
