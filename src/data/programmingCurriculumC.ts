export interface TopicLesson {
  id: string;
  title: string;
  summary: string;
  explanation: string;
  keyPoints: string[];
  code: string;
  output: string;
  pitfall: string;
}

export const C_TOPICS: TopicLesson[] = [
  {
    id: 'c-introduction',
    title: 'Introduction to C',
    summary: 'Program structure, preprocessor directives, compilation stages, and main() entry point.',
    explanation:
      'Every standalone C program begins executing inside main(). Header files included via #include expose declarations such as printf and scanf, while a compiler translates source code through preprocessing, compilation, assembly, and linking. Thinking of these as separate stages helps locate errors: missing declarations are usually compile-time issues, while missing definitions often appear during linking.',
    keyPoints: ['#include <stdio.h> provides standard I/O declarations', 'Statements terminate with semicolons', 'Returning 0 from main signals normal OS exit'],
    code: `#include <stdio.h>\nint main(void) {\n    printf("Welcome to C on GNITS Portal\\n");\n    return 0;\n}`,
    output: 'Welcome to C on GNITS Portal',
    pitfall: 'Omitting return 0 in older pre-C99 compilers leaves the process exit status indeterminate.',
  },
  {
    id: 'c-variables-types',
    title: 'Variables and Data Types',
    summary: 'Primitive types (int, float, double, char), format specifiers, signedness, and sizeof.',
    explanation:
      'C requires explicit static type declarations before variables are stored in memory. Exact sizes vary subtly by platform architecture, so sizeof(type) safely queries byte width at compile time. Match each printf format specifier to its argument type, and use size_t with %zu when printing a sizeof result.',
    keyPoints: ['Use %d for int, %.2f for float/double, %c for char, %zu for sizeof', 'Prefer double over float for numeric accuracy', 'const prevents accidental reassignment'],
    code: `#include <stdio.h>\nint main(void) {\n    int credits = 4;\n    double gpa = 9.25;\n    char grade = 'A';\n    printf("Grade=%c Credits=%d GPA=%.2f\\n", grade, credits, gpa);\n    return 0;\n}`,
    output: 'Grade=A Credits=4 GPA=9.25',
    pitfall: 'Reading an uninitialized local stack variable produces indeterminate garbage values.',
  },
  {
    id: 'c-operators',
    title: 'Operators',
    summary: 'Arithmetic, integer division, modulo, bitwise flags, relational, logical, and ternary operators.',
    explanation:
      'Dividing two integers (7 / 2) truncates toward zero in C, yielding 3 instead of 3.5. Cast one operand to double when floating-point precision is needed. Bitwise &, |, ^, <<, >> manipulate binary bitmasks directly. A cast must happen before division; assigning the already-truncated integer result to a double cannot restore the fraction.',
    keyPoints: ['Integer division discards fractional remainders', 'Short-circuit evaluation stops && and || early', 'Pre-increment ++i differs from post-increment i++ in expressions'],
    code: `#include <stdio.h>\nint main(void) {\n    int a = 7, b = 2;\n    printf("intDiv=%d realDiv=%.1f mask=%d\\n", a / b, (double)a / b, (5 & 3));\n    return 0;\n}`,
    output: 'intDiv=3 realDiv=3.5 mask=1',
    pitfall: 'Writing = (assignment) instead of == (equality) inside conditional expressions silently assigns values.',
  },
  {
    id: 'c-conditions',
    title: 'Conditions',
    summary: 'Branching with if, else if, else, nested guards, and switch-case dispatch tables.',
    explanation:
      'In C, zero evaluates to false while any non-zero integer evaluates to true. switch works cleanly for integral and char constants; remember explicit break statements to prevent unintended fall-through. Put the most important invalid or boundary cases in early guards so the remaining branches handle only valid states.',
    keyPoints: ['Always wrap multi-statement blocks in { } braces', 'Include a default case in switch statements', 'Break after every handled switch branch unless intentional'],
    code: `#include <stdio.h>\nint main(void) {\n    int marks = 84;\n    if (marks >= 75) printf("Distinction\\n");\n    else if (marks >= 60) printf("First Class\\n");\n    else printf("Pass\\n");\n    return 0;\n}`,
    output: 'Distinction',
    pitfall: 'Omitting break inside a switch case silently executes the statements of the following case.',
  },
  {
    id: 'c-loops',
    title: 'Loops',
    summary: 'for, while, and do-while iteration along with break and continue flow control.',
    explanation:
      'Use for loops when bounds are known upfront, while when terminating on a dynamic condition, and do-while when the body must execute at least once (such as menu validation). Before running a loop, identify its initialization, continuation condition, and progress update; if progress is missing, the loop may never terminate.',
    keyPoints: ['break terminates the innermost loop immediately', 'continue skips to the next iteration condition check', 'Check boundary <= vs < carefully'],
    code: `#include <stdio.h>\nint main(void) {\n    int sum = 0;\n    for (int i = 1; i <= 5; i++) {\n        if (i == 3) continue;\n        sum += i;\n    }\n    printf("Sum skipping 3 = %d\\n", sum);\n    return 0;\n}`,
    output: 'Sum skipping 3 = 12',
    pitfall: 'Putting a trailing semicolon right after for (...) creates an accidental empty loop body.',
  },
  {
    id: 'c-functions',
    title: 'Functions',
    summary: 'Function prototypes, call-by-value semantics, recursion, and stack frames.',
    explanation:
      'Declaring prototypes before main lets the compiler verify parameter counts and return types. Recursion pushes a fresh activation frame onto the stack until hitting a base case. Trace a small input by hand to confirm that every recursive call moves closer to that base case and that returned values combine correctly.',
    keyPoints: ['Arguments are copied by value unless pointers are passed', 'Every recursive function needs a guaranteed base case', 'Separate static helpers stay local to a single translation unit'],
    code: `#include <stdio.h>\nint factorial(int n) {\n    return (n <= 1) ? 1 : n * factorial(n - 1);\n}\nint main(void) {\n    printf("5! = %d\\n", factorial(5));\n    return 0;\n}`,
    output: '5! = 120',
    pitfall: 'Missing base cases cause infinite recursion until stack memory overflows.',
  },
  {
    id: 'c-arrays',
    title: 'Arrays',
    summary: 'Contiguous fixed-size storage, zero-based indexing, 2D matrices, and array decay.',
    explanation:
      'C arrays store homogeneous elements back-to-back in RAM without storing their own length metadata, so helper functions receive both the array pointer and explicit element count n. Treat the pair (pointer, length) as one logical input and keep every loop index within 0 through n - 1.',
    keyPoints: ['Valid indices span 0 to n - 1', 'sizeof(arr)/sizeof(arr[0]) works only in the declaring scope, not inside helper parameters', '2D arrays lie in row-major order'],
    code: `#include <stdio.h>\nint maxVal(const int arr[], int n) {\n    int m = arr[0];\n    for (int i = 1; i < n; i++) if (arr[i] > m) m = arr[i];\n    return m;\n}\nint main(void) {\n    int a[] = {12, 45, 29, 38};\n    printf("Max = %d\\n", maxVal(a, 4));\n    return 0;\n}`,
    output: 'Max = 45',
    pitfall: 'Indexing arr[n] triggers an out-of-bounds read/write because indices stop at n - 1.',
  },
  {
    id: 'c-strings',
    title: 'Strings',
    summary: 'Null-terminated char arrays, strlen, strcpy, strcmp, and safe bounded functions.',
    explanation:
      'C represents strings as contiguous char buffers terminated by "\\0". Standard <string.h> functions scan sequentially until hitting that null byte, so destination buffers must always remain large enough. A buffer for N visible characters needs at least N + 1 bytes, and bounded input such as fgets helps preserve space for the terminator.',
    keyPoints: ['Reserve length + 1 bytes for the trailing \\0 character', 'Compare strings using strcmp(a, b) == 0', 'Prefer snprintf / fgets over unsafe gets / sprintf'],
    code: `#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char lang[] = "GNITS";\n    printf("Len=%zu Match=%d\\n", strlen(lang), strcmp(lang, "GNITS") == 0);\n    return 0;\n}`,
    output: 'Len=5 Match=1',
    pitfall: 'Calling strcat or strcpy into an undersized destination array corrupts adjacent stack memory.',
  },
  {
    id: 'c-pointers',
    title: 'Pointers',
    summary: 'Address-of (&), dereference (*), pointer arithmetic, double pointers, and const pointers.',
    explanation:
      'Pointers hold memory addresses directly. Dereferencing allows mutating caller arguments inside functions and walking contiguous buffers efficiently without extra copying. The type controls how far p + 1 advances, so pointer arithmetic counts elements rather than raw bytes; only move within the same allocated object.',
    keyPoints: ['Initialize unused pointers to NULL', 'p + 1 moves forward by sizeof(*p) bytes', 'const int *p forbids modifying the target value through p'],
    code: `#include <stdio.h>\nvoid addTen(int *p) { *p += 10; }\nint main(void) {\n    int score = 75;\n    addTen(&score);\n    printf("Updated = %d\\n", score);\n    return 0;\n}`,
    output: 'Updated = 85',
    pitfall: 'Returning a pointer to a local automatic variable produces a dangling pointer.',
  },
  {
    id: 'c-structures',
    title: 'Structures',
    summary: 'Composite data records (struct), typedef aliases, struct pointers (->), and arrays of structs.',
    explanation:
      'Structures group related fields of different types under one logical record. Pass large structures to functions via const pointers using the -> member operator. A structure makes related values travel together, while const communicates that a display or calculation helper will not modify the original record.',
    keyPoints: ['Use . on struct values and -> on struct pointers', 'Compiler padding may insert alignment bytes between fields', 'typedef simplifies verbose struct declarations'],
    code: `#include <stdio.h>\ntypedef struct { int roll; double cgpa; } Student;\nvoid show(const Student *s) { printf("Roll %d: %.2f\\n", s->roll, s->cgpa); }\nint main(void) {\n    Student s = {101, 8.95};\n    show(&s);\n    return 0;\n}`,
    output: 'Roll 101: 8.95',
    pitfall: 'Expecting sizeof(struct) to strictly equal the sum of member sizes overlooks alignment padding.',
  },
  {
    id: 'c-dynamic-memory',
    title: 'Dynamic Memory Allocation',
    summary: 'Heap allocation via malloc, calloc, realloc, failure guards, and deterministic free.',
    explanation:
      'Heap allocation sizes buffers dynamically at runtime when array dimensions are unknown until user input arrives. Always check returned pointers for NULL and pair every allocation with free(). Keep a clear ownership rule—each successful allocation should have one responsible cleanup path, including early-return error paths.',
    keyPoints: ['malloc returns uninitialized memory; calloc zeroes memory', 'realloc resizes existing heap blocks safely via a temporary pointer', 'Double free() corrupts heap allocator metadata'],
    code: `#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int *arr = (int *)calloc(3, sizeof(int));\n    if (!arr) return 1;\n    arr[1] = 25;\n    printf("%d %d %d\\n", arr[0], arr[1], arr[2]);\n    free(arr);\n    return 0;\n}`,
    output: '0 25 0',
    pitfall: 'Assigning ptr = realloc(ptr, newSize) directly leaks the old block if realloc fails and returns NULL.',
  },
  {
    id: 'c-file-handling',
    title: 'File Handling',
    summary: 'FILE* streams, modes (r, w, a, rb), fprintf/fscanf/fgets, EOF handling, and fclose.',
    explanation:
      'C file I/O operates on buffered FILE* handles opened by fopen(). Always verify fopen() did not return NULL before reading or writing, and flush streams cleanly with fclose(). Choose a mode that matches the task (read, overwrite, append, or binary), then check both the open result and the result of each operation.',
    keyPoints: ['Check if (fp == NULL) immediately after fopen', 'Use fgets for bounded line-by-line reading', 'Always call fclose(fp) to flush buffers and release OS file descriptors'],
    code: `#include <stdio.h>\nint main(void) {\n    FILE *fp = fopen("sample_note.txt", "w");\n    if (fp != NULL) {\n        fprintf(fp, "Exam Lab OK\\n");\n        fclose(fp);\n        printf("File written successfully\\n");\n    }\n    return 0;\n}`,
    output: 'File written successfully',
    pitfall: 'Writing while (!feof(fp)) executes an extra loop iteration on the final read error—loop on fgets(...) != NULL instead.',
  },
];

