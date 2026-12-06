export interface SubjectPracticeQuestion {
  question: string;
  answer: string;
}

export interface SubjectPageData {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  track: 'Programming' | 'Core CS' | 'Systems & Web' | 'AI & Data';
  introduction: string;
  detailedExplanation: string[];
  learningObjectives: string[];
  prerequisites: string[];
  syllabus: { unit: string; topics: string[] }[];
  practicalExample: string;
  diagramTitle: string;
  diagramAscii: string;
  codeExample: {
    language: string;
    filename: string;
    code: string;
    expectedOutput: string;
    explanation: string;
  };
  commonMistakes: string[];
  practiceQuestions: SubjectPracticeQuestion[];
  interviewQuestions: SubjectPracticeQuestion[];
  faqs: SubjectPracticeQuestion[];
  relatedArticleSlugs: string[];
  nextSubjectId: string;
}

export const SUBJECTS_CATALOG_PART_1: SubjectPageData[] = [
  {
    id: 'c-programming',
    slug: 'c-programming',
    title: 'Programming in C',
    shortTitle: 'C Programming',
    track: 'Programming',
    introduction:
      'C is a compiled, procedural programming language built for deterministic performance and direct access to system memory. Learning C builds deep intuition for how variables, arrays, pointers, stack frames, and heap allocations operate inside any modern computer.',
    detailedExplanation: [
      'A C program begins execution inside main() and organizes instructions into functions with explicit parameter types and return values. Because arguments are passed by value by default, pointers (& and *) let functions share or mutate caller state without copying entire arrays or structures.',
      'Unlike managed runtimes, C makes memory lifetimes explicit: local automatic variables reside on the call stack and are reclaimed on return, while heap allocations via malloc/calloc persist until explicitly released with free(). Understanding this model prevents memory leaks, buffer overflows, and segmentation faults.',
      'When tracing a pointer, follow three questions: which object does it refer to, how many elements are valid from that address, and who is responsible for releasing the storage? Checking those facts before dereferencing is a practical way to prevent out-of-bounds access and use-after-free bugs.',
    ],
    learningObjectives: [
      'Write clean procedural C programs using control flow, loops, and modular header/source functions.',
      'Trace stack vs. heap memory layouts, pointer arithmetic, and array-to-pointer decay accurately.',
      'Construct user-defined structures, null-terminated C strings, and safe binary/text file I/O pipelines.',
      'Diagnose undefined behavior such as dangling pointers, out-of-bounds indexing, and uninitialized reads.',
    ],
    prerequisites: [
      'Basic familiarity with binary representation, variables, and algorithmic step-by-step problem solving.',
    ],
    syllabus: [
      {
        unit: 'Unit 1: Foundations & Control Flow',
        topics: ['Compilation model (preprocess, compile, link)', 'Primitive data types & sizeof', 'Operators & precedence', 'if/else, switch & loop constructs'],
      },
      {
        unit: 'Unit 2: Functions, Arrays & Strings',
        topics: ['Pass-by-value & recursion', '1D/2D contiguous arrays', 'Null-terminated strings (<string.h>)', 'Command-line arguments (argc, argv)'],
      },
      {
        unit: 'Unit 3: Pointers & Dynamic Memory',
        topics: ['Address (&) & dereference (*)', 'Pointer arithmetic & void*', 'malloc, calloc, realloc, free', 'Dangling & NULL pointer safety'],
      },
      {
        unit: 'Unit 4: Structures & File I/O',
        topics: ['struct & union alignment', 'Self-referential structs (linked lists)', 'fopen, fprintf, fscanf, fclose', 'Error handling & EOF checks'],
      },
    ],
    practicalExample:
      'Computing class score statistics from a dynamically sized student array allocated on the heap and safely released before program exit.',
    diagramTitle: 'C Process Memory Segments',
    diagramAscii: `+------------------------------------------+  High Address
| Stack (local variables, return addrs)    |  grows downward v
|------------------------------------------|
| Heap (malloc / calloc / free blocks)     |  grows upward ^
|------------------------------------------|
| BSS & Data (globals, static variables)   |
|------------------------------------------|
| Text / Code (compiled machine ops)       |  Low Address
+------------------------------------------+`,
    codeExample: {
      language: 'c',
      filename: 'dynamic_average.c',
      code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n = 4;
    int *marks = (int *)malloc((size_t)n * sizeof(int));
    if (marks == NULL) {
        return 1;
    }

    int sample[] = {78, 86, 92, 84};
    int sum = 0;
    for (int i = 0; i < n; i++) {
        *(marks + i) = sample[i];
        sum += *(marks + i);
    }

    printf("Total: %d, Average: %.2f\\n", sum, (double)sum / n);
    free(marks);
    marks = NULL;
    return 0;
}`,
      expectedOutput: `Total: 340, Average: 85.00`,
      explanation:
        'malloc reserves 4 * sizeof(int) bytes on the heap, checks for NULL allocation failure, writes scores using pointer arithmetic, prints the double-precision average, frees memory, and sets marks = NULL to avoid dangling access.',
    },
    commonMistakes: [
      'Forgetting the extra 1 byte for the trailing "\\0" null terminator when allocating character strings.',
      'Returning the address of a local stack array from a function (stack frame is invalid after return).',
      'Comparing C strings with == (compares pointers/addresses) instead of strcmp(a, b) == 0.',
    ],
    practiceQuestions: [
      {
        question: 'Write a C loop that reverses an array of integers in-place using two pointers (left and right).',
        answer: 'Use while (left < right) { int t = *left; *left = *right; *right = t; left++; right--; }.',
      },
      {
        question: 'What is the output difference between sizeof("hello") and strlen("hello") in C?',
        answer: 'sizeof("hello") returns 6 (includes the null terminator "\\0"), whereas strlen("hello") returns 5.',
      },
    ],
    interviewQuestions: [
      {
        question: 'How does malloc differ from calloc?',
        answer: 'malloc(size) allocates uninitialized bytes quickly, whereas calloc(n, elemSize) allocates zero-initialized contiguous memory for n elements.',
      },
      {
        question: 'Why do we check pointers against NULL before dereferencing?',
        answer: 'Memory allocators return NULL if allocation fails or handles are uninitialized; dereferencing NULL triggers undefined behavior / segmentation fault.',
      },
    ],
    faqs: [
      {
        question: 'Should beginners learn C before Python or Java?',
        answer: 'Learning C gives you unmatched clarity about memory addresses, stack frames, and data representation, making C++, Java, and OS courses significantly easier.',
      },
    ],
    relatedArticleSlugs: ['c-pointers-and-memory-fundamentals', 'cpp-stl-containers-and-references'],
    nextSubjectId: 'cpp-programming',
  },
  {
    id: 'cpp-programming',
    slug: 'cpp-programming',
    title: 'Programming in C++',
    shortTitle: 'C++ Programming',
    track: 'Programming',
    introduction:
      'C++ extends C with zero-overhead abstractions including classes, references, templates, RAII resource management, and the Standard Template Library (STL). It is one of the primary languages used in systems engineering and competitive programming.',
    detailedExplanation: [
      'Modern C++ eliminates manual malloc/free bookkeeping in everyday code through constructors, destructors, and RAII (Resource Acquisition Is Initialization): containers such as std::vector and std::string manage their own buffers deterministically when going out of scope.',
      'Passing large containers by const reference (const vector<int>&) prevents expensive O(N) deep copies during function calls. Meanwhile, STL algorithms (<algorithm>) combined with iterators provide concise, battle-tested implementations of sorting, binary search, and partitioning.',
      'Container choice should follow the operations the program performs most: vector is a strong default for indexed sequences, map keeps keys ordered, and unordered_map favors average-case lookup speed when order is irrelevant. Pair that choice with the required complexity before optimizing.',
    ],
    learningObjectives: [
      'Distinguish references from pointers and use const-correct parameter passing cleanly.',
      'Design classes utilizing constructors, destructors, inheritance, virtual functions, and templates.',
      'Choose appropriate STL containers (vector, deque, map, unordered_map, set, priority_queue) by complexity.',
      'Solve algorithmic problems efficiently using sort, lower_bound, and fast standard I/O.',
    ],
    prerequisites: [
      'Understanding of C syntax, loops, functions, arrays, and basic pointers.',
    ],
    syllabus: [
      {
        unit: 'Unit 1: References, I/O & Functions',
        topics: ['cin/cout & fast I/O', 'Pass-by-value vs. const reference', 'Function overloading & default args', 'Inline functions & namespaces'],
      },
      {
        unit: 'Unit 2: Object-Oriented C++',
        topics: ['Classes, objects & access specifiers', 'Constructors, copy semantics & destructors', 'Single/multi-level inheritance', 'Virtual dispatch & polymorphism'],
      },
      {
        unit: 'Unit 3: Generic Programming & Exceptions',
        topics: ['Function & class templates', 'try, catch & standard exceptions', 'RAII & smart pointer overview'],
      },
      {
        unit: 'Unit 4: Standard Template Library (STL)',
        topics: ['vector, pair & string', 'map, unordered_map, set & unordered_set', 'stack, queue & priority_queue', 'sort, binary_search, lower_bound'],
      },
    ],
    practicalExample:
      'Counting unique word frequencies and retrieving sorted lexicographical results using std::map cleanly without manual hash implementation.',
    diagramTitle: 'C++ STL Core Components',
    diagramAscii: `+------------------+      +--------------------+      +-------------------+
|   Containers     | ---> |     Iterators      | ---> |    Algorithms     |
| vector, map, set |      | begin() ... end()  |      | sort, find, count |
+------------------+      +--------------------+      +-------------------+`,
    codeExample: {
      language: 'cpp',
      filename: 'frequency_map.cpp',
      code: `#include <iostream>
#include <vector>
#include <map>
#include <algorithm>
using namespace std;

int main() {
    vector<int> nums = {40, 10, 40, 20, 10, 40};
    map<int, int> freq;

    for (int x : nums) {
        freq[x]++;
    }

    sort(nums.begin(), nums.end());
    cout << "Min=" << nums.front() << " Max=" << nums.back() << "\\n";
    for (const auto &entry : freq) {
        cout << entry.first << " -> " << entry.second << "\\n";
    }
    return 0;
}`,
      expectedOutput: `Min=10 Max=40
10 -> 2
20 -> 1
40 -> 3`,
      explanation:
        'Range-based loops populate a balanced-tree std::map in O(N log K), sort orders the vector in O(N log N), and structured const reference iteration avoids copying map pairs.',
    },
    commonMistakes: [
      'Passing std::vector<int> by value into recursive helpers, turning an O(N) algorithm into O(N^2) due to copies.',
      'Indexing map[key] merely to test existence, which silently inserts a default 0 entry; use map.find(key) instead.',
      'Forgetting a virtual destructor on a polymorphic base class deleted through a base pointer.',
    ],
    practiceQuestions: [
      {
        question: 'When should you prefer unordered_map over map in C++?',
        answer: 'Use unordered_map for O(1) average lookup when sorted key order is not required; use map for guaranteed O(log N) worst-case lookup and ordered keys.',
      },
      {
        question: 'What does lower_bound(v.begin(), v.end(), x) return on a sorted vector?',
        answer: 'An iterator pointing to the first element in [begin, end) that is greater than or equal to x.',
      },
    ],
    interviewQuestions: [
      {
        question: 'What is the key difference between a pointer and a reference in C++?',
        answer: 'A reference is an alias that must be bound at initialization, cannot be NULL, and cannot be reseated; a pointer holds an address, may be NULL, and can point elsewhere.',
      },
    ],
    faqs: [
      {
        question: 'Can I mix C stdio and C++ iostream?',
        answer: 'Only if ios::sync_with_stdio(false) has NOT been called. In coding exams using fast I/O, stick consistently to cin/cout.',
      },
    ],
    relatedArticleSlugs: ['cpp-stl-containers-and-references', 'time-complexity-and-sliding-window-dsa'],
    nextSubjectId: 'java-programming',
  },
  {
    id: 'java-programming',
    slug: 'java-programming',
    title: 'Java Programming',
    shortTitle: 'Java Programming',
    track: 'Programming',
    introduction:
      'Java is an object-oriented, strongly typed language executing bytecode on the Java Virtual Machine (JVM). Its Collections Framework, automatic garbage collection, exception model, and strict class system power enterprise backends and academic software engineering.',
    detailedExplanation: [
      'Java source files (.java) compile via javac into platform-independent bytecode (.class) inside the JDK. At runtime, the JVM translates bytecode using a Just-In-Time (JIT) compiler while managing heap allocation and garbage collection automatically.',
      'Because Java passes object references by value, reassigning a parameter reference inside a method leaves the caller untouched, while mutating fields or collections affects the shared object. Understanding String immutability vs. StringBuilder and Collection interfaces (List, Set, Map) prevents classic performance and equality bugs.',
      'A useful debugging habit is to separate the reference from the object it points to: assigning a new object to a local parameter changes only that local reference, but calling a mutating method can change the shared object. This distinction explains many surprising method-call results.',
    ],
    learningObjectives: [
      'Explain how JDK, JRE, and JVM interact from compilation to bytecode execution.',
      'Build modular OOP hierarchies using classes, interfaces, inheritance, and polymorphism.',
      'Leverage List, Set, Map, Queue, and exception handling in practical coding assessments.',
      'Understand concurrency basics, file I/O streams, and JDBC database connection architecture.',
    ],
    prerequisites: [
      'Basic familiarity with variables, conditionals, loops, and functions in any language.',
    ],
    syllabus: [
      {
        unit: 'Unit 1: JVM & Core Syntax',
        topics: ['JDK vs. JRE vs. JVM', 'Primitives vs. Wrapper classes', 'Operators, conditions & loops', 'Arrays & immutable Strings / StringBuilder'],
      },
      {
        unit: 'Unit 2: Object-Oriented Java',
        topics: ['Classes, constructors & this/super', 'Inheritance & method overriding', 'Abstract classes vs. interfaces', 'Packages & access modifiers'],
      },
      {
        unit: 'Unit 3: Collections & Exceptions',
        topics: ['Checked vs. unchecked exceptions (try/catch/finally)', 'ArrayList, LinkedList & ArrayDeque', 'HashSet, TreeSet, HashMap & TreeMap', 'Comparable & Comparator sorting'],
      },
      {
        unit: 'Unit 4: Concurrency, File I/O & JDBC',
        topics: ['Thread lifecycle & Runnable', 'BufferedReader & FileWriter', 'JDBC PreparedStatement workflow', 'Common coding interview patterns'],
      },
    ],
    practicalExample:
      'Using HashMap with getOrDefault to count character frequencies in O(N) time and verifying anagrams cleanly.',
    diagramTitle: 'Java Compilation & Execution Pipeline',
    diagramAscii: `Source (.java) --[ javac Compiler ]--> Bytecode (.class) --[ JVM ClassLoader + JIT ]--> Native Machine Code`,
    codeExample: {
      language: 'java',
      filename: 'WordFrequency.java',
      code: `import java.util.*;

public class WordFrequency {
    public static void main(String[] args) {
        String text = "java python java code";
        Map<String, Integer> counts = new LinkedHashMap<>();

        for (String word : text.split("\\\\s+")) {
            counts.put(word, counts.getOrDefault(word, 0) + 1);
        }

        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, Integer> e : counts.entrySet()) {
            sb.append(e.getKey()).append(":").append(e.getValue()).append(" ");
        }
        System.out.println(sb.toString().trim());
    }
}`,
      expectedOutput: `java:2 python:1 code:1`,
      explanation:
        'LinkedHashMap preserves insertion order, getOrDefault avoids null unboxing exceptions, and StringBuilder builds the output string in O(N) time without repeated String object allocations.',
    },
    commonMistakes: [
      'Using == to compare String values instead of .equals(), which checks object reference identity instead of characters.',
      'Concatenating Strings with += inside large loops instead of StringBuilder (causes O(N^2) memory allocation).',
      'Forgetting that online judges like Judge0 require the public top-level class name to match the submission convention cleanly (public class Main).',
    ],
    practiceQuestions: [
      {
        question: 'Why does HashMap require overriding both equals() and hashCode() when using custom keys?',
        answer: 'HashMap first uses hashCode() to locate a bucket and then equals() to find the exact key; breaking their contract causes failed lookups or duplicate keys.',
      },
    ],
    interviewQuestions: [
      {
        question: 'What is the difference between an abstract class and an interface in modern Java?',
        answer: 'An abstract class can hold instance state (non-final fields) and constructors for single-parent inheritance; an interface defines a behavioral contract supporting multiple implementation.',
      },
    ],
    faqs: [
      {
        question: 'Should I use Scanner or BufferedReader in Java coding exams?',
        answer: 'Scanner is concise for normal inputs; switch to BufferedReader + StringTokenizer when constraints have 10^5+ integers to avoid TLE.',
      },
    ],
    relatedArticleSlugs: ['java-collections-and-oop-fundamentals', 'object-oriented-programming-four-pillars'],
    nextSubjectId: 'python-programming',
  },
  {
    id: 'python-programming',
    slug: 'python-programming',
    title: 'Python Programming',
    shortTitle: 'Python Programming',
    track: 'Programming',
    introduction:
      'Python combines clean, indentation-based syntax with expressive built-in collections, rapid prototyping, and a dominant scientific ecosystem (NumPy, Pandas, scikit-learn) powering software automation, backend APIs, and Machine Learning.',
    detailedExplanation: [
      'Python is dynamically typed yet strongly typed: variable names bind references to typed runtime objects without implicit cross-type coercion between incompatible objects like int and str. Built-in lists, tuples, sets, and dictionaries form the backbone of daily problem solving.',
      'Comprehension expressions, slicing, generator pipelines, and modular packages allow engineers to write concise algorithmic solutions and transition smoothly into vectorized numerical computing with NumPy and tabular processing with Pandas.',
      'For problem solving, first decide whether data should be ordered, unique, or associated with keys, then choose a list, tuple, set, or dictionary. This makes membership checks and updates easier to reason about and often improves a solution from repeated scans to near-constant-time lookups.',
    ],
    learningObjectives: [
      'Master Python primitive types, slicing, comprehensions, functions, *args/**kwargs, and modules.',
      'Select lists, immutable tuples, O(1) average hash sets, and ordered dictionaries effectively.',
      'Handle file I/O safely with context managers (with open) and clean try/except blocks.',
      'Apply Python OOP and core NumPy/Pandas foundations for data analysis and ML tasks.',
    ],
    prerequisites: [
      'No prior coding experience required; familiarity with algebra and logic helps.',
    ],
    syllabus: [
      {
        unit: 'Unit 1: Syntax & Control Flow',
        topics: ['Dynamic typing & truthiness', 'Operators & string slicing', 'if/elif/else, for/while & range', 'Functions, recursion & lambdas'],
      },
      {
        unit: 'Unit 2: Built-in Data Structures',
        topics: ['Lists & list comprehensions', 'Tuples & unpacking', 'Sets & set algebra', 'Dictionaries & defaultdict/Counter'],
      },
      {
        unit: 'Unit 3: Modularity, Files & OOP',
        topics: ['Classes, __init__ & dunder methods', 'Modules & standard library (math, collections)', 'Context managers & file handling', 'Exception handling (try/except/finally)'],
      },
      {
        unit: 'Unit 4: Data Science Foundations',
        topics: ['NumPy arrays & vectorization', 'Pandas Series & DataFrames', 'Introductory ML scikit-learn pipeline concepts'],
      },
    ],
    practicalExample:
      'Filtering valid sensor readings using a list comprehension and grouping averages by device using a dictionary.',
    diagramTitle: 'Python Core Collection Trade-offs',
    diagramAscii: `list  -> Ordered, mutable, O(1) index, O(N) membership ("in")
tuple -> Ordered, immutable, hashable keys if elements hashable
set   -> Unordered/unique, mutable, O(1) avg membership ("in")
dict  -> Key-value hash map, insertion-ordered, O(1) avg lookup`,
    codeExample: {
      language: 'python',
      filename: 'grouped_scores.py',
      code: `records = [("CSE", 88), ("ECE", 76), ("CSE", 92), ("ECE", 84)]
grouped = {}

for dept, score in records:
    grouped.setdefault(dept, []).append(score)

averages = {
    dept: round(sum(scores) / len(scores), 2)
    for dept, scores in grouped.items()
}
print(averages)`,
      expectedOutput: `{'CSE': 90.0, 'ECE': 80.0}`,
      explanation:
        'dict.setdefault safely initializes empty lists on first sight of each key, and a dictionary comprehension computes each department average in linear O(N) time.',
    },
    commonMistakes: [
      'Using a mutable default argument like def add(item, arr=[]):, which retains mutations across function calls. Use arr=None instead.',
      'Checking membership x in large_list inside nested loops (O(N^2)) instead of converting to a set first (O(N)).',
      'Creating nested 2D arrays via [[0] * cols] * rows, which shares the exact same inner list reference across all rows.',
    ],
    practiceQuestions: [
      {
        question: 'Why does [[0] * 3] * 2 cause bugs when setting grid[0][1] = 9?',
        answer: 'Both rows point to the identical list object; setting grid[0][1] changes grid[1][1] too. Use [[0] * 3 for _ in range(2)].',
      },
    ],
    interviewQuestions: [
      {
        question: 'Explain Python list vs. tuple beyond mutability.',
        answer: 'Tuples are fixed-size and immutable, often use slightly less memory, protect structural invariants, and can act as dictionary keys or set elements when containing hashable items.',
      },
    ],
    faqs: [
      {
        question: 'Is Python too slow for coding interviews?',
        answer: 'For 95%+ of interview problems with clean O(N) or O(N log N) algorithms, Python passes comfortably. Avoid O(N^2) string concatenation or quadratic scans.',
      },
    ],
    relatedArticleSlugs: ['python-data-structures-and-comprehensions', 'machine-learning-train-test-evaluation'],
    nextSubjectId: 'dsa',
  },
  {
    id: 'dsa',
    slug: 'dsa',
    title: 'Data Structures and Algorithms',
    shortTitle: 'Data Structures & Algorithms',
    track: 'Core CS',
    introduction:
      'Data Structures and Algorithms (DSA) form the mathematical and engineering foundation for writing software that scales cleanly from 10 inputs to 10 million inputs under strict time and memory budgets.',
    detailedExplanation: [
      'Choosing the right data structure turns brute-force nested loops into near-instant operations. Arrays provide O(1) indexed access, linked lists offer O(1) node relinking, stacks and queues enforce LIFO/FIFO discipline, trees organize hierarchical data, hash maps give average O(1) lookup, and graphs model arbitrary networks.',
      'Algorithmic design patterns—two pointers, sliding window, binary search on monotonic spaces, divide and conquer, greedy choice, and dynamic programming—allow engineers to prove runtime guarantees via Big-O asymptotic analysis before typing code.',
      'A strong solution process is to write a simple correct approach first, estimate its cost against the input limits, and then identify repeated work that can be removed. For a fixed-size window, reusing the previous sum avoids recalculating all K values at every position.',
    ],
    learningObjectives: [
      'Evaluate worst-case and amortized Big-O time and space complexity for loops and recursion trees.',
      'Apply two-pointer, sliding window, prefix sum, and hash-map patterns to array/string problems.',
      'Implement and traverse stacks, queues, linked lists, binary trees (DFS/BFS), and heaps.',
      'Solve overlapping subproblem optimization tasks with memoization and tabulation (DP).',
    ],
    prerequisites: [
      'Proficiency in at least one core language (C, C++, Java, or Python).',
    ],
    syllabus: [
      {
        unit: 'Unit 1: Asymptotic Complexity & Arrays',
        topics: ['Big-O, Omega & Theta analysis', 'Prefix sums & difference arrays', 'Two pointers & sliding window', 'Binary search variants'],
      },
      {
        unit: 'Unit 2: Linear Structures',
        topics: ['Singly & doubly linked lists', 'Monotonic stacks & queues', 'Hash tables & collision resolution'],
      },
      {
        unit: 'Unit 3: Trees, Heaps & Graphs',
        topics: ['Binary Tree traversals (pre/in/post/level)', 'Binary Search Trees & AVL balance ideas', 'Priority queues / binary heaps', 'BFS, DFS, Topological Sort & Dijkstra'],
      },
      {
        unit: 'Unit 4: Recursion, Greedy & Dynamic Programming',
        topics: ['Backtracking search spaces', '1D & 2D DP state transitions', 'Greedy interval & Huffman proofs'],
      },
    ],
    practicalExample:
      'Finding the maximum sum of any contiguous subarray of fixed size K in linear O(N) time instead of recalculating sums in O(N*K).',
    diagramTitle: 'Fixed Sliding Window Shift (O(1) per step)',
    diagramAscii: `Array: [ 2,  1,  5,  1,  3,  2 ]   K = 3
Step 1: [2 + 1 + 5] = 8
Step 2:     [1 + 5 + 1] = 8 - 2 + 1 = 7
Step 3:         [5 + 1 + 3] = 7 - 1 + 3 = 9 (Max)`,
    codeExample: {
      language: 'python',
      filename: 'sliding_window_max.py',
      code: `def max_window_sum(arr, k):
    if k <= 0 or k > len(arr):
        return 0
    window_sum = sum(arr[:k])
    best = window_sum
    for right in range(k, len(arr)):
        window_sum += arr[right] - arr[right - k]
        best = max(best, window_sum)
    return best

print("Max sum of size 3:", max_window_sum([2, 1, 5, 1, 3, 2], 3))`,
      expectedOutput: `Max sum of size 3: 9`,
      explanation:
        'Each iteration adds the newly entering element arr[right] and subtracts the departing element arr[right - k], running in O(N) time and O(1) extra space.',
    },
    commonMistakes: [
      'Estimating constraints incorrectly: for N = 10^5, an O(N^2) solution (~10^10 ops) triggers Time Limit Exceeded; aim for O(N log N) or O(N).',
      'Writing recursive DFS or DP without base cases or memoization, resulting in exponential blowup or stack overflow.',
      'Off-by-one errors in binary search mid calculation ((low + high) // 2 or low + (high - low) / 2 in C++/Java to avoid integer overflow).',
    ],
    practiceQuestions: [
      {
        question: 'If N <= 2 * 10^5 and the time limit is 1 second, which time complexities pass safely?',
        answer: 'O(N) and O(N log N) pass safely (on the order of 10^5 to 4*10^6 operations), whereas O(N^2) (~4*10^10 ops) will time out.',
      },
    ],
    interviewQuestions: [
      {
        question: 'When is BFS preferred over DFS on a graph?',
        answer: 'BFS guarantees the shortest path (minimum number of edges) in an unweighted graph and explores neighbors level-by-level.',
      },
    ],
    faqs: [
      {
        question: 'Which DSA topics appear most frequently in placement coding rounds?',
        answer: 'Arrays/Strings (two pointers, sliding window, hashing), Binary Search, Trees/BFS/DFS, Stacks/Queues, and foundational Dynamic Programming.',
      },
    ],
    relatedArticleSlugs: ['time-complexity-and-sliding-window-dsa', 'cpp-stl-containers-and-references'],
    nextSubjectId: 'dbms',
  },
  {
    id: 'dbms',
    slug: 'dbms',
    title: 'Database Management Systems',
    shortTitle: 'DBMS & SQL',
    track: 'Core CS',
    introduction:
      'A Database Management System (DBMS) stores, indexes, queries, and protects structured relational data across concurrent users while guaranteeing durability and integrity through transactions.',
    detailedExplanation: [
      'Relational databases organize data into normalized tables linked by primary and foreign keys. Normalization (1NF, 2NF, 3NF, BCNF) eliminates redundant attribute repetition so inserts, updates, and deletes do not leave contradictory partial records (anomalies).',
      'When multiple queries read and update shared tables concurrently, ACID transactions (Atomicity, Consistency, Isolation, Durability) and B+ Tree indexes allow applications to combine strict correctness with millisecond query latency.',
      'Schema design and query writing solve different parts of the same problem: normalization keeps facts consistent, while joins bring related facts together for reports. Indexes should be added for real lookup and join patterns, because each extra index also makes writes more expensive.',
    ],
    learningObjectives: [
      'Design normalized relational schemas cleanly from ER models using keys and functional dependencies.',
      'Write accurate SQL queries involving INNER/LEFT JOINs, GROUP BY, HAVING, subqueries, and aggregates.',
      'Identify 1NF, 2NF, 3NF, and BCNF violations and decompose tables losslessly.',
      'Explain ACID transaction guarantees, concurrency locks, and why B+ Tree indexes speed lookups.',
    ],
    prerequisites: [
      'Basic logic, set theory concepts (union, intersection, Cartesian product), and introductory programming.',
    ],
    syllabus: [
      {
        unit: 'Unit 1: ER Modeling & Relational Algebra',
        topics: ['Entities, attributes & cardinalities', 'Super, candidate, primary & foreign keys', 'Select, project, join & division algebra'],
      },
      {
        unit: 'Unit 2: SQL Querying Mastery',
        topics: ['DDL, DML & integrity constraints', 'INNER, LEFT, RIGHT & SELF JOINs', 'GROUP BY, HAVING vs. WHERE & aggregates', 'Correlated subqueries & CTE basics'],
      },
      {
        unit: 'Unit 3: Normalization Theory',
        topics: ['Functional dependencies & closure', '1NF atomic values, 2NF partial dependency', '3NF transitive dependency & BCNF', 'Lossless-join & dependency preservation'],
      },
      {
        unit: 'Unit 4: Indexing & Transactions',
        topics: ['B-Tree / B+ Tree index lookups', 'ACID transaction properties', 'Serializability & two-phase locking'],
      },
    ],
    practicalExample:
      'Reporting department-wise student averages with LEFT JOIN so departments with zero exam attempts still appear cleanly in administrative reports.',
    diagramTitle: 'SQL Query Logical Execution Order',
    diagramAscii: `FROM / JOIN  -->  WHERE (rows)  -->  GROUP BY  -->  HAVING (groups)  -->  SELECT  -->  ORDER BY  -->  LIMIT`,
    codeExample: {
      language: 'sql',
      filename: 'dept_scores_report.sql',
      code: `SELECT
  d.label AS department,
  COUNT(r.id) AS attempts,
  ROUND(AVG(r.score), 2) AS avg_score
FROM departments d
LEFT JOIN responses r
  ON r.department = d.value
GROUP BY d.id, d.label
HAVING COUNT(r.id) >= 0
ORDER BY avg_score DESC;`,
      expectedOutput: `department          | attempts | avg_score
--------------------+----------+----------
CSE (AI & ML)       | 142      | 17.85
CSE (Data Science)  | 98       | 16.40`,
      explanation:
        'LEFT JOIN preserves every department row even when no matching responses exist; WHERE filters individual rows before grouping while HAVING filters groups after COUNT/AVG aggregation.',
    },
    commonMistakes: [
      'Filtering RIGHT-table columns in WHERE after a LEFT JOIN (e.g., WHERE r.score > 10), which silently converts the LEFT JOIN back into an INNER JOIN.',
      'Confusing WHERE (filters rows before grouping) with HAVING (filters aggregated groups).',
      'Assuming NULL = NULL evaluates to true in SQL — SQL uses three-valued logic, so always test with IS NULL / IS NOT NULL.',
    ],
    practiceQuestions: [
      {
        question: 'Why cannot you write WHERE AVG(score) > 15 in SQL?',
        answer: 'Aggregate functions like AVG evaluate per group after GROUP BY; SQL requires aggregate predicates inside HAVING, not WHERE.',
      },
    ],
    interviewQuestions: [
      {
        question: 'What is the difference between 3NF and BCNF?',
        answer: 'For every functional dependency X -> Y, 3NF allows Y to be a prime attribute (part of a candidate key) even if X is not a superkey; BCNF strictly requires X to be a superkey for every non-trivial dependency.',
      },
    ],
    faqs: [
      {
        question: 'Do indexes make every query faster?',
        answer: 'Indexes speed up selective SELECT, JOIN, and ORDER BY queries, but add write overhead on INSERT/UPDATE/DELETE because every affected index tree must also update.',
      },
    ],
    relatedArticleSlugs: ['sql-joins-and-database-normalization', 'modern-web-development-rest-and-spa'],
    nextSubjectId: 'operating-systems',
  },
];
