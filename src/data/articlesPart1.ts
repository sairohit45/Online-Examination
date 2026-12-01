import type { LearningArticle } from './learningContent';

export const ARTICLES_PART_1: LearningArticle[] = [
  {
    slug: 'c-pointers-and-memory-fundamentals',
    title: 'Understanding Pointers, Addresses, and Memory Layout in C',
    category: 'Programming in C',
    subjectId: 'c-programming',
    readingTime: '7 min read',
    meaningAndIntro:
      'A pointer in C is a variable whose value is the memory address of another variable. Mastering pointers unlocks direct memory access, dynamic data structures, and zero-copy array manipulation.',
    detailedExplanation:
      'Every variable declared in a C program occupies a specific number of bytes in RAM starting at a unique address. While normal variables hold data values directly (such as an integer 42), a pointer variable holds the address where that integer lives. Using the address-of operator (&), you retrieve a variable’s location; using the dereference operator (*), you read or modify the value stored at that location. Because C passes arguments by value by default, pointers allow functions to modify caller variables in place and traverse contiguous memory blocks efficiently.',
    importantConcepts: [
      {
        name: 'Address-of (&) and Dereference (*)',
        description:
          '&x yields the memory address of x, while *ptr accesses or updates the value stored at the address inside ptr.',
      },
      {
        name: 'Pointer Arithmetic & Arrays',
        description:
          'Incrementing an int* pointer advances it by sizeof(int) bytes (typically 4 bytes), which maps directly to array indexing: arr[i] is equivalent to *(arr + i).',
      },
      {
        name: 'NULL Pointers & Initialization',
        description:
          'Always initialize pointers to NULL if they do not yet point to valid memory to avoid undefined behavior from dangling/wild addresses.',
      },
      {
        name: 'Stack vs. Heap Allocation',
        description:
          'Local variables live on the stack and vanish on function return; malloc/calloc allocate on the heap until free() is called.',
      },
    ],
    practicalExample:
      'Swapping two integers inside a helper function requires passing their addresses so the function modifies the original variables rather than local copies.',
    codeExample: {
      language: 'c',
      code: `#include <stdio.h>

void swap(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

int main(void) {
    int x = 15, y = 40;
    swap(&x, &y);
    printf("After swap: x = %d, y = %d\\n", x, y);

    int scores[] = {85, 92, 78};
    int *p = scores;
    printf("Second score via pointer: %d\\n", *(p + 1));
    return 0;
}`,
      sampleOutput: `After swap: x = 40, y = 15
Second score via pointer: 92`,
      outputExplanation:
        'swap receives &x and &y, dereferences *a and *b to exchange values directly in main’s stack frame, and *(p + 1) reads the second element of scores without copying the array.',
    },
    realWorldApplications: [
      'Operating system kernels, device drivers, and embedded microcontroller firmware.',
      'Custom memory allocators, linked lists, trees, and binary file parsers.',
      'Interfacing high-level languages like Python (CPython extensions) with native C libraries.',
    ],
    commonMistakes: [
      'Dereferencing an uninitialized or NULL pointer, causing a segmentation fault.',
      'Returning the address of a local stack variable from a function after its frame is destroyed.',
      'Forgetting to call free() on malloc-allocated memory or accessing memory after free() (use-after-free).',
    ],
    faqs: [
      {
        question: 'Why does p + 1 add 4 bytes instead of 1 byte to an int pointer?',
        answer:
          'C scales pointer arithmetic by the size of the pointed type (sizeof(int)), so p + 1 always moves to the next integer element.',
      },
      {
        question: 'Is an array name identical to a pointer?',
        answer:
          'An array decays to a pointer to its first element in most expressions, except inside sizeof(arr) and &arr where array size information is preserved.',
      },
    ],
    keyTakeaways: [
      'Pointers store addresses, enabling in-place mutation and dynamic memory structures.',
      'arr[i] and *(arr + i) refer to the exact same memory location.',
      'Always pair heap allocations with free() and guard pointers against NULL.',
    ],
    relatedSlugs: [
      'cpp-stl-containers-and-references',
      'time-complexity-and-sliding-window-dsa',
      'os-process-scheduling-and-deadlocks',
    ],
  },
  {
    slug: 'cpp-stl-containers-and-references',
    title: 'C++ References and Essential STL Containers for Fast Problem Solving',
    category: 'Programming in C++',
    subjectId: 'cpp-programming',
    readingTime: '8 min read',
    meaningAndIntro:
      'The C++ Standard Template Library (STL) provides tested, type-safe containers and algorithms—such as vector, unordered_map, and sort—that eliminate boilerplate while delivering predictable performance.',
    detailedExplanation:
      'Unlike raw C arrays whose sizes are fixed or manually managed, C++ containers manage dynamic resizing and cleanup automatically via RAII (Resource Acquisition Is Initialization). Combined with C++ references (&), you can pass large containers to functions without expensive copies and write clean, readable code for university coding labs and algorithmic exams.',
    importantConcepts: [
      {
        name: 'References vs. Pointers',
        description:
          'A reference must be bound on initialization and cannot be null, making pass-by-reference (const vector<int>&) safer and cleaner than raw pointers.',
      },
      {
        name: 'std::vector',
        description:
          'Contiguous dynamic array offering O(1) random access and amortized O(1) push_back.',
      },
      {
        name: 'std::unordered_map vs. std::map',
        description:
          'unordered_map uses hashing for average O(1) lookup, whereas map uses a balanced red-black tree with O(log N) sorted keys.',
      },
      {
        name: 'STL Algorithms (<algorithm>)',
        description:
          'Functions like sort(v.begin(), v.end()) run in O(N log N) and work uniformly across random-access iterators.',
      },
    ],
    practicalExample:
      'Counting word frequencies in a list and sorting unique entries efficiently using unordered_map and vector.',
    codeExample: {
      language: 'cpp',
      code: `#include <iostream>
#include <vector>
#include <unordered_map>
#include <algorithm>
using namespace std;

int main() {
    vector<int> nums = {4, 2, 4, 7, 2, 4};
    unordered_map<int, int> freq;

    for (int n : nums) {
        freq[n]++;
    }

    sort(nums.begin(), nums.end());
    cout << "Smallest: " << nums.front() << ", Largest: " << nums.back() << "\\n";
    cout << "Count of 4: " << freq[4] << "\\n";
    return 0;
}`,
      sampleOutput: `Smallest: 2, Largest: 7
Count of 4: 3`,
      outputExplanation:
        'The range-based loop tallies frequencies in O(N) average time via unordered_map, and std::sort orders the vector in place so front() and back() immediately yield min and max.',
    },
    realWorldApplications: [
      'Game engines, graphics rendering pipelines, and high-frequency trading systems.',
      'Database query engines and compilers where predictable memory latency matters.',
      'Competitive programming and timed university coding assessments.',
    ],
    commonMistakes: [
      'Passing vector<int> by value inside recursion instead of const vector<int>&, triggering O(N) copies per call.',
      'Accessing v[i] without checking i < v.size() or calling v.back() on an empty vector.',
      'Using map when sorted order is not required and O(1) average hashing via unordered_map suffices.',
    ],
    faqs: [
      {
        question: 'When should I choose std::map over std::unordered_map?',
        answer:
          'Choose std::map when you need keys in sorted order, range queries (lower_bound), or guaranteed worst-case O(log N) lookup.',
      },
      {
        question: 'Why does const auto& improve range-for loops?',
        answer:
          'It avoids copying each container element while guaranteeing the loop will not mutate the items.',
      },
    ],
    keyTakeaways: [
      'Use const references to pass STL containers without memory copying.',
      'Prefer std::vector over raw dynamically allocated arrays for automatic memory safety.',
      'Pair unordered_map for O(1) frequency counting with std::sort for O(N log N) ordering.',
    ],
    relatedSlugs: [
      'c-pointers-and-memory-fundamentals',
      'time-complexity-and-sliding-window-dsa',
      'object-oriented-programming-four-pillars',
    ],
  },
  {
    slug: 'java-collections-and-oop-fundamentals',
    title: 'Java Collections Framework and String Handling for Coding Exams',
    category: 'Java Programming',
    subjectId: 'java-programming',
    readingTime: '8 min read',
    meaningAndIntro:
      'Java’s standard library pairs strict object-oriented design with rich data structures in java.util, making ArrayList, HashMap, HashSet, and StringBuilder indispensable for technical coding evaluations.',
    detailedExplanation:
      'In Java, Strings are immutable objects: concatenating inside a loop with += creates a new String object each iteration, degrading performance to O(N^2). Using StringBuilder builds text in O(N) amortized time. Similarly, selecting the right Collection interface—List for ordered indexed items, Set for uniqueness, and Map for key-value lookups—keeps code concise and within strict exam time limits.',
    importantConcepts: [
      {
        name: 'String Immutability vs. StringBuilder',
        description:
          'Strings cannot be mutated after creation; use StringBuilder when assembling characters or outputs inside loops.',
      },
      {
        name: 'ArrayList<T> and Wrapper Types',
        description:
          'Generic collections hold reference types (Integer, String) rather than primitives (int), supporting dynamic resizing.',
      },
      {
        name: 'HashMap & HashSet',
        description:
          'Provide average O(1) lookups for frequency counting, duplicate detection, and two-sum style problems.',
      },
      {
        name: 'equals() vs. ==',
        description:
          'Always compare String and object contents with .equals(), since == checks reference identity rather than value equality.',
      },
    ],
    practicalExample:
      'Reversing words cleanly with StringBuilder and checking unique/duplicate entries using HashSet.',
    codeExample: {
      language: 'java',
      code: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        String[] topics = {"Java", "Python", "Java", "DSA"};
        Set<String> unique = new LinkedHashSet<>();
        for (String t : topics) {
            unique.add(t);
        }

        StringBuilder sb = new StringBuilder();
        for (String t : unique) {
            if (sb.length() > 0) sb.append(", ");
            sb.append(t);
        }
        System.out.println("Unique count: " + unique.size());
        System.out.println("Ordered list: " + sb.toString());
    }
}`,
      sampleOutput: `Unique count: 3
Ordered list: Java, Python, DSA`,
      outputExplanation:
        'LinkedHashSet removes the duplicate "Java" while preserving insertion order, and StringBuilder formats the comma-separated output without creating intermediate String objects.',
    },
    realWorldApplications: [
      'Enterprise backend APIs using Spring Boot and microservices.',
      'Android application development and distributed data processing pipelines.',
      'University object-oriented programming courses and campus coding assessments.',
    ],
    commonMistakes: [
      'Comparing two Strings with == instead of str1.equals(str2).',
      'Concatenating Strings inside large loops with + instead of StringBuilder, causing Time Limit Exceeded.',
      'Mixing scanner.nextInt() followed directly by scanner.nextLine() without consuming the leftover newline.',
    ],
    faqs: [
      {
        question: 'What is the difference between HashSet and LinkedHashSet?',
        answer:
          'HashSet makes no ordering guarantees, whereas LinkedHashSet maintains the order in which elements were first inserted.',
      },
      {
        question: 'Why does Scanner.nextLine() sometimes skip input after nextInt()?',
        answer:
          'nextInt() reads only the digits and leaves the newline character in the buffer, so an extra nextLine() is needed to clear it.',
      },
    ],
    keyTakeaways: [
      'Use .equals() for String content comparison and StringBuilder inside loops.',
      'Pick HashMap/HashSet for O(1) average lookup and duplicate elimination.',
      'Watch Scanner newline handling during stdin/stdout lab evaluations.',
    ],
    relatedSlugs: [
      'object-oriented-programming-four-pillars',
      'python-data-structures-and-comprehensions',
      'time-complexity-and-sliding-window-dsa',
    ],
  },
  {
    slug: 'python-data-structures-and-comprehensions',
    title: 'Python Lists, Dictionaries, Sets, and Comprehensions Explained',
    category: 'Python Programming',
    subjectId: 'python-programming',
    readingTime: '7 min read',
    meaningAndIntro:
      'Python’s built-in container types—list, tuple, set, and dict—form the backbone of clean algorithmic problem solving and data engineering.',
    detailedExplanation:
      'Choosing between Python’s four core collections changes both code clarity and runtime speed. Checking membership (`x in items`) takes O(N) in a list because Python scans sequentially, whereas checking `x in seen` on a set or dict takes O(1) average time via hash tables. List and dictionary comprehensions let you express filtering and mapping transformations in a single readable line without sacrificing clarity.',
    importantConcepts: [
      {
        name: 'List vs. Tuple (Mutability)',
        description:
          'Lists are mutable dynamic arrays ([1, 2]); tuples are immutable fixed sequences ((1, 2)) that can serve as dictionary keys.',
      },
      {
        name: 'Dictionary Lookups & .get()',
        description:
          'dict.get(key, default) safely retrieves a value without raising KeyError when a key is absent.',
      },
      {
        name: 'Set Operations',
        description:
          'Sets store unique hashable items and support fast union (|), intersection (&), and difference (-).',
      },
      {
        name: 'Comprehensions',
        description:
          'Compact expressions like [x * x for x in nums if x % 2 == 0] combine iteration and conditional filtering.',
      },
    ],
    practicalExample:
      'Filtering passing scores with a comprehension and tallying grades with a dictionary.',
    codeExample: {
      language: 'python',
      code: `scores = [45, 78, 92, 61, 88, 39]
passed = [s for s in scores if s >= 60]

counts = {}
for s in scores:
    band = "Pass" if s >= 60 else "Needs Review"
    counts[band] = counts.get(band, 0) + 1

print("Passed:", passed)
print("Summary:", counts)`,
      sampleOutput: `Passed: [78, 92, 61, 88]
Summary: {'Needs Review': 2, 'Pass': 4}`,
      outputExplanation:
        'The list comprehension selects scores >= 60 in order, while counts.get(band, 0) initializes missing keys cleanly to count both bands in one pass.',
    },
    realWorldApplications: [
      'Backend automation, REST APIs (FastAPI/Django), and scripting.',
      'Data cleaning, statistical preprocessing, and machine learning pipelines.',
      'Rapid prototyping in algorithmic and AI examinations.',
    ],
    commonMistakes: [
      'Using a list instead of a set for repeated membership checks inside a loop, turning O(N) into O(N^2).',
      'Using a mutable default argument like def add_item(x, lst=[]): which shares state across calls.',
      'Shallow copying nested lists with b = a (alias) instead of copying explicitly when independent mutation is intended.',
    ],
    faqs: [
      {
        question: 'When is a tuple preferred over a list?',
        answer:
          'Use tuples for fixed-structure records like coordinates or when you need an immutable sequence to use as a dictionary key or set member.',
      },
      {
        question: 'Are Python dictionaries ordered?',
        answer:
          'Yes. Since Python 3.7+, standard dict preserves insertion order as part of the language specification.',
      },
    ],
    keyTakeaways: [
      'Use set/dict for O(1) membership lookups instead of scanning a list repeatedly.',
      'Use dict.get(key, default) to avoid KeyError during counting.',
      'Avoid mutable default arguments in function definitions.',
    ],
    relatedSlugs: [
      'machine-learning-train-test-evaluation',
      'time-complexity-and-sliding-window-dsa',
      'java-collections-and-oop-fundamentals',
    ],
  },
  {
    slug: 'time-complexity-and-sliding-window-dsa',
    title: 'Big-O Time Complexity and the Sliding Window Technique',
    category: 'Data Structures and Algorithms',
    subjectId: 'dsa',
    readingTime: '8 min read',
    meaningAndIntro:
      'Asymptotic Big-O notation measures how an algorithm’s runtime or memory grows with input size N, while the sliding window technique turns many quadratic O(N^2) array problems into linear O(N) solutions.',
    detailedExplanation:
      'A brute-force loop checking every subarray of length K recalculates overlapping sums repeatedly, taking O(N * K) steps. When N reaches 100,000, an O(N^2) approach executes ~10 billion operations and times out. By maintaining a running window sum and updating only the element entering on the right and the element leaving on the left, each array element is visited at most twice—achieving O(N) time and O(1) auxiliary space.',
    importantConcepts: [
      {
        name: 'Common Time Complexities',
        description:
          'O(1) constant < O(log N) binary search < O(N) linear scan < O(N log N) sorting < O(N^2) nested pairs.',
      },
      {
        name: 'Fixed-Size Sliding Window',
        description:
          'Maintain window size K: add arr[right], subtract arr[right - K], and update the best answer.',
      },
      {
        name: 'Variable-Size Sliding Window',
        description:
          'Expand right to satisfy a condition, then advance left while shrinking until the constraint holds again.',
      },
      {
        name: 'Auxiliary Space Complexity',
        description:
          'Counts extra memory allocated beyond the input (for example, O(1) for a rolling sum vs. O(N) for a prefix-sum array).',
      },
    ],
    practicalExample:
      'Finding the maximum average or sum across any K consecutive exam scores in linear time.',
    codeExample: {
      language: 'python',
      code: `def max_window_sum(arr, k):
    if k <= 0 or k > len(arr):
        return 0
    window_sum = sum(arr[:k])
    best = window_sum
    for right in range(k, len(arr)):
        window_sum += arr[right] - arr[right - k]
        if window_sum > best:
            best = window_sum
    return best

data = [2, 1, 5, 1, 3, 2]
print("Max subarray sum of size 3:", max_window_sum(data, 3))`,
      sampleOutput: `Max subarray sum of size 3: 9`,
      outputExplanation:
        'The first window [2, 1, 5] sums to 8. Shifting right gives [1, 5, 1]=7, [5, 1, 3]=9, and [1, 3, 2]=6, returning the peak 9 in a single pass.',
    },
    realWorldApplications: [
      'Network packet rate-limiting and moving-average metrics over time windows.',
      'Streaming analytics, log anomaly detection, and string pattern matching.',
      'DNA sequence motif scanning in bioinformatics.',
    ],
    commonMistakes: [
      'Recomputing sum(arr[left:right]) inside the loop, which silently reverts the runtime back to O(N * K).',
      'Applying variable-window shrinking on arrays with negative numbers when monotonicity is required (use prefix sums + hash map instead).',
      'Forgetting boundary checks when K > len(arr) or the array is empty.',
    ],
    faqs: [
      {
        question: 'When can I use sliding window instead of prefix sums?',
        answer:
          'Fixed-size windows work for any numbers; variable-size windows require a monotonic property (such as all non-negative values for subarray sum targets).',
      },
      {
        question: 'What input size N typically passes in 1 second in C++/Java/Python?',
        answer:
          'Roughly N <= 10^5–10^6 works well for O(N) or O(N log N), whereas O(N^2) generally passes only up to N <= 2,000–5,000.',
      },
    ],
    keyTakeaways: [
      'Always estimate operations against input constraints before coding.',
      'Reuse overlapping subarray state via sliding window to eliminate redundant inner loops.',
      'Use prefix sums + hashing whenever negative elements break window monotonicity.',
    ],
    relatedSlugs: [
      'cpp-stl-containers-and-references',
      'python-data-structures-and-comprehensions',
      'artificial-intelligence-search-algorithms',
    ],
  },
  {
    slug: 'sql-joins-and-database-normalization',
    title: 'SQL Joins and Database Normalization (1NF to BCNF) Made Clear',
    category: 'Database Management Systems',
    subjectId: 'dbms',
    readingTime: '8 min read',
    meaningAndIntro:
      'Relational databases store entities in separate normalized tables to prevent redundancy and update anomalies, then recombine related rows at query time using SQL JOIN operations.',
    detailedExplanation:
      'If student department names and advisor details were repeated in every exam submission row, updating one department detail would require editing thousands of rows—risking inconsistent data (an update anomaly). Normalization structures tables into clean relations linked by primary and foreign keys: 1NF enforces atomic values, 2NF removes partial dependencies on composite keys, 3NF removes transitive dependencies between non-key attributes, and BCNF requires every determinant to be a candidate key. SQL JOINs then reunite those normalized tables cleanly when reading data.',
    importantConcepts: [
      {
        name: 'INNER JOIN vs. LEFT JOIN',
        description:
          'INNER JOIN returns only rows matching in both tables; LEFT JOIN preserves every row from the left table and fills unmatched right columns with NULL.',
      },
      {
        name: 'First, Second, and Third Normal Forms',
        description:
          '1NF: atomic columns; 2NF: no partial dependency on composite key; 3NF: no non-key attribute determines another non-key attribute.',
      },
      {
        name: 'WHERE vs. HAVING',
        description:
          'WHERE filters individual rows before grouping; HAVING filters aggregated groups produced by GROUP BY.',
      },
      {
        name: 'Foreign Key Referential Integrity',
        description:
          'Ensures child records (e.g., exam responses) only reference valid parent records (e.g., students).',
      },
    ],
    practicalExample:
      'Joining students with exam responses to calculate average scores per department, including students with zero attempts via LEFT JOIN.',
    codeExample: {
      language: 'sql',
      code: `SELECT
    s.roll_number,
    s.full_name,
    COALESCE(COUNT(r.id), 0) AS exams_taken,
    ROUND(AVG(r.score), 2) AS avg_score
FROM students s
LEFT JOIN responses r ON r.roll_number = s.roll_number
WHERE s.department = 'CSE'
GROUP BY s.roll_number, s.full_name
ORDER BY avg_score DESC;`,
      sampleOutput: `roll_number | full_name   | exams_taken | avg_score
23251A0501  | ANANYA RAO  | 3           | 18.67
23251A0502  | KAVYA NAIR  | 0           | NULL`,
      outputExplanation:
        'LEFT JOIN retains Kavya even though she has zero rows in responses, while WHERE filters the CSE department before GROUP BY computes per-student counts and averages.',
    },
    realWorldApplications: [
      'University examination portals, banking ledgers, and e-commerce order systems.',
      'Reporting dashboards combining user profiles, transactions, and audit logs.',
      'Preventing duplicate or inconsistent master records across enterprise applications.',
    ],
    commonMistakes: [
      'Filtering the right-hand table inside WHERE instead of the ON clause during a LEFT JOIN, which accidentally turns it into an INNER JOIN.',
      'Selecting non-aggregated columns omitted from GROUP BY in strict SQL mode.',
      'Storing comma-separated lists inside a single column instead of creating a proper junction table (violating 1NF).',
    ],
    faqs: [
      {
        question: 'When is controlled denormalization acceptable?',
        answer:
          'Read-heavy analytics warehouses sometimes cache pre-joined or summary columns intentionally after validating write consistency.',
      },
      {
        question: 'What is the difference between 3NF and BCNF?',
        answer:
          'In 3NF a non-prime attribute cannot depend transitively on a candidate key; BCNF is stricter and requires the left-hand side of every non-trivial functional dependency to be a superkey.',
      },
    ],
    keyTakeaways: [
      'Normalize tables to eliminate insert, update, and delete anomalies.',
      'Use LEFT JOIN when unmatched primary rows must still appear in results.',
      'Apply row filters in WHERE and aggregate filters in HAVING.',
    ],
    relatedSlugs: [
      'modern-web-development-rest-and-spa',
      'os-process-scheduling-and-deadlocks',
      'python-data-structures-and-comprehensions',
    ],
  },
];
