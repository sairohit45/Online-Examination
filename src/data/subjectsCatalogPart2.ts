import type { SubjectPageData } from './subjectsCatalogPart1';

export const SUBJECTS_CATALOG_PART_2: SubjectPageData[] = [
  {
    id: 'operating-systems',
    slug: 'operating-systems',
    title: 'Operating Systems',
    shortTitle: 'Operating Systems',
    track: 'Systems & Web',
    introduction:
      'An Operating System (OS) coordinates hardware resources across concurrent programs, managing CPU scheduling, virtual memory, process isolation, synchronization locks, and persistent file systems.',
    detailedExplanation: [
      'The OS kernel creates an isolated execution abstraction called a process (and lightweight threads sharing a process address space). Preemptive schedulers slice CPU bursts across ready processes according to latency, throughput, and fairness criteria.',
      'To protect memory across multiple applications, virtual memory translates logical addresses via page tables to physical RAM frames. When processes share locks or files simultaneously, careful synchronization using mutexes and semaphores prevents race conditions and circular deadlocks.',
      'Scheduling questions become clearer when every process is tracked with arrival, first-run, and completion times. From those values, response time, waiting time, and turnaround time can be calculated consistently and used to compare fairness against throughput.',
    ],
    learningObjectives: [
      'Compare CPU scheduling algorithms (FCFS, SJF, SRTF, Priority, Round Robin) using turnaround and waiting metrics.',
      'Explain race conditions, critical sections, mutexes, semaphores, and producer-consumer coordination.',
      'Diagnose the four Coffman deadlock conditions and contrast prevention, avoidance (Banker’s), and detection.',
      'Trace paging, TLB hits/misses, virtual address translation, and page replacement (FIFO, LRU, Optimal).',
    ],
    prerequisites: [
      'Understanding of C/C++ memory layout, functions, and basic computer architecture.',
    ],
    syllabus: [
      {
        unit: 'Unit 1: Processes, Threads & CPU Scheduling',
        topics: ['Process Control Block & state transitions', 'Context switch overhead', 'User vs. kernel threads', 'FCFS, SJF, Round Robin & Multi-Level Feedback Queue'],
      },
      {
        unit: 'Unit 2: Synchronization & Deadlocks',
        topics: ['Race conditions & critical section problem', 'Mutex locks & counting semaphores', 'Four Coffman deadlock conditions', 'Resource allocation graphs & Banker’s algorithm'],
      },
      {
        unit: 'Unit 3: Virtual Memory & Paging',
        topics: ['Logical vs. physical address space', 'Page tables & TLB', 'Demand paging & page faults', 'FIFO, LRU & Belady’s anomaly'],
      },
      {
        unit: 'Unit 4: Storage & System Calls',
        topics: ['Inodes, directories & permissions', 'Fork, exec, wait & I/O buffering'],
      },
    ],
    practicalExample:
      'Calculating average waiting and turnaround times under First-Come First-Served vs. Round Robin scheduling.',
    diagramTitle: 'OS Process State Machine',
    diagramAscii: `[New] --> [Ready] <===(Preempt / Quantum)===> [Running] --> [Terminated]
              ^                                   |
              |                                   v
              +------(I/O Complete)------ [Waiting / Blocked]`,
    codeExample: {
      language: 'python',
      filename: 'round_robin_sim.py',
      code: `from collections import deque

def round_robin(tasks, quantum):
    q = deque([[name, rem] for name, rem in tasks])
    t = 0
    completion = {}
    while q:
        name, rem = q.popleft()
        step = min(rem, quantum)
        t += step
        rem -= step
        if rem > 0:
            q.append([name, rem])
        else:
            completion[name] = t
    return completion

print(round_robin([("P1", 5), ("P2", 3), ("P3", 2)], quantum=2))`,
      expectedOutput: `{'P3': 6, 'P2': 9, 'P1': 10}`,
      explanation:
        'Each process receives at most quantum=2 time units per turn; P3 finishes at t=6, P2 after 1 remaining unit at t=9, and P1 completes its final unit at t=10.',
    },
    commonMistakes: [
      'Confusing Response Time (first CPU burst minus arrival) with Waiting Time (total queue duration).',
      'Assuming larger page counts always reduce FIFO page faults (Belady’s anomaly causes more faults under FIFO for certain reference strings).',
      'Ignoring arrival time when computing turnaround time: Turnaround = Completion - Arrival.',
    ],
    practiceQuestions: [
      {
        question: 'Which four conditions must hold simultaneously for a deadlock?',
        answer: 'Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
      },
    ],
    interviewQuestions: [
      {
        question: 'What distinguishes a process from a thread?',
        answer: 'Each process has an isolated virtual address space and OS resources; threads inside the same process share heap/code/open files while holding private registers and call stacks.',
      },
    ],
    faqs: [
      {
        question: 'What happens during thrashing in virtual memory?',
        answer: 'The system spends more time swapping pages between RAM and disk than executing instructions because working sets exceed physical frames.',
      },
    ],
    relatedArticleSlugs: ['os-process-scheduling-and-deadlocks', 'c-pointers-and-memory-fundamentals'],
    nextSubjectId: 'computer-networks',
  },
  {
    id: 'computer-networks',
    slug: 'computer-networks',
    title: 'Computer Networks',
    shortTitle: 'Computer Networks',
    track: 'Systems & Web',
    introduction:
      'Computer Networks govern how data splits into packets, routes across heterogeneous links, ensures ordered delivery over unreliable channels, and powers secure web protocols such as DNS, HTTP, and TLS.',
    detailedExplanation: [
      'Layered models (the 7-layer OSI reference and 4/5-layer TCP/IP stack) separate hardware modulation from network addressing (IPv4/IPv6), end-to-end transport reliability (TCP/UDP), and application protocols (HTTP/DNS/SMTP).',
      'Every browser visit begins with DNS resolution to translate a hostname into an IP address, establishes a reliable TCP connection via the 3-way handshake, negotiates encryption over TLS for HTTPS, and exchanges structured HTTP request/response messages.',
      'When a network request fails, check the layers in order: name resolution, IP reachability, transport connection, TLS certificate, and finally the application response. This narrows the cause instead of treating every failure as an HTTP problem.',
    ],
    learningObjectives: [
      'Map protocols, headers, and devices cleanly to OSI and TCP/IP layers.',
      'Compare TCP connection-oriented reliability, congestion control, and flow control against UDP.',
      'Compute IPv4 CIDR subnet masks, network prefixes, broadcast addresses, and usable host counts.',
      'Trace end-to-end DNS lookup, TCP handshake, TLS negotiation, HTTP methods, and status codes.',
    ],
    prerequisites: [
      'Basic familiarity with binary arithmetic and web applications.',
    ],
    syllabus: [
      {
        unit: 'Unit 1: Network Models & Data Link',
        topics: ['OSI 7 layers vs. TCP/IP', 'MAC addressing, switches & ARP', 'Error detection (CRC, checksums) & CSMA'],
      },
      {
        unit: 'Unit 2: Network Layer & IP Addressing',
        topics: ['IPv4 classes vs. CIDR subnetting', 'NAT, DHCP & ICMP', 'Routing algorithms (Distance Vector & Link State / Dijkstra)'],
      },
      {
        unit: 'Unit 3: Transport Layer',
        topics: ['Ports & multiplexing', 'TCP 3-way handshake & connection teardown', 'Sliding window, AIMD congestion & slow start', 'UDP low-latency datagrams'],
      },
      {
        unit: 'Unit 4: Application Protocols & Security',
        topics: ['DNS recursive/authoritative resolution', 'HTTP/1.1, HTTP/2 & REST status semantics', 'HTTPS TLS handshake & certificates'],
      },
    ],
    practicalExample:
      'Determining the subnet network address, usable host range, and broadcast address for a CIDR prefix such as 192.168.10.35/26.',
    diagramTitle: 'TCP 3-Way Handshake Sequence',
    diagramAscii: `Client                                  Server
  | -------- SYN (seq = x) -------------> |
  | <--- SYN-ACK (seq = y, ack = x+1) --- |
  | -------- ACK (ack = y+1) -----------> |  (Connected)`,
    codeExample: {
      language: 'python',
      filename: 'cidr_calc.py',
      code: `import ipaddress

net = ipaddress.ip_network("192.168.10.35/26", strict=False)
hosts = list(net.hosts())
print("Network:", net.network_address)
print("Netmask:", net.netmask)
print("Broadcast:", net.broadcast_address)
print("Usable hosts:", len(hosts), f"({hosts[0]} .. {hosts[-1]})")`,
      expectedOutput: `Network: 192.168.10.0
Netmask: 255.255.255.192
Broadcast: 192.168.10.63
Usable hosts: 62 (192.168.10.1 .. 192.168.10.62)`,
      explanation:
        'A /26 mask leaves 32 - 26 = 6 host bits (2^6 = 64 total addresses, minus 2 for network and broadcast = 62 usable hosts).',
    },
    commonMistakes: [
      'Forgetting to subtract 2 (network ID and broadcast IP) when counting usable IPv4 hosts in a subnet.',
      'Confusing flow control (receiver window preventing buffer overflow) with congestion control (cwnd protecting network routers).',
      'Treating HTTP 401 (Unauthenticated) and 403 (Forbidden) interchangeably in backend API design.',
    ],
    practiceQuestions: [
      {
        question: 'How many usable host IP addresses exist inside a /28 IPv4 subnet?',
        answer: '32 - 28 = 4 host bits -> 2^4 - 2 = 14 usable addresses.',
      },
    ],
    interviewQuestions: [
      {
        question: 'Why does DNS commonly use UDP on port 53 while web browsing uses TCP?',
        answer: 'Typical DNS queries fit inside a single small request/response datagram, avoiding TCP 3-way handshake latency; TCP is still used for large responses (>512 bytes / DNSSEC) or zone transfers.',
      },
    ],
    faqs: [
      {
        question: 'What happens immediately after typing a URL in your browser?',
        answer: 'Browser checks cache, performs DNS lookup for IP, opens TCP (+ TLS for HTTPS), sends an HTTP GET request, receives HTML/assets, and renders the DOM.',
      },
    ],
    relatedArticleSlugs: ['tcp-ip-http-and-computer-networks', 'modern-web-development-rest-and-spa'],
    nextSubjectId: 'oop',
  },
  {
    id: 'oop',
    slug: 'oop',
    title: 'Object-Oriented Programming',
    shortTitle: 'Object-Oriented Programming',
    track: 'Core CS',
    introduction:
      'Object-Oriented Programming (OOP) structures complex software into self-contained objects combining state and behavior via four pillars: Encapsulation, Abstraction, Inheritance, and Polymorphism.',
    detailedExplanation: [
      'Procedural scripts struggle once dozens of functions mutate shared global variables. Encapsulation bundles data and validation invariants behind private fields and cohesive public methods so illegal states cannot leak into callers.',
      'Abstraction hides internal implementation behind clean interfaces, inheritance models genuine "is-a" specializations, and runtime polymorphism enables extensible modules where callers invoke uniform contracts without conditional switch chains.',
      'For example, a payment or grading workflow can depend on a small shared interface while separate classes implement different policies. Composition is often safer than inheritance when a behavior may be swapped independently or reused by unrelated classes.',
    ],
    learningObjectives: [
      'Apply Encapsulation, Abstraction, Inheritance, and Polymorphism in Java, C++, and Python.',
      'Distinguish compile-time polymorphism (overloading) from runtime polymorphism (overriding/virtual dispatch).',
      'Prefer Composition ("has-a") over deep fragile inheritance hierarchies where appropriate.',
      'Understand core SOLID principles (Single Responsibility, Open/Closed, Dependency Inversion).',
    ],
    prerequisites: [
      'Basic familiarity with functions and classes in C++, Java, or Python.',
    ],
    syllabus: [
      {
        unit: 'Unit 1: Objects, Encapsulation & Abstraction',
        topics: ['Classes vs. instances & constructors', 'Access modifiers (private, protected, public)', 'Data hiding & invariant validation', 'Interfaces & abstract base classes'],
      },
      {
        unit: 'Unit 2: Inheritance & Polymorphism',
        topics: ['Single, multilevel & hierarchical inheritance', 'Method overloading vs. overriding', 'Dynamic dispatch / vtables / virtual functions'],
      },
      {
        unit: 'Unit 3: Composition & Design Quality',
        topics: ['Composition vs. inheritance trade-offs', 'Cohesion & loose coupling', 'SOLID design fundamentals'],
      },
    ],
    practicalExample:
      'Computing quiz and coding assessment grading policies polymorphically through a shared Evaluator interface without rewriting runner code.',
    diagramTitle: 'Four Pillars of Object-Oriented Design',
    diagramAscii: `+--------------------+     +--------------------+
|   Encapsulation    |     |    Abstraction     |
| Protect state + API|     | Expose contract    |
+--------------------+     +--------------------+
          |                          |
          v                          v
+--------------------+     +--------------------+
|    Inheritance     |     |   Polymorphism     |
| Reuse + Specialize |     | One API, many forms|
+--------------------+     +--------------------+`,
    codeExample: {
      language: 'java',
      filename: 'AssessmentPolicy.java',
      code: `interface Scorable {
    int computeScore(int passed, int total);
}

class StandardQuiz implements Scorable {
    public int computeScore(int passed, int total) {
        return total == 0 ? 0 : (passed * 100) / total;
    }
}

class PartialCreditExam implements Scorable {
    public int computeScore(int passed, int total) {
        return total == 0 ? 0 : Math.min(100, (passed * 100) / total + 10);
    }
}

public class AssessmentPolicy {
    public static void main(String[] args) {
        Scorable[] exams = { new StandardQuiz(), new PartialCreditExam() };
        for (Scorable e : exams) {
            System.out.println(e.computeScore(8, 10));
        }
    }
}`,
      expectedOutput: `80
90`,
      explanation:
        'The loop treats both objects uniformly through the Scorable interface while JVM dynamic dispatch invokes each concrete class’s computeScore implementation.',
    },
    commonMistakes: [
      'Confusing Data Hiding (restricting direct field access) with Abstraction (exposing essential behavior while hiding details).',
      'Inheriting purely to reuse utility code when composition fits better (violates the Liskov Substitution Principle).',
      'Mistaking method overloading (same name, different parameter signatures) for overriding (redefining an inherited signature in a subclass).',
    ],
    practiceQuestions: [
      {
        question: 'Why does "favor composition over inheritance" prevent brittle systems?',
        answer: 'Inheritance tightly couples subclasses to parent implementation details across builds, whereas composition swaps collaborated behaviors cleanly via interfaces at runtime.',
      },
    ],
    interviewQuestions: [
      {
        question: 'Can static methods be overridden in Java or C++?',
        answer: 'No. Static methods belong to the class rather than object instances, so declaring the same signature in a subclass performs method hiding, not runtime overriding.',
      },
    ],
    faqs: [
      {
        question: 'Why does Java disallow multiple class inheritance while allowing multiple interfaces?',
        answer: 'Implementing multiple stateless contracts avoids the Diamond Problem of ambiguous inherited field state and constructor ordering.',
      },
    ],
    relatedArticleSlugs: ['object-oriented-programming-four-pillars', 'java-collections-and-oop-fundamentals'],
    nextSubjectId: 'machine-learning',
  },
  {
    id: 'machine-learning',
    slug: 'machine-learning',
    title: 'Machine Learning Fundamentals',
    shortTitle: 'Machine Learning',
    track: 'AI & Data',
    introduction:
      'Machine Learning builds statistical and optimization models that learn predictive patterns from historical data, evaluate generalization fairly on unseen samples, and avoid overfitting.',
    detailedExplanation: [
      'Unlike hard-coded conditional rules, supervised learning minimizes a loss function over labeled training examples (regression for continuous outputs, classification for discrete labels), while unsupervised learning discovers hidden clusters or low-dimensional manifolds from unlabeled features.',
      'Reliable ML engineering depends heavily on evaluation hygiene: splitting data strictly into training, validation, and held-out test sets, computing scalers or encoders ONLY on training splits to prevent data leakage, and inspecting precision/recall/F1 alongside accuracy on imbalanced datasets.',
      'A model is useful only if its evaluation resembles the data it will meet later. Keep the final test set untouched during model selection, compare against a simple baseline, and choose metrics based on the cost of false positives and false negatives.',
    ],
    learningObjectives: [
      'Differentiate supervised (regression/classification), unsupervised (clustering/PCA), and reinforcement learning.',
      'Build leakage-free train/test split and cross-validation preprocessing pipelines.',
      'Diagnose high bias (underfitting) vs. high variance (overfitting) using learning curves and regularization.',
      'Choose proper metrics (RMSE/R^2 vs. Accuracy, Precision, Recall, F1-score, ROC-AUC).',
    ],
    prerequisites: [
      'Python fundamentals, linear algebra vectors/matrices, probability, and descriptive statistics.',
    ],
    syllabus: [
      {
        unit: 'Unit 1: ML Foundations & Splitting',
        topics: ['Supervised vs. unsupervised workflows', 'Train / Validation / Test splits & K-Fold CV', 'Preventing preprocessing data leakage'],
      },
      {
        unit: 'Unit 2: Core Algorithms',
        topics: ['Linear & Logistic Regression + Gradient Descent', 'Decision Trees, Random Forests & Gradient Boosting', 'K-Nearest Neighbors & SVM margins', 'K-Means clustering & PCA'],
      },
      {
        unit: 'Unit 3: Generalization & Metrics',
        topics: ['Bias-variance tradeoff', 'L1/L2 regularization', 'Confusion Matrix, Precision, Recall, F1 & ROC-AUC', 'MSE, RMSE, MAE & R^2'],
      },
    ],
    practicalExample:
      'Computing precision, recall, and F1-score on an imbalanced exam anomaly dataset where raw accuracy alone would mislead.',
    diagramTitle: 'Leakage-Free Supervised ML Workflow',
    diagramAscii: `Raw Data --> Split (Train / Test)
               |-- Train --> Fit Scaler + Fit Model
               +-- Test  --> Transform Only + Evaluate Unseen Generalization`,
    codeExample: {
      language: 'python',
      filename: 'classification_metrics.py',
      code: `y_true = [1, 0, 1, 1, 0, 0, 0, 1]
y_pred = [1, 0, 1, 0, 0, 1, 0, 1]

tp = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 1)
fp = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 1)
fn = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 0)

precision = tp / (tp + fp)
recall = tp / (tp + fn)
f1 = 2 * precision * recall / (precision + recall)
print(f"Precision={precision:.2f}, Recall={recall:.2f}, F1={f1:.2f}")`,
      expectedOutput: `Precision=0.75, Recall=0.75, F1=0.75`,
      explanation:
        'Precision measures how many predicted positives were actually positive (3/4 = 0.75), Recall measures how many real positives were caught (3/4 = 0.75), and F1 is their harmonic mean.',
    },
    commonMistakes: [
      'Fitting StandardScaler or imputers on the entire dataset BEFORE train_test_split (leaks test distribution into training).',
      'Reporting 99% accuracy on a 99%-negative fraud/anomaly dataset while catching 0 actual positive events (Recall = 0).',
      'Tuning dozens of hyperparameters repeatedly on the single final test split instead of cross-validation.',
    ],
    practiceQuestions: [
      {
        question: 'When should Recall be prioritized higher than Precision?',
        answer: 'When missing an actual positive carries high cost—such as medical screening or security intrusion detection—because false negatives are worse than false positives.',
      },
    ],
    interviewQuestions: [
      {
        question: 'Why does L1 (Lasso) regularization encourage sparse weights compared to L2 (Ridge)?',
        answer: 'L1 adds a linear penalty proportional to |w| whose derivative stays constant down to zero, driving unimportant feature weights cleanly to 0; L2 shrinks weights smoothly toward zero without eliminating them.',
      },
    ],
    faqs: [
      {
        question: 'Can tree-based models like Random Forests run without feature scaling?',
        answer: 'Yes. Decision tree splits depend only on feature threshold ordering, unlike distance/gradient models (KNN, SVM, Logistic Regression, Neural Networks) which require normalization.',
      },
    ],
    relatedArticleSlugs: ['machine-learning-train-test-evaluation', 'python-data-structures-and-comprehensions'],
    nextSubjectId: 'artificial-intelligence',
  },
  {
    id: 'artificial-intelligence',
    slug: 'artificial-intelligence',
    title: 'Artificial Intelligence',
    shortTitle: 'Artificial Intelligence',
    track: 'AI & Data',
    introduction:
      'Artificial Intelligence designs rational agents capable of perceiving environments, planning optimal action sequences using uninformed and heuristic search, solving constraint problems, and reasoning logically.',
    detailedExplanation: [
      'Classical AI formulates problem solving as searching a state-space graph from an initial state to a goal state. Uninformed algorithms (BFS, DFS, Uniform-Cost Search) explore systematically without domain clues, whereas informed algorithms like Greedy Best-First Search and A* leverage heuristic estimates h(n).',
      'In competitive two-player environments, Minimax evaluates optimal opponent responses across game trees while Alpha-Beta pruning eliminates provably irrelevant branches. Logical inference, Bayesian uncertainty reasoning, and Constraint Satisfaction complete the classical AI toolkit.',
      'For A*, keep the two costs separate: g(n) is the cost already paid and h(n) estimates the remaining distance. The priority f(n) = g(n) + h(n) balances progress with promise, while an admissible heuristic preserves the shortest-path guarantee.',
    ],
    learningObjectives: [
      'Formalize problems via PEAS descriptors, states, actions, transition models, and goal tests.',
      'Compare Completeness, Optimality, Time, and Space complexity of BFS, DFS, UCS, IDS, and A*.',
      'Prove why an admissible (h(n) <= h*(n)) and consistent heuristic guarantees A* optimality.',
      'Trace Minimax game trees, Alpha-Beta pruning cutoffs, and backtracking CSP heuristics (MRV, forward checking).',
    ],
    prerequisites: [
      'Data Structures & Algorithms (queues, priority queues, graphs, recursion) and basic discrete math.',
    ],
    syllabus: [
      {
        unit: 'Unit 1: Intelligent Agents & Uninformed Search',
        topics: ['Rational agents & PEAS task environments', 'BFS, DFS, Depth-Limited & Iterative Deepening (IDS)', 'Uniform-Cost Search (Dijkstra generalization)'],
      },
      {
        unit: 'Unit 2: Informed Search & Heuristics',
        topics: ['Greedy Best-First Search vs. A*', 'f(n) = g(n) + h(n)', 'Admissibility & consistency proofs', 'Hill climbing & simulated annealing'],
      },
      {
        unit: 'Unit 3: Adversarial Search & CSPs',
        topics: ['Minimax evaluation', 'Alpha-Beta pruning cutoffs', 'Constraint Satisfaction (Arc Consistency, MRV)'],
      },
      {
        unit: 'Unit 4: Knowledge & Probabilistic Reasoning',
        topics: ['Propositional & First-Order Logic resolution', 'Bayes’ theorem & Markov decision concepts'],
      },
    ],
    practicalExample:
      'Using Manhattan distance inside A* search on a 2D grid to reach a target coordinate while expanding far fewer nodes than Dijkstra.',
    diagramTitle: 'A* Evaluation Function f(n) = g(n) + h(n)',
    diagramAscii: `[Start] --- g(n): exact cost so far ---> [Node n] --- h(n): admissible estimate ---> [Goal]`,
    codeExample: {
      language: 'python',
      filename: 'astar_grid.py',
      code: `import heapq

def astar(grid, start, goal):
    rows, cols = len(grid), len(grid[0])
    h = lambda p: abs(p[0] - goal[0]) + abs(p[1] - goal[1])
    pq = [(h(start), 0, start)]
    best_g = {start: 0}

    while pq:
        _, g, (r, c) = heapq.heappop(pq)
        if (r, c) == goal:
            return g
        for dr, dc in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 0:
                ng = g + 1
                if ng < best_g.get((nr, nc), 10**9):
                    best_g[(nr, nc)] = ng
                    heapq.heappush(pq, (ng + h((nr, nc)), ng, (nr, nc)))
    return -1

grid = [[0, 0, 0], [1, 1, 0], [0, 0, 0]]
print("Shortest steps:", astar(grid, (0, 0), (2, 0)))`,
      expectedOutput: `Shortest steps: 6`,
      explanation:
        'Manhattan distance never overestimates 4-directional grid steps (admissible), so popping the goal from the priority queue guarantees shortest path cost = 6 around the blocked center cells.',
    },
    commonMistakes: [
      'Choosing an overestimating heuristic (h(n) > true remaining cost), which breaks A*’s guarantee of returning an optimal path.',
      'Using DFS on cyclic state spaces without a visited set, causing infinite loops.',
      'Assuming Greedy Best-First Search (minimizing h(n) alone) finds shortest paths—it ignores already-spent cost g(n).',
    ],
    practiceQuestions: [
      {
        question: 'When does Uniform-Cost Search expand identically to Breadth-First Search?',
        answer: 'When every action/edge in the graph has identical positive unit step cost (all weights = 1).',
      },
    ],
    interviewQuestions: [
      {
        question: 'Why does Alpha-Beta pruning speed up Minimax without altering the chosen move?',
        answer: 'It skips subtrees whose minimax value cannot possibly beat an already guaranteed option along the ancestor path (alpha for MAX, beta for MIN).',
      },
    ],
    faqs: [
      {
        question: 'What makes a heuristic admissible vs. consistent?',
        answer: 'Admissible means h(n) <= true cost from n to goal; consistent adds triangle inequality h(n) <= cost(n, n’) + h(n’), which implies admissibility and avoids re-expanding popped graph nodes.',
      },
    ],
    relatedArticleSlugs: ['artificial-intelligence-search-algorithms', 'time-complexity-and-sliding-window-dsa'],
    nextSubjectId: 'web-development',
  },
  {
    id: 'web-development',
    slug: 'web-development',
    title: 'Modern Web Development',
    shortTitle: 'Web Development',
    track: 'Systems & Web',
    introduction:
      'Modern Web Development unifies accessible semantic HTML, responsive CSS, interactive client-side state (React + Vite), RESTful Node/Express APIs, security controls (CORS, JWT, headers), and CDN caching.',
    detailedExplanation: [
      'A web platform succeeds only when frontend UX and backend APIs cooperate cleanly: semantic landmarks (<header>, <nav>, <main>, <article>, <footer>) empower search crawlers and screen readers, while mobile-first CSS and code splitting safeguard Core Web Vitals (LCP, INP, CLS).',
      'On the server side, Express REST endpoints validate inputs cleanly, return accurate HTTP status semantics (200/201, 400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 429 rate-limited), enforce explicit CORS origin allowlists, and protect relational data via parameterized queries.',
      'A typical request travels from an accessible interface to an API, through validation and authorization, and then to stored data. Clear boundaries make failures easier to explain: the browser handles presentation, the server enforces trusted rules, and the database preserves durable records.',
    ],
    learningObjectives: [
      'Structure semantic HTML5 documents with proper heading hierarchy, landmarks, and WCAG 2.2 AA navigation.',
      'Build responsive React + TypeScript interfaces using lazy route splitting and accessible form validation.',
      'Design secure RESTful Express APIs using parameterized SQL, JWT verification, CORS allowlists, and rate limiters.',
      'Understand SPA rewrite rules alongside static crawler assets (robots.txt, sitemap.xml, ads.txt) and HTTP caching headers.',
    ],
    prerequisites: [
      'JavaScript/TypeScript fundamentals, HTTP status basics, and introductory SQL.',
    ],
    syllabus: [
      {
        unit: 'Unit 1: Semantic HTML, CSS & Accessibility',
        topics: ['Document outline & ARIA landmarks', 'Flexbox & CSS Grid responsive design', 'WCAG contrast, focus-visible & reduced motion'],
      },
      {
        unit: 'Unit 2: React & Vite Frontend Engineering',
        topics: ['Component composition & Hooks', 'Client-side routing & code splitting (React.lazy)', 'Core Web Vitals (LCP, INP, CLS) optimization'],
      },
      {
        unit: 'Unit 3: REST APIs, Security & Hosting',
        topics: ['HTTP verbs & idempotent status codes', 'JWT authentication & RBAC guards', 'CORS origin allowlists & CSRF/XSS defense', 'SPA rewrites, caching & SEO metadata'],
      },
    ],
    practicalExample:
      'Validating incoming REST payload fields, computing HTTP status codes accurately, and handling parameterized database queries cleanly.',
    diagramTitle: 'Full-Stack Request & Security Pipeline',
    diagramAscii: `[Browser UI] --HTTPS--> [CORS Check + Rate Limiter] --> [JWT Auth] --> [Express Route] --> [Parameterized SQL DB]`,
    codeExample: {
      language: 'javascript',
      filename: 'rest_validation.js',
      code: `function validateTopicRequest(query) {
  const allowed = new Set(['c', 'cpp', 'java', 'python']);
  const lang = String(query.lang || '').trim().toLowerCase();
  if (!allowed.has(lang)) {
    return { status: 400, body: { error: 'Unsupported language track' } };
  }
  return { status: 200, body: { ok: true, track: lang } };
}

console.log(validateTopicRequest({ lang: 'Python' }));
console.log(validateTopicRequest({ lang: 'invalid' }));`,
      expectedOutput: `{ status: 200, body: { ok: true, track: 'python' } }
{ status: 400, body: { error: 'Unsupported language track' } }`,
      explanation:
        'Allowlist validation normalizes untrusted query values safely before touching database queries or business logic, returning explicit 400 vs. 200 responses.',
    },
    commonMistakes: [
      'Using wildcard CORS Access-Control-Allow-Origin: * alongside credentials: true (browsers reject this combination and it weakens isolation).',
      'String-concatenating user input directly inside SQL queries instead of parameterized ? placeholders.',
      'Rewriting /robots.txt, /sitemap.xml, or /ads.txt to /index.html in an SPA hosting config.',
    ],
    practiceQuestions: [
      {
        question: 'Why must parameterized queries (?) always replace string interpolation in SQL?',
        answer: 'Drivers send SQL structure and parameter values separately so user input cannot alter SQL syntax, preventing SQL injection attacks.',
      },
    ],
    interviewQuestions: [
      {
        question: 'What is the difference between 401 Unauthorized and 403 Forbidden?',
        answer: '401 means the client has not provided valid authentication credentials; 403 means the server knows who the caller is, but their role/scope lacks permission.',
      },
    ],
    faqs: [
      {
        question: 'How does React code splitting improve LCP and TTI?',
        answer: 'Splitting secondary dashboards, charts, and Monaco code editors with React.lazy keeps initial JavaScript downloads small so public pages parse and paint quickly on mobile devices.',
      },
    ],
    relatedArticleSlugs: ['modern-web-development-rest-and-spa', 'sql-joins-and-database-normalization'],
    nextSubjectId: 'c-programming',
  },
];