export const CPP_TOPICS: TopicLesson[] = [
  {
    id: 'cpp-fundamentals',
    title: 'C++ Fundamentals',
    summary: 'Namespaces, iostream, auto type deduction, references, and modern C++ compilation.',
    explanation:
      'C++ builds directly atop C while adding type-safe streams (cin/cout), references, strings, and standard containers. Using std:: prefix or scoped using declarations prevents global name collisions. Start with standard library types for text and collections so ownership and bounds are easier to manage than with raw buffers.',
    keyPoints: ['Prefer std::string over raw char* arrays', 'References (&) alias existing variables without nullability', 'auto deduces complex iterator types cleanly'],
    code: `#include <iostream>\n#include <string>\nusing namespace std;\nint main() {\n    string portal = "GNITS Portal";\n    cout << "Ready: " << portal << "\\n";\n    return 0;\n}`,
    output: 'Ready: GNITS Portal',
    pitfall: 'Calling std::endl inside tight output loops flushes buffers every line and hurts runtime speed; use "\\n" instead.',
  },
  {
    id: 'cpp-functions',
    title: 'Functions',
    summary: 'Pass-by-reference, const references, function overloading, inline helpers, and lambdas.',
    explanation:
      'C++ allows multiple functions with identical names when parameter lists differ (overloading) and allows passing objects by const T& so big containers do not copy. Use a value parameter for small independent values, a const reference for large read-only objects, and a non-const reference only when the function must update the caller’s object.',
    keyPoints: ['Use const T& for read-only heavy objects', 'Use T& when a function needs to mutate caller arguments', 'Lambdas ([](int a, int b) { ... }) power concise custom sorting'],
    code: `#include <iostream>\nusing namespace std;\nint area(int s) { return s * s; }\nint area(int l, int w) { return l * w; }\nint main() {\n    cout << area(5) << " " << area(4, 6) << "\\n";\n    return 0;\n}`,
    output: '25 24',
    pitfall: 'Overloading differing only by return type triggers a compilation ambiguity error.',
  },
  {
    id: 'cpp-classes-objects',
    title: 'Classes and Objects',
    summary: 'Encapsulation with private/public members, member functions, and this pointer.',
    explanation:
      'A class bundles data members and member functions while controlling access via private, protected, and public sections. Struct defaults members to public; class defaults to private. Keep state private when callers must preserve an invariant, and expose operations that make valid changes rather than allowing arbitrary edits.',
    keyPoints: ['Expose validated getters/setters or invariant-preserving methods', 'Mark read-only methods const', 'this points to the current object instance'],
    code: `#include <iostream>\nusing namespace std;\nclass Counter {\n    int val = 0;\npublic:\n    void inc() { val++; }\n    int get() const { return val; }\n};\nint main() {\n    Counter c; c.inc(); c.inc();\n    cout << "Count = " << c.get() << "\\n";\n    return 0;\n}`,
    output: 'Count = 2',
    pitfall: 'Forgetting the trailing semicolon after a class closing brace causes confusing compiler diagnostics.',
  },
  {
    id: 'cpp-constructors',
    title: 'Constructors',
    summary: 'Default, parameterized, member initializer lists, copy constructors, and destructors.',
    explanation:
      'Constructors run automatically upon object creation; member initializer lists initialize members directly without redundant default-construct + assign steps, while destructors (~Class) release resources on scope exit (RAII). This gives an object a predictable lifetime: acquire its resource when it is created and release that resource automatically when it leaves scope.',
    keyPoints: ['Use member initializer lists for const and reference fields', 'Rule of Zero: prefer vector/string/unique_ptr over raw new/delete', 'Mark single-argument constructors explicit to prevent accidental conversions'],
    code: `#include <iostream>\n#include <string>\nusing namespace std;\nclass Exam {\n    string subject;\n    int mins;\npublic:\n    Exam(string s, int m) : subject(move(s)), mins(m) {}\n    void print() const { cout << subject << " (" << mins << "m)\\n"; }\n};\nint main() { Exam e("DSA", 60); e.print(); return 0; }`,
    output: 'DSA (60m)',
    pitfall: 'Members initialize in declaration order inside the class, not the order written in the initializer list.',
  },
  {
    id: 'cpp-inheritance',
    title: 'Inheritance',
    summary: 'Base and derived classes, protected access, and constructor chaining.',
    explanation:
      'Inheritance expresses "is-a" specialization from a base class to derived subclasses. Derived constructors invoke base constructors cleanly inside their initializer list. Use it when every derived object can safely substitute for the base; if the relationship is only code reuse, a member object is usually clearer.',
    keyPoints: ['public inheritance preserves base interface', 'protected allows derived access while blocking external callers', 'Avoid multi-class ambiguity via clean hierarchy design'],
    code: `#include <iostream>\nusing namespace std;\nclass Person { public: string name; Person(string n) : name(n) {} };\nclass Student : public Person { public: int year; Student(string n, int y) : Person(n), year(y) {} };\nint main() { Student s("Ananya", 3); cout << s.name << " Y" << s.year << "\\n"; }`,
    output: 'Ananya Y3',
    pitfall: 'Using default private inheritance (class Derived : Base) hides public base methods externally.',
  },
  {
    id: 'cpp-polymorphism',
    title: 'Polymorphism',
    summary: 'Virtual functions, override specifier, pure virtual abstract classes, and dynamic dispatch.',
    explanation:
      'Marking a base method virtual instructs C++ to dispatch calls at runtime using the actual derived object via its vtable rather than static pointer type. A virtual destructor is essential when objects may be deleted through a base pointer, ensuring the derived object is cleaned up too.',
    keyPoints: ['Always write override on overridden methods so the compiler verifies signatures', 'Pure virtual (= 0) defines an abstract interface class', 'Polymorphic base classes need a virtual destructor'],
    code: `#include <iostream>\nusing namespace std;\nclass Shape { public: virtual int sides() const = 0; virtual ~Shape() = default; };\nclass Triangle : public Shape { public: int sides() const override { return 3; } };\nint main() { Shape *p = new Triangle(); cout << p->sides() << "\\n"; delete p; }`,
    output: '3',
    pitfall: 'Passing derived objects by value to a Base parameter performs object slicing, dropping derived state and behavior.',
  },
  {
    id: 'cpp-templates',
    title: 'Templates',
    summary: 'Generic type-safe functions and class containers instantiated at compile time.',
    explanation:
      'Templates write algorithms and data structures parameterized over generic types T without runtime boxing overhead or duplicated type overloads. The compiler checks the operations used by the template for each concrete type, so a clear type contract makes generic code easier to reuse and its diagnostics easier to read.',
    keyPoints: ['template <typename T> generates specialized machine code per used type', 'STL containers rely completely on templates', 'Compile errors inside templates catch mismatches early'],
    code: `#include <iostream>\nusing namespace std;\ntemplate <typename T>\nT clampMax(T a, T b) { return (a > b) ? a : b; }\nint main() { cout << clampMax(10, 25) << " " << clampMax(3.5, 2.1) << "\\n"; }`,
    output: '25 3.5',
    pitfall: 'Splitting template definitions across .h and .cpp files without explicit instantiation causes linker errors.',
  },
  {
    id: 'cpp-exceptions',
    title: 'Exception Handling',
    summary: 'try, throw, catch by const reference, and standard std::exception hierarchy.',
    explanation:
      'Exceptions separate error-handling paths from main control flow while automatically unwinding stack frames and running destructors on RAII objects. Catch an error only where the program can recover, add useful context, or report it; otherwise let it reach a layer that can make that decision.',
    keyPoints: ['Throw by value, catch by const reference (const exception& e)', 'Specific derived catch blocks must precede general catch(...)', 'std::invalid_argument and std::runtime_error live in <stdexcept>'],
    code: `#include <iostream>\n#include <stdexcept>\nusing namespace std;\nint divide(int a, int b) {\n    if (b == 0) throw invalid_argument("Division by zero");\n    return a / b;\n}\nint main() {\n    try { cout << divide(10, 0); }\n    catch (const exception &e) { cout << "Caught: " << e.what() << "\\n"; }\n}`,
    output: 'Caught: Division by zero',
    pitfall: 'Allowing exceptions to escape a destructor during active stack unwinding terminates the program.',
  },
  {
    id: 'cpp-stl',
    title: 'STL Overview',
    summary: 'Containers, Iterators, Functors, and Algorithms uniting generic C++ productivity.',
    explanation:
      'The Standard Template Library separates data storage (containers) from traversal handles (iterators) and generic operations (<algorithm>), allowing one sort() or find() function to operate across multiple containers. Standard algorithms accept half-open iterator ranges, so begin is included and end marks the position just after the final element.',
    keyPoints: ['Begin/end ranges are half-open [begin, end)', 'Sequence containers: vector, deque, list', 'Associative containers: map, set, unordered_map, unordered_set'],
    code: `#include <iostream>\n#include <vector>\n#include <numeric>\nusing namespace std;\nint main() {\n    vector<int> v = {10, 20, 30};\n    cout << "Sum = " << accumulate(v.begin(), v.end(), 0) << "\\n";\n}`,
    output: 'Sum = 60',
    pitfall: 'Invalidating vector iterators by calling push_back() during an active iterator loop.',
  },
  {
    id: 'cpp-vectors',
    title: 'Vectors',
    summary: 'Dynamic contiguous arrays with amortized O(1) push_back, capacity control, and random access.',
    explanation:
      'std::vector automatically doubles capacity as elements grow while keeping elements contiguous for cache locality and O(1) indexing. Its size is the number of live elements and its capacity is reserved storage; reserve can reduce reallocations, but it does not create elements to index.',
    keyPoints: ['Call reserve(n) when size is known upfront to avoid reallocations', 'v.size() returns unsigned size_t', 'empalce_back / push_back append in amortized O(1)'],
    code: `#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n    vector<int> v = {2, 4};\n    v.push_back(6);\n    cout << "Size=" << v.size() << " Last=" << v.back() << "\\n";\n}`,
    output: 'Size=3 Last=6',
    pitfall: 'Subtracting v.size() - 1 when v is empty underflows unsigned size_t to a huge positive value!',
  },
  {
    id: 'cpp-maps',
    title: 'Maps',
    summary: 'Ordered std::map (O(log N) balanced RB-tree) vs. hash-based std::unordered_map (O(1) avg).',
    explanation:
      'Maps associate unique keys to values cleanly. std::map maintains sorted keys; unordered_map hashes keys for rapid average-case lookups. Choose map when ordered traversal or predictable logarithmic operations matter, and unordered_map when fast average lookup matters more than ordering.',
    keyPoints: ['Check existence via count() or find() before indexing m[k] if unwanted zero inserts matter', 'Iterate cleanly using for (const auto& [k, v] : mp)', 'Pairs work directly inside map keys; unordered_map needs custom hash for pairs'],
    code: `#include <iostream>\n#include <unordered_map>\nusing namespace std;\nint main() {\n    unordered_map<string, int> scores = {{"C", 90}, {"CPP", 95}};\n    cout << "CPP=" << scores.at("CPP") << " hasJava=" << scores.count("Java") << "\\n";\n}`,
    output: 'CPP=95 hasJava=0',
    pitfall: 'Calling scores.at("missing") throws std::out_of_range whereas scores["missing"] inserts a default entry.',
  },
  {
    id: 'cpp-sets',
    title: 'Sets',
    summary: 'Unique sorted keys in std::set vs. hash-based deduplication in std::unordered_set.',
    explanation:
      'Sets store unique values automatically, enabling instant deduplication, sorted predecessor/successor lookups (lower_bound), and fast membership checks. Use an ordered set when range queries or sorted output are useful; use an unordered set when the only requirement is average-case membership testing.',
    keyPoints: ['Duplicates passed to insert() are ignored cleanly', 'Use multiset when duplicate sorted keys are needed', 's.lower_bound(x) runs in O(log N) on std::set'],
    code: `#include <iostream>\n#include <set>\nusing namespace std;\nint main() {\n    set<int> s = {5, 1, 5, 3};\n    for (int x : s) cout << x << " ";\n    cout << "\\n";\n}`,
    output: '1 3 5',
    pitfall: 'Calling std::lower_bound(s.begin(), s.end(), x) as a free algorithm on std::set runs in O(N); always prefer member method s.lower_bound(x)!',
  },
  {
    id: 'cpp-algorithms',
    title: 'STL Algorithms',
    summary: 'sort, reverse, binary_search, lower_bound, upper_bound, min_element, and custom comparators.',
    explanation:
      'Algorithms in <algorithm> save coding exam time and eliminate subtle off-by-one sorting or search bugs. Check each algorithm’s precondition—especially that binary search operations receive a sorted range—and ensure custom comparators define a consistent strict ordering.',
    keyPoints: ['std::sort guarantees O(N log N) worst-case (Introsort)', 'Comparators must satisfy strict weak ordering (a < b, never a <= b)', 'binary_search assumes range is already sorted'],
    code: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main() {\n    vector<int> a = {9, 3, 7, 1};\n    sort(a.begin(), a.end());\n    cout << binary_search(a.begin(), a.end(), 7) << " idx=" << (lower_bound(a.begin(), a.end(), 7) - a.begin()) << "\\n";\n}`,
    output: '1 idx=2',
    pitfall: 'Returning true for equal elements in a custom sort comparator (using <=) causes undefined behavior or crashes.',
  },
];
