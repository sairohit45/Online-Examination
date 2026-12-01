import type { LearningArticle } from './learningContent';

export const ARTICLES_PART_2: LearningArticle[] = [
  {
    slug: 'os-process-scheduling-and-deadlocks',
    title: 'Operating Systems: CPU Scheduling Algorithms and Deadlock Conditions',
    category: 'Operating Systems',
    subjectId: 'operating-systems',
    readingTime: '8 min read',
    meaningAndIntro:
      'An operating system multiplexes limited CPU cores across many concurrent processes using scheduling algorithms while preventing permanent resource stalls known as deadlocks.',
    detailedExplanation:
      'Whenever multiple runnable processes wait for CPU time, the short-term scheduler chooses which process runs next. Non-preemptive algorithms like FCFS (First-Come, First-Served) and SJF (Shortest Job First) hold the CPU until a process blocks or finishes, whereas preemptive Round Robin assigns each process a fixed time quantum so interactive tasks remain responsive. Alongside scheduling, concurrent processes competing for exclusive resources (files, locks, printers) can enter a deadlock if four conditions hold simultaneously.',
    importantConcepts: [
      {
        name: 'Turnaround vs. Waiting Time',
        description:
          'Turnaround Time = Completion - Arrival; Waiting Time = Turnaround - Burst Time.',
      },
      {
        name: 'Round Robin Quantum Trade-off',
        description:
          'Too small a quantum causes excessive context-switch overhead; too large a quantum degrades Round Robin into FCFS.',
      },
      {
        name: 'Four Coffman Deadlock Conditions',
        description:
          'Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait must all hold simultaneously for deadlock to occur.',
      },
      {
        name: 'Deadlock Prevention & Avoidance',
        description:
          'Imposing a strict global lock acquisition order breaks Circular Wait; Banker’s algorithm checks safe states before allocation.',
      },
    ],
    practicalExample:
      'Simulating FCFS turnaround and waiting times for three CPU-bound tasks arriving together.',
    codeExample: {
      language: 'python',
      code: `bursts = [("P1", 6), ("P2", 2), ("P3", 4)]
time = 0
for name, burst in bursts:
    waiting = time
    turnaround = waiting + burst
    time += burst
    print(f"{name}: Waiting={waiting}, Turnaround={turnaround}")`,
      sampleOutput: `P1: Waiting=0, Turnaround=6
P2: Waiting=6, Turnaround=8
P3: Waiting=8, Turnaround=12`,
      outputExplanation:
        'Under FCFS with zero arrival delay, P1 finishes at t=6, so P2 waits 6 units and finishes at t=8, giving an average waiting time of (0 + 6 + 8) / 3 = 4.67 units.',
    },
    realWorldApplications: [
      'Desktop and server OS schedulers (Linux CFS) balancing background batch jobs and UI responsiveness.',
      'Database transaction lock managers preventing circular deadlocks across concurrent queries.',
      'Cloud container orchestrators isolating CPU quotas across isolated workloads.',
    ],
    commonMistakes: [
      'Confusing Response Time (first CPU allocation) with Waiting Time (total time spent in ready queue).',
      'Assuming Round Robin minimizes average waiting time—SJF minimizes average waiting time, while Round Robin improves fairness and response time.',
      'Acquiring two mutex locks in opposite order across threads, creating a classic circular-wait deadlock.',
    ],
    faqs: [
      {
        question: 'Can starvation happen in Shortest Job First (SJF)?',
        answer:
          'Yes. A continuous stream of short processes can indefinitely delay a long process unless aging increases its priority over time.',
      },
      {
        question: 'Which deadlock condition is easiest to prevent in application code?',
        answer:
          'Circular Wait—simply ensure every thread acquires multiple locks in a consistent canonical order.',
      },
    ],
    keyTakeaways: [
      'Round Robin balances responsiveness; SJF minimizes average waiting time.',
      'Breaking any one of the four Coffman conditions prevents deadlock.',
      'Global lock ordering is the simplest practical defense against lock deadlocks.',
    ],
    relatedSlugs: [
      'c-pointers-and-memory-fundamentals',
      'tcp-ip-http-and-computer-networks',
      'sql-joins-and-database-normalization',
    ],
  },
  {
    slug: 'tcp-ip-http-and-computer-networks',
    title: 'How TCP/IP, DNS, and HTTP Work Together When You Load a Web Page',
    category: 'Computer Networks',
    subjectId: 'computer-networks',
    readingTime: '7 min read',
    meaningAndIntro:
      'Loading any website triggers a coordinated sequence across application, transport, and network layers: DNS resolves domain names to IP addresses, TCP establishes a reliable connection, TLS encrypts traffic, and HTTP exchanges documents.',
    detailedExplanation:
      'Computer networks organize complex communication into layered protocols so each layer handles a single responsibility. In the TCP/IP model, the Application layer (DNS, HTTP/HTTPS) produces requests, the Transport layer (TCP or UDP) handles port addressing and optional reliability, the Internet layer (IP) routes packets across networks using IP addresses, and the Link layer transmits frames over physical Wi-Fi or Ethernet hardware.',
    importantConcepts: [
      {
        name: 'DNS Resolution',
        description:
          'Translates human-readable hostnames like gnitsquizexams.in into numeric IPv4/IPv6 addresses.',
      },
      {
        name: 'TCP Three-Way Handshake',
        description:
          'SYN -> SYN-ACK -> ACK synchronizes sequence numbers so lost or out-of-order packets can be retransmitted reliably.',
      },
      {
        name: 'TCP vs. UDP',
        description:
          'TCP guarantees ordered delivery for web/APIs; UDP sends lightweight datagrams for DNS queries, video calls, and gaming.',
      },
      {
        name: 'HTTP Methods & Status Codes',
        description:
          'GET retrieves resources, POST submits payloads; 2xx indicates success, 3xx redirects, 4xx client errors, and 5xx server errors.',
      },
    ],
    practicalExample:
      'Inspecting an HTTP API call lifecycle and verifying response headers cleanly in JavaScript.',
    codeExample: {
      language: 'javascript',
      code: `async function checkHealth(url) {
  const res = await fetch(url);
  console.log("Status:", res.status, res.statusText);
  console.log("Content-Type:", res.headers.get("content-type"));
  return res.ok;
}

// Example status classification helper
function classifyStatus(code) {
  if (code >= 200 && code < 300) return "Success";
  if (code >= 400 && code < 500) return "Client Error";
  if (code >= 500) return "Server Error";
  return "Informational/Redirect";
}
console.log(classifyStatus(200), "|", classifyStatus(403));`,
      sampleOutput: `Success | Client Error`,
      outputExplanation:
        'HTTP 200 falls in the 2xx success range (such as /ads.txt returning 200 OK), whereas 403 Forbidden is a 4xx client/access error (such as a blocked CORS origin).',
    },
    realWorldApplications: [
      'Configuring custom domains, DNS A/CNAME records, and HTTPS TLS certificates.',
      'Debugging REST API failures, CORS preflight rejections, and CDN caching headers.',
      'Designing low-latency real-time video and multiplayer telemetry systems.',
    ],
    commonMistakes: [
      'Confusing DNS (name-to-IP mapping) with HTTP routing.',
      'Assuming HTTP 200 means an application succeeded without checking JSON error payloads or MIME types.',
      'Exposing unencrypted HTTP endpoints in production instead of enforcing HTTPS.',
    ],
    faqs: [
      {
        question: 'Why does HTTPS add TLS on top of TCP?',
        answer:
          'TCP ensures reliable byte delivery, while TLS encrypts those bytes and verifies server identity so third parties cannot read or tamper with credentials.',
      },
      {
        question: 'Which well-known ports do HTTP, HTTPS, and DNS use?',
        answer: 'HTTP uses port 80, HTTPS uses port 443, and DNS uses port 53.',
      },
    ],
    keyTakeaways: [
      'DNS resolves names, TCP establishes reliable streams, and HTTP exchanges structured resources.',
      'Use HTTP status classes (2xx, 3xx, 4xx, 5xx) to diagnose API vs. network errors quickly.',
      'Always serve web portals and exam APIs over HTTPS.',
    ],
    relatedSlugs: [
      'modern-web-development-rest-and-spa',
      'os-process-scheduling-and-deadlocks',
      'sql-joins-and-database-normalization',
    ],
  },
  {
    slug: 'object-oriented-programming-four-pillars',
    title: 'Object-Oriented Programming: Encapsulation, Abstraction, Inheritance & Polymorphism',
    category: 'Object-Oriented Programming',
    subjectId: 'oop',
    readingTime: '7 min read',
    meaningAndIntro:
      'Object-Oriented Programming (OOP) models software around cohesive objects that bundle state and behavior, making large codebases easier to maintain, test, and extend.',
    detailedExplanation:
      'Instead of passing loose data structures to unrelated global functions, OOP organizes systems around four core principles. Encapsulation hides internal fields behind validated methods; Abstraction exposes clean interfaces while hiding implementation details; Inheritance lets specialized classes share common behavior; and Polymorphism allows callers to treat distinct subclasses uniformly through a shared interface or base type.',
    importantConcepts: [
      {
        name: 'Encapsulation',
        description:
          'Restricts direct access to internal object state (private fields) and exposes controlled methods to preserve invariants.',
      },
      {
        name: 'Abstraction',
        description:
          'Separates what an object does (interface/abstract class) from how it achieves it internally.',
      },
      {
        name: 'Inheritance',
        description:
          'Models "is-a" hierarchies so subclasses reuse and extend base class functionality.',
      },
      {
        name: 'Polymorphism',
        description:
          'Method overriding enables runtime dispatch so the exact subclass implementation runs through a base reference.',
      },
    ],
    practicalExample:
      'Scoring different exam question types (MCQ vs. Numeric) through a common Question interface.',
    codeExample: {
      language: 'java',
      code: `abstract class ExamQuestion {
    private final int marks;
    protected ExamQuestion(int marks) { this.marks = marks; }
    public int getMarks() { return marks; }
    public abstract boolean isCorrect(String answer);
}

class McqQuestion extends ExamQuestion {
    private final String correctOption;
    McqQuestion(int marks, String correctOption) {
        super(marks);
        this.correctOption = correctOption;
    }
    @Override
    public boolean isCorrect(String answer) {
        return correctOption.equalsIgnoreCase(answer.trim());
    }
}

public class Main {
    public static void main(String[] args) {
        ExamQuestion q = new McqQuestion(2, "B");
        System.out.println("Correct? " + q.isCorrect("b") + " | Marks: " + q.getMarks());
    }
}`,
      sampleOutput: `Correct? true | Marks: 2`,
      outputExplanation:
        'marks is encapsulated as private, ExamQuestion abstracts grading via isCorrect(), McqQuestion inherits marks behavior, and calling q.isCorrect("b") dispatches polymorphically.',
    },
    realWorldApplications: [
      'GUI widget toolkits, payment gateway adapters, and enterprise backend domain models.',
      'Grading engines supporting multiple question types behind one evaluation contract.',
      'Game entities sharing physics or rendering interfaces.',
    ],
    commonMistakes: [
      'Overusing deep inheritance trees where composition ("has-a") would be cleaner and less brittle.',
      'Making all fields public and exposing getters/setters blindly without preserving invariants.',
      'Confusing method overloading (compile-time, different parameters) with method overriding (runtime, same signature in subclass).',
    ],
    faqs: [
      {
        question: 'Why do developers often say "prefer composition over inheritance"?',
        answer:
          'Inheritance tightly couples subclasses to base class internals, whereas composition delegates behavior to interchangeable helper objects.',
      },
      {
        question: 'Can an abstract class contain concrete methods?',
        answer:
          'Yes. Abstract classes can mix implemented shared methods with abstract methods subclasses must override.',
      },
    ],
    keyTakeaways: [
      'Encapsulation protects invariants; abstraction hides complexity.',
      'Polymorphism lets one caller handle multiple concrete implementations cleanly.',
      'Favor shallow inheritance and composition for maintainable architecture.',
    ],
    relatedSlugs: [
      'java-collections-and-oop-fundamentals',
      'cpp-stl-containers-and-references',
      'modern-web-development-rest-and-spa',
    ],
  },
  {
    slug: 'machine-learning-train-test-evaluation',
    title: 'Machine Learning Fundamentals: Train/Test Split, Data Leakage & Evaluation Metrics',
    category: 'Machine Learning Fundamentals',
    subjectId: 'machine-learning',
    readingTime: '8 min read',
    meaningAndIntro:
      'Supervised machine learning learns patterns from labeled examples to generalize to unseen data—and proper train/test splitting prevents misleadingly optimistic accuracy scores.',
    detailedExplanation:
      'A model that memorizes training examples (overfitting) scores nearly 100% on seen data while failing completely on new inputs. Splitting data into training, validation, and held-out test sets simulates unseen evaluation. Crucially, scaling or imputing statistics must be fit only on the training set and applied via transform() to the test set; fitting a scaler on the entire dataset before splitting leaks test distribution information into training.',
    importantConcepts: [
      {
        name: 'Underfitting vs. Overfitting',
        description:
          'Underfitting (high bias) misses patterns on both train and test; overfitting (high variance) fits noise on train but degrades on test.',
      },
      {
        name: 'Preventing Data Leakage',
        description:
          'Never compute normalization means, vocabulary counts, or PCA components across test rows before evaluation.',
      },
      {
        name: 'Precision, Recall & F1 Score',
        description:
          'For imbalanced classes, accuracy misleads; Precision measures positive predictive quality while Recall measures positive coverage.',
      },
      {
        name: 'Regression Metrics (MSE & R²)',
        description:
          'Mean Squared Error penalizes large prediction errors; R² indicates the fraction of target variance explained.',
      },
    ],
    practicalExample:
      'Computing Accuracy, Precision, and Recall manually from binary predictions to see how metrics evaluate classifier quality.',
    codeExample: {
      language: 'python',
      code: `y_true = [1, 0, 1, 1, 0, 0, 1, 0]
y_pred = [1, 0, 1, 0, 1, 0, 1, 0]

tp = sum(t == 1 and p == 1 for t, p in zip(y_true, y_pred))
fp = sum(t == 0 and p == 1 for t, p in zip(y_true, y_pred))
fn = sum(t == 1 and p == 0 for t, p in zip(y_true, y_pred))
tn = sum(t == 0 and p == 0 for t, p in zip(y_true, y_pred))

accuracy = (tp + tn) / len(y_true)
precision = tp / (tp + fp)
recall = tp / (tp + fn)
print(f"Accuracy={accuracy:.2f}, Precision={precision:.2f}, Recall={recall:.2f}")`,
      sampleOutput: `Accuracy=0.75, Precision=0.75, Recall=0.75`,
      outputExplanation:
        'Out of 8 samples, TP=3, FP=1, FN=1, and TN=3. Six of eight predictions match ground truth (0.75 accuracy), while 3 of 4 positive predictions are correct (0.75 precision).',
    },
    realWorldApplications: [
      'Medical screening, fraud detection, and spam filtering where false negatives and false positives carry different costs.',
      'Student performance forecasting and recommendation systems.',
      'Automated evaluation of ML lab submissions using accuracy, F1, and R² thresholds.',
    ],
    commonMistakes: [
      'Evaluating accuracy alone on a dataset where 98% of samples belong to one class.',
      'Fitting StandardScaler on all data before train_test_split (data leakage).',
      'Tuning hyperparameters repeatedly on the final test set instead of using a validation fold.',
    ],
    faqs: [
      {
        question: 'When should I prioritize Recall over Precision?',
        answer:
          'Prioritize Recall when missing a positive case is costly (such as disease screening or security intrusion alerts).',
      },
      {
        question: 'What does k-fold cross-validation solve?',
        answer:
          'It averages validation performance across k rotating splits so model selection does not depend heavily on a single lucky split.',
      },
    ],
    keyTakeaways: [
      'Keep the test set strictly isolated until final model evaluation.',
      'Choose metrics (Precision, Recall, F1, MSE, R²) matched to the problem domain.',
      'Use pipelines so preprocessing transforms fit strictly on training data.',
    ],
    relatedSlugs: [
      'python-data-structures-and-comprehensions',
      'artificial-intelligence-search-algorithms',
      'time-complexity-and-sliding-window-dsa',
    ],
  },
  {
    slug: 'artificial-intelligence-search-algorithms',
    title: 'Artificial Intelligence: BFS, DFS, and Heuristic A* Search Strategies',
    category: 'Artificial Intelligence',
    subjectId: 'artificial-intelligence',
    readingTime: '8 min read',
    meaningAndIntro:
      'Classical Artificial Intelligence models problem solving as navigating a state space from an initial state to a goal state using uninformed or heuristic search algorithms.',
    detailedExplanation:
      'Uninformed search strategies explore states without domain-specific cost estimates: Breadth-First Search (BFS) expands shallowest nodes first using a FIFO queue and guarantees the shortest path in unweighted graphs, while Depth-First Search (DFS) explores deeply via a stack/recursion with lower memory footprint. Informed search strategies like A* guide exploration using f(n) = g(n) + h(n), combining exact path cost so far g(n) with an admissible heuristic estimate h(n) to the goal.',
    importantConcepts: [
      {
        name: 'BFS (Queue, Shortest Unweighted Path)',
        description:
          'Complete and optimal when every edge has equal cost, using O(b^d) memory in tree searches.',
      },
      {
        name: 'DFS (Stack, Low Memory)',
        description:
          'Explores one branch completely before backtracking; may get stuck in infinite cycles without visited tracking.',
      },
      {
        name: 'A* Evaluation Function f(n) = g(n) + h(n)',
        description:
          'Balances known path cost g(n) and estimated remaining cost h(n) using a priority queue.',
      },
      {
        name: 'Admissible Heuristic',
        description:
          'A heuristic h(n) is admissible if it never overestimates the true remaining cost to reach the goal, guaranteeing A* optimality.',
      },
    ],
    practicalExample:
      'Finding the shortest unweighted path from node A to goal F in a campus navigation graph with BFS.',
    codeExample: {
      language: 'python',
      code: `from collections import deque

graph = {
    "A": ["B", "C"],
    "B": ["D", "E"],
    "C": ["F"],
    "D": [],
    "E": ["F"],
    "F": [],
}

def bfs_shortest(start, goal):
    queue = deque([[start]])
    visited = {start}
    while queue:
        path = queue.popleft()
        node = path[-1]
        if node == goal:
            return path
        for nxt in graph[node]:
            if nxt not in visited:
                visited.add(nxt)
                queue.append(path + [nxt])
    return None

print("Shortest path:", " -> ".join(bfs_shortest("A", "F")))`,
      sampleOutput: `Shortest path: A -> C -> F`,
      outputExplanation:
        'BFS inspects depth-1 neighbors B and C before expanding depth-2 nodes, discovering F via C in 2 edges rather than the 3-edge route A -> B -> E -> F.',
    },
    realWorldApplications: [
      'GPS turn-by-turn routing and logistics path planning.',
      'Game character navigation meshes and puzzle solvers (8-puzzle, Rubik’s cube).',
      'Automated planning agents and robotics obstacle avoidance.',
    ],
    commonMistakes: [
      'Forgetting a visited set in cyclic graphs, causing infinite loops in BFS or DFS.',
      'Using an overestimating heuristic in A*, which can return a suboptimal path.',
      'Using DFS expecting it to find the shortest path without exhaustive cost comparison.',
    ],
    faqs: [
      {
        question: 'What happens if A* runs with h(n) = 0 everywhere?',
        answer:
          'A* reduces to Uniform Cost Search (Dijkstra’s algorithm), expanding nodes purely by exact accumulated cost g(n).',
      },
      {
        question: 'Why does BFS use more memory than DFS?',
        answer:
          'BFS must hold the entire breadth frontier at depth d in memory, whereas DFS only stores nodes along the current path.',
      },
    ],
    keyTakeaways: [
      'BFS finds shortest paths in unweighted graphs; DFS uses less memory.',
      'A* finds optimal weighted paths whenever its heuristic is admissible.',
      'Always track visited states when searching graphs that may contain cycles.',
    ],
    relatedSlugs: [
      'time-complexity-and-sliding-window-dsa',
      'machine-learning-train-test-evaluation',
      'python-data-structures-and-comprehensions',
    ],
  },
  {
    slug: 'modern-web-development-rest-and-spa',
    title: 'Web Development Architecture: Semantic HTML, REST APIs, CORS & SPA Routing',
    category: 'Web Development',
    subjectId: 'web-development',
    readingTime: '8 min read',
    meaningAndIntro:
      'Modern web applications pair a fast Single-Page Application (SPA) frontend with a stateless REST API backend secured by HTTPS, CORS policies, and token-based authentication.',
    detailedExplanation:
      'In an SPA built with React and Vite, the server delivers an HTML shell and JavaScript bundles while client-side routing switches views smoothly without full page reloads. Because browsers enforce the Same-Origin Policy, a frontend hosted on one domain calling an API on another domain must pass explicit Cross-Origin Resource Sharing (CORS) checks configured on the Express backend. Meanwhile, SEO-friendly public sites use semantic landmarks (<header>, <main>, <article>, <footer>), unique page titles, canonical links, and server rewrite rules so direct URL refreshes and static files like robots.txt and sitemap.xml work reliably.',
    importantConcepts: [
      {
        name: 'Semantic HTML & Heading Hierarchy',
        description:
          'Using one clear <h1> per view plus <nav>, <main>, <section>, and <article> helps both screen readers and search crawlers.',
      },
      {
        name: 'Explicit CORS Allowlists',
        description:
          'Backends should validate Origin headers against exact trusted frontend domains rather than broad wildcard suffixes.',
      },
      {
        name: 'SPA Rewrite vs. Static Files',
        description:
          'Hosting rewrites must forward unknown app routes to index.html while exempting physical files such as /sitemap.xml and /ads.txt.',
      },
      {
        name: 'Code Splitting & Lazy Loading',
        description:
          'Using React.lazy() defers heavy admin or editor bundles so public pages render rapidly.',
      },
    ],
    practicalExample:
      'Validating incoming browser Origin headers safely against an explicit allowlist in Node.js.',
    codeExample: {
      language: 'javascript',
      code: `const ALLOWED_ORIGINS = new Set([
  "https://gnitsquizexams.in",
  "https://gnitsquizexams.vercel.app",
]);

function isTrustedOrigin(origin) {
  if (!origin) return true; // non-browser request
  const clean = origin.trim().replace(/\\/+$/, "");
  return ALLOWED_ORIGINS.has(clean);
}

console.log("Primary:", isTrustedOrigin("https://gnitsquizexams.in/"));
console.log("Unknown:", isTrustedOrigin("https://untrusted-site.example"));`,
      sampleOutput: `Primary: true
Unknown: false`,
      outputExplanation:
        'Normalizing trailing slashes matches https://gnitsquizexams.in against the exact allowlist Set while rejecting any unapproved third-party origin.',
    },
    realWorldApplications: [
      'Full-stack educational portals, SaaS dashboards, and cloud-hosted APIs.',
      'Preventing cross-origin data leaks from unauthorized third-party websites.',
      'Optimizing Core Web Vitals (LCP, CLS, INP) for public web applications.',
    ],
    commonMistakes: [
      'Using wildcard origin.endsWith(".vercel.app") in CORS checks, which allows any unrelated app on that host to call your API.',
      'Catch-all SPA rewrite rules that accidentally intercept /sitemap.xml or /ads.txt and serve HTML instead.',
      'Bundling heavy admin or code-editor libraries into the initial public homepage chunk.',
    ],
    faqs: [
      {
        question: 'Why do SPAs need server rewrite rules on Vercel or Cloudflare?',
        answer:
          'When a user refreshes /about directly, the server would return 404 unless rewritten to index.html so React Router can resolve the route.',
      },
      {
        question: 'Does CORS protect against server-side curl requests?',
        answer:
          'No. CORS is enforced by browsers; protected routes still require JWT or session authentication checks on the server.',
      },
    ],
    keyTakeaways: [
      'Use semantic HTML, canonical URLs, and unique metadata for crawlable public SPA pages.',
      'Configure strict CORS allowlists and exempt static XML/text assets from SPA rewrites.',
      'Lazy-load heavy authenticated workspaces to keep public pages fast.',
    ],
    relatedSlugs: [
      'tcp-ip-http-and-computer-networks',
      'sql-joins-and-database-normalization',
      'object-oriented-programming-four-pillars',
    ],
  },
];
