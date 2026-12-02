/**
 * backend/data/contentPacks/packProgrammingAndDSA.js
 * Reviewed B.Tech-grade educational modules, worked code examples, diagrams,
 * MCQs, 2M/5M/10M questions, interview Q&As, and Judge0 coding challenges
 * for Programming & Data Structures core subjects.
 */
'use strict';

module.exports = [
  {
    batch: 'batch-1-programming-dsa',
    subjectSlug: 'programming-for-problem-solving',
    unitNumber: 1,
    topicMatch: 'Introduction to C Language',
    difficulty: 'Beginner',
    content: {
      introduction:
        'C is a procedural, statically typed systems programming language created by Dennis Ritchie at Bell Labs. Mastering C types, storage sizes, operator precedence, associativity, and implicit type conversions prevents subtle overflow and undefined-behavior bugs across all systems courses.',
      learningObjectives: [
        'Explain the structure of a C program from preprocessor directives to main() exit status',
        'Differentiate primitive data types, signed/unsigned modifiers, and platform memory widths',
        'Apply operator precedence and associativity rules to evaluate complex C expressions unambiguously',
        'Trace implicit arithmetic promotions and explicit type casting without precision loss',
      ],
      prerequisites: ['Basic binary/hexadecimal number systems', 'Algorithm flowchart logic'],
      detailedExplanation:
        'Every C program begins execution at int main(void) after header inclusion (#include <stdio.h>). Variables bind named memory regions with strict compile-time types: char (1 byte), int (typically 4 bytes), float (4 bytes, IEEE-754 single), and double (8 bytes).\n\nIntermediate Depth — Precedence vs Associativity & Evaluation Order: Operator precedence decides which operator binds tighter (e.g., * and / bind tighter than + and -; relational < binds tighter than equality ==). When two operators share the same precedence level, associativity decides grouping: binary arithmetic associates left-to-right, whereas unary (++x, !x, sizeof) and assignment (=, +=) associate right-to-left. Crucially, operator precedence does NOT fix operand evaluation order in sub-expressions with unsequenced side effects like a[i] = i++, which yields undefined behavior under C11/C17.\n\nAdvanced Depth — Usual Arithmetic Conversions & Undefined Behavior: When an expression mixes signed and unsigned integers (for example -1 < 1U), standard C integer promotion converts -1 to UINT_MAX (4294967295U), making the comparison surprisingly false! Similarly, signed integer overflow triggers undefined behavior allowing aggressive compiler dead-code elimination, while unsigned arithmetic wraps modulo 2^W.',
      importantDefinitions: [
        { term: 'Identifier', definition: 'User-defined name matching [A-Za-z_][A-Za-z0-9_]* that cannot collide with reserved C keywords.' },
        { term: 'Sequence Point / Sequenced-Before', definition: 'Execution boundary (such as ;, &&, ||, ?: or comma operator) where all prior value computations and side effects complete.' },
        { term: 'Type Casting', definition: 'Explicit conversion (type)expr that overrides implicit usual arithmetic conversions.' },
      ],
      keyConcepts: [
        'Format specifiers (%d, %u, %ld, %f, %.2lf, %c) must match promoted argument types in printf/scanf',
        'Integer division 7 / 2 evaluates to 3; cast at least one operand ((double)7 / 2) for 3.5',
        'Short-circuit evaluation guarantees in a && b and a || b skip evaluating b when outcome is already known',
      ],
      stepByStepExplanation:
        '1. Identify every operator in the expression (e.g., int r = 5 + 3 * 2 > 10 && 4 == 4).\n2. Group highest-precedence multiplicative ops first: 3 * 2 = 6.\n3. Evaluate additive ops: 5 + 6 = 11.\n4. Evaluate relational comparison: 11 > 10 yields 1.\n5. Evaluate equality: 4 == 4 yields 1.\n6. Evaluate short-circuit logical AND: 1 && 1 yields 1.\n7. Right-to-left assignment binds r = 1.',
      diagramSpecs: [
        {
          title: 'C Compilation & Execution Pipeline',
          type: 'ascii',
          caption: 'From .c source file through preprocessing, compilation, assembly, linking, and ELF binary execution',
          source:
            '[main.c] --(cpp Preprocessor)--> [main.i]\n' +
            '         --(cc1 Compiler)------> [main.s (Assembly)]\n' +
            '         --(as Assembler)------> [main.o (Object)]\n' +
            '         --(ld Linker + libc)--> [a.out (Executable)]',
        },
      ],
      realWorldApplications: [
        'Embedded firmware register manipulation using bitwise masks (&, |, ^, <<, >>)',
        'OS kernel memory allocators and device drivers requiring deterministic layout',
      ],
      commonMistakes: [
        'Forgetting the address-of operator & in scanf("%d", x) causing segmentation fault',
        'Using = instead of == inside if (x = 0) which assigns 0 and always skips the branch',
        'Comparing signed int negative values directly with unsigned sizeof() return values',
      ],
      importantPoints: [
        'Assignment expression x = 5 evaluates to the assigned value 5',
        'sizeof evaluates at compile time for static types without executing its operand',
        'Division or modulo by zero produces undefined behavior at runtime',
      ],
      revisionNotes:
        'Unary ops (R->L) > Multiplicative > Additive > Shift > Relational > Equality > Bitwise & > ^ > | > Logical && > || > Ternary (R->L) > Assignment (R->L) > Comma.',
      summary:
        'Understanding C data widths, implicit promotions, and exact operator precedence prevents subtle runtime errors and forms the foundation for pointers, structs, and systems courses.',
    },
    examples: [
      {
        exampleType: 'code',
        title: 'Mixed Type Promotion & Bitwise Flags in C',
        problemStatement: 'Demonstrate integer division vs floating cast and extract parity bit using bitwise AND.',
        codeLanguage: 'c',
        codeSnippet:
          '#include <stdio.h>\n' +
          'int main(void) {\n' +
          '    int a = 7, b = 2;\n' +
          '    double exact = (double)a / b;\n' +
          '    int isOdd = (a & 1);\n' +
          '    printf("int_div=%d exact=%.2f isOdd=%d\\n", a / b, exact, isOdd);\n' +
          '    return 0;\n' +
          '}',
        expectedOutput: 'int_div=3 exact=3.50 isOdd=1',
        codeExplanation:
          'Casting a to (double) before division promotes b to double as well, yielding 3.50. Bitwise AND with 1 masks the least-significant bit in O(1) CPU instructions.',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'What is printed by `printf("%d", 10 + 20 / 5 * 2);` in C?',
        explanation: 'Both / and * have equal precedence higher than + and associate left-to-right: 20/5 = 4, 4*2 = 8, 10+8 = 18.',
        options: [
          { text: '12', isCorrect: false },
          { text: '18', isCorrect: true },
          { text: '6', isCorrect: false },
          { text: '15', isCorrect: false },
        ],
      },
      {
        questionType: 'mcq',
        difficulty: 'Medium',
        marks: 1,
        questionText: 'If `int x = 5;`, what is the value of `y` after `int y = (x++ > 5) && (++x > 5);` and what is final `x`?',
        explanation: 'Postfix x++ returns 5 (5 > 5 is false = 0). Because && short-circuits on false LHS, (++x > 5) never executes, so y = 0 and x = 6.',
        options: [
          { text: 'y = 1, x = 7', isCorrect: false },
          { text: 'y = 0, x = 6', isCorrect: true },
          { text: 'y = 0, x = 7', isCorrect: false },
          { text: 'y = 1, x = 6', isCorrect: false },
        ],
      },
      {
        questionType: 'short_answer',
        difficulty: 'Easy',
        marks: 2,
        questionText: 'Differentiate between implicit type conversion and explicit type casting in C with one example each.',
        modelAnswer:
          'Implicit conversion (type promotion) is performed automatically by the compiler when operands of different types appear in an expression (e.g., 5 + 2.5 promotes 5 to 5.0 double). Explicit type casting forces conversion using (target_type)expr (e.g., (float)7 / 2 forces floating-point division yielding 3.5 instead of 3).',
      },
      {
        questionType: 'long_answer',
        difficulty: 'Medium',
        marks: 5,
        questionText: 'Explain operator precedence and associativity in C and evaluate `int k = 4 + 12 / 3 - 2 * 5 % 3 == 0;` step by step.',
        modelAnswer:
          'Operator precedence establishes priority across operator groups, while associativity (L->R or R->L) resolves ties within the same group.\n1. Multiplicative group (*, /, % are L->R): 12 / 3 = 4; 2 * 5 = 10; 10 % 3 = 1.\n2. Additive group (+, - are L->R): 4 + 4 - 1 = 7.\n3. Equality (==): 7 == 0 evaluates to 0.\n4. Assignment (=): k receives 0.',
      },
      {
        questionType: 'interview',
        difficulty: 'Medium',
        marks: 2,
        questionText: 'Why does `-1 < 1U` evaluate to false (0) in standard C?',
        modelAnswer:
          'Under C usual arithmetic conversions, comparing signed int and unsigned int promotes the signed operand (-1) to unsigned int (UINT_MAX = 2^32 - 1 on 32-bit platforms), which is greater than 1U.',
      },
    ],
    codingProblems: [
      {
        slug: 'c-sum-and-parity-check',
        title: 'Sum of Digits and Bitwise Parity Check',
        difficulty: 'Easy',
        executionEngine: 'judge0',
        problemDescription:
          'Given a positive integer N, print its sum of digits followed by a space and "EVEN" or "ODD" computed using a bitwise operator.',
        inputFormat: 'A single integer N (1 <= N <= 10^9).',
        outputFormat: 'Two space-separated tokens: <digit_sum> <EVEN|ODD>.',
        constraintsText: '1 <= N <= 1,000,000,000; Time limit 1s.',
        sampleInput: '1234',
        sampleOutput: '10 EVEN',
        exampleExplanation: 'Sum of digits 1+2+3+4 = 10, and 1234 & 1 == 0 so it is EVEN.',
        supportedLanguages: ['c', 'cpp', 'python', 'java'],
        starterCode: {
          c: '#include <stdio.h>\nint main(void) {\n    long long n;\n    if (scanf("%lld", &n) != 1) return 0;\n    // TODO: compute digit sum and parity\n    return 0;\n}',
          python: 'n = int(input().strip())\n# TODO: print digit sum and EVEN/ODD\n',
        },
        testCases: [
          { isHidden: false, input: '1234', expected: '10 EVEN' },
          { isHidden: true, input: '999', expected: '27 ODD' },
          { isHidden: true, input: '1', expected: '1 ODD' },
        ],
      },
    ],
  },

  {
    batch: 'batch-1-programming-dsa',
    subjectSlug: 'programming-for-problem-solving',
    unitNumber: 3,
    topicMatch: 'Pointers',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Pointers store virtual memory addresses rather than raw data values. In C, pointers connect arrays, dynamic heap allocation, pass-by-reference function interfaces, and self-referential linked data structures.',
      learningObjectives: [
        'Declare, dereference, and compare typed pointers, void*, and double pointers (T**)',
        'Compute pointer arithmetic offsets scaled by sizeof(*ptr)',
        'Manage heap memory safely with malloc, calloc, realloc, and free without leaks or dangling pointers',
      ],
      prerequisites: ['C arrays and functions', 'Hexadecimal memory addressing basics'],
      detailedExplanation:
        'A pointer declaration int *p reserves space (4 bytes on 32-bit, 8 bytes on 64-bit) to hold the address of an int. Applying & produces an object address; unary * dereferences that address.\n\nIntermediate Depth — Arrays & Pointer Arithmetic: Adding integer k to ptr moves by k * sizeof(*ptr) bytes, not k raw bytes! In most expressions, an array name arr decays into &arr[0] (a pointer to its first element). That is why arr[i] is defined identically as *(arr + i).\n\nAdvanced Depth — Dynamic Allocation & Pitfalls: Stack frames vanish on function return, so variable-lifetime buffers require heap allocation via malloc(n * sizeof(T)) or zero-initialized calloc(n, sizeof(T)). Every allocation must be checked for NULL, matched with one free(ptr), and immediately set ptr = NULL to avoid dangling dereferences and double-free corruption.',
      importantDefinitions: [
        { term: 'NULL Pointer', definition: 'Sentinel address constant indicating a pointer refers to no valid object.' },
        { term: 'Dangling Pointer', definition: 'Pointer continuing to hold the address of freed heap memory or an expired local variable.' },
        { term: 'void * (Generic Pointer)', definition: 'Typeless address holder that must be cast back to a concrete pointer type before dereferencing.' },
      ],
      keyConcepts: [
        'Pointer arithmetic is forbidden on void* in strict ISO C (must cast first)',
        'sizeof(arr) returns total array bytes inside scope of declaration, whereas sizeof(param) inside a function receiving int arr[] returns pointer size (8 bytes on x86_64)',
        'malloc leaves heap bytes uninitialized; calloc zero-initializes',
      ],
      stepByStepExplanation:
        '1. Allocate array dynamically: int *a = malloc(n * sizeof(int));\n2. Guard allocation failure: if (!a) return 1;\n3. Access element i using pointer arithmetic *(a + i) or a[i].\n4. Grow array with realloc using a temporary pointer so original block is not lost if NULL returns.\n5. Release memory via free(a); a = NULL;',
      diagramSpecs: [
        {
          title: 'Pointer & Heap Memory Layout',
          type: 'ascii',
          caption: 'Stack pointer holding address of dynamically allocated heap buffer',
          source:
            'Stack Frame                Heap Segment\n' +
            '+--------------+          +----+----+----+\n' +
            '| p: 0x2000    | -------->| 10 | 20 | 30 |\n' +
            '+--------------+          +----+----+----+\n' +
            '                          0x2000 +4  +8 (int=4B)',
        },
      ],
      realWorldApplications: [
        'Dynamic buffers for network packet parsing and file streams',
        'Implementing linked lists, hash tables, and OS page tables',
      ],
      commonMistakes: [
        'Returning the address of a local stack array from a function (dangling pointer)',
        'Computing number of elements via sizeof(ptr)/sizeof(ptr[0]) on a pointer parameter',
        'Forgetting free() inside early error-return paths (memory leak)',
      ],
      importantPoints: [
        'Always pair every malloc/calloc with exactly one free',
        'Set pointers to NULL after freeing',
        'Subtracting two pointers into the same array yields ptrdiff_t element count',
      ],
      revisionNotes:
        'p + k advances k * sizeof(*p) bytes. Always check NULL after malloc/realloc; assign to temp pointer when calling realloc.',
      summary:
        'Pointers allow zero-copy array passing, runtime heap sizing, and direct memory manipulation—essential for C algorithms and systems programming.',
    },
    examples: [
      {
        exampleType: 'code',
        title: 'Safe Dynamic Array Maximum Using Pointers',
        problemStatement: 'Read n integers into a calloc buffer and find the maximum element using pointer traversal.',
        codeLanguage: 'c',
        codeSnippet:
          '#include <stdio.h>\n' +
          '#include <stdlib.h>\n' +
          'int main(void) {\n' +
          '    int n = 4;\n' +
          '    int *arr = (int *)calloc(n, sizeof(int));\n' +
          '    if (!arr) return 1;\n' +
          '    int sample[] = {12, 47, 19, 31};\n' +
          '    for (int i = 0; i < n; i++) *(arr + i) = sample[i];\n' +
          '    int maxVal = *arr;\n' +
          '    for (int *p = arr + 1; p < arr + n; p++) {\n' +
          '        if (*p > maxVal) maxVal = *p;\n' +
          '    }\n' +
          '    printf("Max = %d\\n", maxVal);\n' +
          '    free(arr); arr = NULL;\n' +
          '    return 0;\n' +
          '}',
        expectedOutput: 'Max = 47',
        codeExplanation:
          'calloc initializes all n integer slots safely; pointer p advances by sizeof(int) each step until reaching one past the end (arr + n).',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Medium',
        marks: 1,
        questionText: 'Suppose `int a[] = {10, 20, 30, 40};` starts at address `0x1000` and `sizeof(int) == 4`. What is the value of `(a + 2)` and `*(a + 2)`?',
        explanation: 'Adding 2 to int pointer 0x1000 adds 2 * 4 = 8 bytes, yielding 0x1008 holding element a[2] = 30.',
        options: [
          { text: '0x1002 and 20', isCorrect: false },
          { text: '0x1008 and 30', isCorrect: true },
          { text: '0x1004 and 30', isCorrect: false },
          { text: '0x1008 and 40', isCorrect: false },
        ],
      },
      {
        questionType: 'short_answer',
        difficulty: 'Easy',
        marks: 2,
        questionText: 'Compare `malloc()` and `calloc()` in C.',
        modelAnswer:
          'malloc(size) allocates a single uninitialized block of `size` bytes (faster, contains indeterminate garbage). calloc(num, elemSize) allocates space for an array of `num` elements and zero-initializes every byte, though it incurs zeroing overhead.',
      },
      {
        questionType: 'interview',
        difficulty: 'Medium',
        marks: 2,
        questionText: 'What is a memory leak vs a dangling pointer?',
        modelAnswer:
          'A memory leak occurs when heap memory allocated by malloc/calloc loses all reachable pointer references before free() is called. A dangling pointer still holds an address after free() has returned that block to the allocator, causing undefined behavior if dereferenced.',
      },
    ],
  },

  {
    batch: 'batch-1-programming-dsa',
    subjectSlug: 'data-structures',
    unitNumber: 1,
    topicMatch: 'Algorithm Performance Analysis',
    difficulty: 'Beginner',
    content: {
      introduction:
        'Asymptotic analysis measures how an algorithm scales with input size N independently of CPU clock speed or compiler flags. Understanding Big-O, Omega, and Theta bounds lets engineers select scalable data structures before writing production code.',
      learningObjectives: [
        'Distinguish best-case, average-case, and worst-case time complexity',
        'Define O(g(n)), Omega(g(n)), and Theta(g(n)) mathematically using constants c and n0',
        'Compute time and auxiliary space complexity of nested loops and recursive functions',
      ],
      prerequisites: ['Logarithms and polynomial inequalities', 'Loop constructs in C'],
      detailedExplanation:
        'Rather than timing execution in milliseconds (which varies across hardware), algorithm analysis counts dominant primitive operations f(n) as input size n grows toward infinity.\n\nIntermediate Depth — Formal Asymptotic Definitions:\n- Big-O (Upper Bound): f(n) = O(g(n)) iff constants c > 0 and n0 >= 1 exist such that 0 <= f(n) <= c * g(n) for all n >= n0.\n- Omega (Lower Bound): f(n) = Omega(g(n)) iff 0 <= c * g(n) <= f(n) for all n >= n0.\n- Theta (Tight Bound): f(n) = Theta(g(n)) iff both O and Omega hold with constants c1, c2.\n\nAdvanced Depth — Complexity Classes & Space Trade-offs: Ranking common growth orders: O(1) < O(log n) < O(n) < O(n log n) < O(n^2) < O(2^n) < O(n!). Multiplicative halving loops (i /= 2) yield O(log n), whereas nested arithmetic loops sum n(n+1)/2 = Theta(n^2). Always separate input storage from Auxiliary Space (extra heap/recursion stack consumed beyond input).',
      importantDefinitions: [
        { term: 'Time Complexity', definition: 'Asymptotic growth rate of elementary operations performed relative to input size n.' },
        { term: 'Auxiliary Space', definition: 'Extra temporary memory (stack frames, helper arrays) allocated by the algorithm excluding input arrays.' },
      ],
      keyConcepts: [
        'Drop constant coefficients and lower-order terms: 3n^2 + 100n + 50 = Theta(n^2)',
        'Worst-case analysis gives hard latency SLA guarantees',
        'Amortized analysis (e.g., dynamic array doubling) bounds average cost over a worst-case sequence',
      ],
      stepByStepExplanation:
        '1. Identify loop bounds in terms of n.\n2. Determine if loop variables change additively (linear) or multiplicatively (logarithmic).\n3. Multiply independent nested loop counts; sum sequential blocks keeping only the dominant term.',
      diagramSpecs: [
        {
          title: 'Asymptotic Growth Hierarchy',
          type: 'ascii',
          caption: 'Operations count growth as input size n increases',
          source:
            'Fastest  O(1)  -> Hash lookup\n' +
            '         O(log n) -> Binary search\n' +
            '         O(n) -> Linear scan\n' +
            '         O(n log n) -> Merge / Quick (avg)\n' +
            'Slowest  O(n^2) -> Insertion / Bubble sort',
        },
      ],
      realWorldApplications: [
        'Selecting O(log n) B-Trees over O(n) scans for million-row databases',
        'Preventing O(n^2) timeouts on large competitive programming test cases',
      ],
      commonMistakes: [
        'Confusing Big-O with worst case (Big-O is an upper bound that can describe best, average, or worst cases)',
        'Ignoring O(n) hidden recursion call-stack space in recursive DFS/algorithms',
      ],
      importantPoints: [
        'Binary search requires sorted random-access arrays for O(log n) time',
        '10^7-10^8 simple operations roughly equals ~1 second on modern judge servers',
      ],
      revisionNotes: 'O = <= (upper); Omega = >= (lower); Theta = tight sandwich c1*g(n) <= f(n) <= c2*g(n).',
      summary: 'Asymptotic bounds quantify scalability cleanly and reveal when algorithmic optimization beats faster hardware.',
    },
    examples: [
      {
        exampleType: 'worked',
        title: 'Complexity of Multiplicative Inner Loop',
        problemStatement: 'Find tight Big-Theta time complexity of `for(i=1; i<=n; i++) for(j=1; j<=i; j*=2) count++;`.',
        solutionSteps:
          'Outer loop runs i = 1..n. For each fixed i, j takes values 1, 2, 4, ..., 2^k <= i, so inner loop executes (floor(log2 i) + 1) times.\nSumming from i=1 to n gives Theta(log(n!)) = Theta(n log n) by Stirlings approximation.',
        expectedOutput: 'Theta(n log n)',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'What is the time complexity of the loop `for (int i = n; i >= 1; i /= 2)`?',
        explanation: 'i halves on every iteration, taking ceil(log2(n)) + 1 steps -> O(log n).',
        options: [
          { text: 'O(n)', isCorrect: false },
          { text: 'O(log n)', isCorrect: true },
          { text: 'O(sqrt(n))', isCorrect: false },
          { text: 'O(n log n)', isCorrect: false },
        ],
      },
      {
        questionType: 'short_answer',
        difficulty: 'Easy',
        marks: 2,
        questionText: 'State the formal difference between Big-O and Big-Theta notation.',
        modelAnswer:
          'Big-O provides an asymptotic upper bound (f(n) <= c*g(n) for n >= n0), meaning f grows no faster than g. Big-Theta provides a tight asymptotic bound sandwiching f(n) both above and below (c1*g(n) <= f(n) <= c2*g(n)).',
      },
    ],
  },

  {
    batch: 'batch-1-programming-dsa',
    subjectSlug: 'data-structures',
    unitNumber: 2,
    topicMatch: 'Stack',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'A Stack is a Last-In, First-Out (LIFO) abstract data type supporting O(1) push, pop, and peek at a single top end. Compilers, expression evaluators, and call stacks depend directly on stack discipline.',
      learningObjectives: [
        'Implement Stack ADT cleanly via both fixed arrays and singly linked nodes',
        'Convert infix expressions to postfix (Reverse Polish Notation) using precedence stack rules',
        'Evaluate postfix expressions in a single left-to-right linear pass',
      ],
      prerequisites: ['Arrays and singly linked lists', 'C/Java operator precedence'],
      detailedExplanation:
        'A stack restricts insertion (push) and removal (pop) to the top element. In an array stack, top initializes to -1; pushing when top == capacity - 1 raises Overflow, while popping when top == -1 raises Underflow. A linked-list stack pushes and pops at head in strict O(1) time without fixed capacity limits.\n\nIntermediate Depth — Infix to Postfix (Shunting Yard Algorithm): To convert infix strings cleanly without parentheses ambiguity: output operands immediately; push `(` onto operator stack; on `)`, pop operators to output until `(`; for an operator op, while stack top has higher precedence (or equal left-associative precedence, strict > for right-associative `^`), pop top to output, then push op; finally drain stack.\n\nAdvanced Depth — Postfix Evaluation & Call Stacks: Postfix expressions require zero precedence lookup or parentheses at runtime. Scanning tokens L->R: push operands onto value stack; whenever an operator arrives, pop right operand B then left operand A (watch operand order for non-commutative `-` and `/`), compute `A op B`, and push the result.',
      importantDefinitions: [
        { term: 'LIFO', definition: 'Last-In First-Out discipline where the most recently pushed element is removed first.' },
        { term: 'Postfix (RPN)', definition: 'Operator follows its operands (e.g., A B +), removing any need for parentheses.' },
      ],
      keyConcepts: [
        'Always pop B first, then A when evaluating A - B or A / B in postfix!',
        'Right-associative exponentiation A ^ B ^ C groups right-to-left -> A B C ^ ^',
        'Every push/pop executes in O(1) worst-case time',
      ],
      stepByStepExplanation:
        'Trace Infix `A + B * C` to Postfix:\n1. Read A -> output `A` (Stack empty)\n2. Read + -> push `+` (Output `A`)\n3. Read B -> output `A B`\n4. Read * -> precedence(*) > precedence(+), push `*` (Stack `[+, *]`)\n5. Read C -> output `A B C`\n6. End of string -> pop `*`, pop `+` -> Result: `A B C * +`.',
      diagramSpecs: [
        {
          title: 'Stack Top Operations & Postfix Trace',
          type: 'ascii',
          caption: 'Evaluating 6 2 / 3 + using an integer stack',
          source:
            'Token 6  -> Stack [6]\n' +
            'Token 2  -> Stack [6, 2]\n' +
            'Token /  -> pop B=2, A=6 -> 6/2=3 -> Stack [3]\n' +
            'Token 3  -> Stack [3, 3]\n' +
            'Token +  -> pop 3, 3 -> 3+3=6 -> Result: 6',
        },
      ],
      realWorldApplications: [
        'Runtime function call frames and recursion unwinding',
        'Browser history back-button and text-editor undo stacks',
      ],
      commonMistakes: [
        'Swapping A and B operands during postfix subtraction/division (computing B - A instead of A - B)',
        'Forgetting to check stack underflow before peeking/popping mismatched parentheses',
      ],
      importantPoints: [
        'Balanced-parentheses validation runs in O(n) time and O(n) space using a char stack',
        'Circular Queue improves linear array queue by wrapping indices via (rear + 1) % MAX',
      ],
      revisionNotes: 'Operands go to output; higher-or-equal precedence L->R ops pop before push; R->L (^) pushes over equal.',
      summary: 'Stacks simplify parsing, backtracking, balanced delimiter checking, and runtime call-frame management.',
    },
    examples: [
      {
        exampleType: 'code',
        title: 'Postfix Evaluation in Python',
        problemStatement: 'Evaluate a space-separated postfix integer expression safely.',
        codeLanguage: 'python',
        codeSnippet:
          'def eval_postfix(expr: str) -> int:\n' +
          '    st = []\n' +
          '    for tok in expr.split():\n' +
          '        if tok.lstrip("-").isdigit():\n' +
          '            st.append(int(tok))\n' +
          '        else:\n' +
          '            b, a = st.pop(), st.pop()\n' +
          '            if tok == "+": st.append(a + b)\n' +
          '            elif tok == "-": st.append(a - b)\n' +
          '            elif tok == "*": st.append(a * b)\n' +
          '            elif tok == "/": st.append(int(a / b))\n' +
          '    return st[0]\n\n' +
          'print(eval_postfix("10 4 - 3 *"))',
        expectedOutput: '18',
        codeExplanation: '10 - 4 evaluates first (respecting order a - b = 6), then 6 * 3 = 18.',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Medium',
        marks: 1,
        questionText: 'Convert the infix expression `(A + B) * (C - D)` into postfix notation.',
        explanation: 'Both parenthesized sub-expressions convert to AB+ and CD- before multiplying -> AB+CD-*.',
        options: [
          { text: 'AB+CD*-', isCorrect: false },
          { text: 'AB+CD-*', isCorrect: true },
          { text: 'ABCD+-*', isCorrect: false },
          { text: '*+AB-CD', isCorrect: false },
        ],
      },
      {
        questionType: 'numerical',
        difficulty: 'Medium',
        marks: 3,
        questionText: 'Evaluate the postfix expression `5 3 2 * + 9 - 2 /` showing stack state at every token.',
        stepByStepSolution:
          'Push 5 -> [5]; Push 3 -> [5,3]; Push 2 -> [5,3,2]; * pops 2,3 -> push 6 -> [5,6]; + pops 6,5 -> push 11 -> [11]; Push 9 -> [11,9]; - pops 9,11 (11-9=2) -> [2]; Push 2 -> [2,2]; / pops 2,2 -> 1.',
        modelAnswer: '1',
      },
    ],
    codingProblems: [
      {
        slug: 'balanced-parentheses-checker',
        title: 'Valid Balanced Brackets Using Stack',
        difficulty: 'Easy',
        executionEngine: 'judge0',
        problemDescription:
          'Given a bracket string containing only (), [], {}, determine whether every opening bracket is closed in exact LIFO order. Print "YES" or "NO".',
        inputFormat: 'A single line string S (length <= 10^4).',
        outputFormat: 'YES if balanced, NO otherwise.',
        constraintsText: '1 <= |S| <= 10,000.',
        sampleInput: '{[()]}',
        sampleOutput: 'YES',
        exampleExplanation: 'Each closing bracket matches the top open bracket on the stack.',
        supportedLanguages: ['python', 'cpp', 'c', 'java', 'js'],
        starterCode: {
          python: 's = input().strip()\n# Use a stack list\n',
          cpp: '#include <iostream>\n#include <stack>\nusing namespace std;\nint main() {\n    string s; cin >> s;\n    // TODO\n}\n',
        },
        testCases: [
          { isHidden: false, input: '{[()]}', expected: 'YES' },
          { isHidden: false, input: '{[(])}', expected: 'NO' },
          { isHidden: true, input: '((()))[]{}', expected: 'YES' },
        ],
      },
    ],
  },

  {
    batch: 'batch-1-programming-dsa',
    subjectSlug: 'data-structures',
    unitNumber: 5,
    topicMatch: 'Graph Representations',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Graphs G = (V, E) model arbitrary pairwise networks from road maps to compiler dependency DAGs. Representing G efficiently and traversing it cleanly via Breadth-First Search (BFS) and Depth-First Search (DFS) underpins shortest paths, cycle checks, and topological sorting.',
      learningObjectives: [
        'Compare Adjacency Matrix (O(V^2)) vs Adjacency List (O(V + E)) space/time trade-offs',
        'Execute BFS level-order traversal with a FIFO Queue and trace shortest unweighted paths',
        'Execute recursive/iterative DFS with visited arrays and classify tree/back edges',
      ],
      prerequisites: ['Queues and Stacks/Recursion', 'Linked lists / dynamic vectors'],
      detailedExplanation:
        'An Adjacency Matrix A[V][V] checks edge (u, v) in O(1) time but consumes Theta(V^2) memory even on sparse graphs. An Adjacency List stores an array of dynamic lists/linked nodes of outgoing neighbors, consuming only O(V + E) memory—vital when V = 10^5 and E = 2*10^5.\n\nIntermediate Depth — BFS vs DFS:\n- BFS starts from source s, marks visited[s]=1, enqueues s, and expands layer-by-layer using a Queue. Every vertex at hop distance d is discovered before distance d+1, yielding O(V + E) shortest paths in unweighted graphs.\n- DFS plunges along an unvisited neighbor via recursion/Stack before backtracking. DFS finishes subtrees cleanly to detect cycles, discover connected components, and compute topological sort orders on DAGs.',
      importantDefinitions: [
        { term: 'Adjacency List', definition: 'Array of length V where index u holds a list of neighbors adjacent to vertex u.' },
        { term: 'Sparse Graph', definition: 'Graph where |E| << |V|^2, strongly favoring Adjacency Lists over matrices.' },
      ],
      keyConcepts: [
        'Both BFS and DFS visit every vertex and edge once -> O(V + E) with Adjacency Lists vs O(V^2) with Matrix',
        'Always initialize a visited[] boolean array before pushing to Queue/Stack to avoid duplicate enqueues!',
      ],
      stepByStepExplanation:
        '1. Build adj[u].push_back(v) for each edge.\n2. Initialize visited[0..V-1] = false.\n3. For BFS: mark visited[start] = true BEFORE enqueueing start.\n4. While queue non-empty, pop u and iterate neighbors v: if !visited[v], mark visited[v]=true, push v.',
      diagramSpecs: [
        {
          title: 'BFS vs DFS Expansion Order',
          type: 'ascii',
          caption: 'Tree edge expansion from root 0 with neighbors [1, 2], 1->[3], 2->[4]',
          source:
            '       0         BFS (Queue): 0 -> 1 -> 2 -> 3 -> 4\n' +
            '      / \\\n' +
            '     1   2       DFS (Stack): 0 -> 1 -> 3 -> 2 -> 4\n' +
            '    /     \\\n' +
            '   3       4',
        },
      ],
      realWorldApplications: [
        'Social-network degrees-of-separation search (BFS) and package-manager dependency cycle detection (DFS)',
        'OS deadlock wait-for graph cycle detection',
      ],
      commonMistakes: [
        'Marking visited[v] = true AFTER popping from queue instead of BEFORE pushing, causing duplicate queue entries and O(E) blowup',
        'Running single-source BFS/DFS and missing disconnected graph components',
      ],
      importantPoints: [
        'BFS finds minimum-hop shortest path in unweighted graphs',
        'DFS uses recursion stack depth O(V) in worst-case path graphs',
      ],
      revisionNotes: 'BFS = Queue + shortest hops; DFS = Stack/Recursion + cycles/components/toposort. Mark visited BEFORE enqueue!',
      summary: 'Adjacency Lists paired with O(V + E) BFS/DFS form the core engine of graph algorithms.',
    },
    examples: [
      {
        exampleType: 'code',
        title: 'BFS Traversal from Vertex 0 in Python',
        problemStatement: 'Print BFS traversal order of an undirected graph using collections.deque.',
        codeLanguage: 'python',
        codeSnippet:
          'from collections import deque\n\n' +
          'def bfs(adj, start=0):\n' +
          '    visited = {start}\n' +
          '    q = deque([start])\n' +
          '    order = []\n' +
          '    while q:\n' +
          '        u = q.popleft()\n' +
          '        order.append(u)\n' +
          '        for v in adj[u]:\n' +
          '            if v not in visited:\n' +
          '                visited.add(v)\n' +
          '                q.append(v)\n' +
          '    return order\n\n' +
          'graph = {0: [1, 2], 1: [0, 3], 2: [0, 4], 3: [1], 4: [2]}\n' +
          'print(bfs(graph, 0))',
        expectedOutput: '[0, 1, 2, 3, 4]',
        codeExplanation: 'Marking visited upon enqueue guarantees each vertex enters the deque at most once.',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'What is the time complexity of BFS on a graph with V vertices and E edges represented using an Adjacency List?',
        explanation: 'Each vertex is visited once and each edge in the adjacency list is examined once (twice undirected), totaling O(V + E).',
        options: [
          { text: 'O(V^2)', isCorrect: false },
          { text: 'O(V + E)', isCorrect: true },
          { text: 'O(E log V)', isCorrect: false },
          { text: 'O(V * E)', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-1-programming-dsa',
    subjectSlug: 'python-programming',
    unitNumber: 3,
    topicMatch: 'Lists',
    difficulty: 'Beginner',
    content: {
      introduction:
        'Python sequences (list, tuple, str) and associative mappings (dict, set) provide built-in dynamic resizing and O(1) average hash lookups, powering concise scripting, web backends, and data science pipelines.',
      learningObjectives: [
        'Compare mutable lists vs immutable tuples and when each prevents subtle aliasing bugs',
        'Apply negative indexing and slice syntax [start:stop:step] accurately',
        'Exploit O(1) hash-backed sets and dicts for deduplication and frequency counting',
      ],
      prerequisites: ['Basic Python loops and functions'],
      detailedExplanation:
        'Lists store dynamic arrays of object references (a = [1, 2, 3]); mutating an alias b = a updates the same underlying list, so independent copies require b = a.copy() or list slicing a[:]. Tuples (1, 2) are immutable and hashable (when containing hashable elements), making them valid dictionary keys.\n\nIntermediate Depth — Dictionaries & Sets: Python dicts (from 3.7+ guaranteed insertion-ordered) and sets use open-addressing hash tables with O(1) average lookup/insert/delete, compared to O(n) linear membership checks (`x in my_list`).',
      importantDefinitions: [
        { term: 'List Aliasing', definition: 'Multiple variables pointing to the exact same list object in memory, causing shared in-place mutations.' },
        { term: 'Hashable Object', definition: 'Immutable value implementing stable __hash__ and __eq__, eligible as dict key or set member.' },
      ],
      keyConcepts: [
        'Never mutate a list while iterating over it directly—build a filtered comprehension or iterate over a copy',
        'd.get(key, default) prevents KeyError on missing dictionary keys',
        'x in my_set is O(1) average vs O(n) for x in my_list',
      ],
      stepByStepExplanation:
        'Count word frequency cleanly: 1. Split lowercase string. 2. Loop words and increment freq[w] = freq.get(w, 0) + 1. 3. Sort items by count.',
      diagramSpecs: [
        {
          title: 'List Slicing Indices [start:stop:step]',
          type: 'ascii',
          caption: 'Positive and negative indexing across list items',
          source:
            'Items:     [ 10,  20,  30,  40,  50 ]\n' +
            'Positive:     0    1    2    3    4\n' +
            'Negative:    -5   -4   -3   -2   -1\n' +
            'Slice [1:4] -> [20, 30, 40]  |  [::-1] -> [50, 40, 30, 20, 10]',
        },
      ],
      realWorldApplications: [
        'O(n) two-sum / duplicate filtering using Python sets',
        'Counting log event types and parsing JSON payloads via dicts',
      ],
      commonMistakes: [
        'Using mutable default arguments def f(items=[]): instead of None (shared state across calls!)',
        'Writing a = [[0]*3]*3 which creates 3 aliases of the SAME row list instead of 3 independent rows',
      ],
      importantPoints: [
        'Use [[0]*cols for _ in range(rows)] for independent 2D matrices',
        'Sets contain only unique hashable items',
      ],
      revisionNotes: 'Lists mutable O(n) search; Tuples immutable/hashable; Sets & Dicts O(1) hash lookup.',
      summary: 'Choosing sets/dicts over linear list scans cuts Python script execution from O(n^2) down to O(n).',
    },
    examples: [
      {
        exampleType: 'code',
        title: 'Word Frequency Dict Sorted by Value',
        problemStatement: 'Count word frequencies case-insensitively and display in descending count order.',
        codeLanguage: 'python',
        codeSnippet:
          'text = "Data structures and data science use Python and data"\n' +
          'counts = {}\n' +
          'for word in text.lower().split():\n' +
          '    counts[word] = counts.get(word, 0) + 1\n' +
          'for w, c in sorted(counts.items(), key=lambda x: (-x[1], x[0])):\n' +
          '    print(f"{w}: {c}")',
        expectedOutput: 'data: 3\nand: 2\npython: 1\nscience: 1\nstructures: 1\nuse: 1',
        codeExplanation: 'counts.get(word, 0) avoids KeyError and tuple key (-x[1], x[0]) breaks count ties alphabetically.',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'What is the output of `nums = [10, 20, 30, 40, 50]; print(nums[-3:-1])`?',
        explanation: 'Index -3 is 30 and index -1 (40+50 boundary, exclusive) stops before 50 -> [30, 40].',
        options: [
          { text: '[30, 40, 50]', isCorrect: false },
          { text: '[30, 40]', isCorrect: true },
          { text: '[20, 30]', isCorrect: false },
          { text: '[40, 30]', isCorrect: false },
        ],
      },
      {
        questionType: 'short_answer',
        difficulty: 'Easy',
        marks: 2,
        questionText: 'Why must you avoid `def append_item(x, bucket=[]):` in Python?',
        modelAnswer:
          'Default argument values in Python are evaluated once at function definition time, not per call. Every call without an explicit `bucket` mutates the same shared list object. Use `bucket=None` and initialize `if bucket is None: bucket = []` inside the function.',
      },
    ],
  },

  {
    batch: 'batch-1-programming-dsa',
    subjectSlug: 'object-oriented-programming-java',
    unitNumber: 3,
    topicMatch: 'Exception handling',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Java separates normal execution logic from error-handling paths via Throwable hierarchies, multithreaded synchronization monitors, and JDBC relational database drivers.',
      learningObjectives: [
        'Differentiate Checked vs Unchecked Exceptions and design custom exception subclasses',
        'Build thread-safe Java classes using synchronized methods, blocks, wait(), and notifyAll()',
        'Connect Java applications securely to databases via Type-4 JDBC drivers and PreparedStatement',
      ],
      prerequisites: ['Java classes, inheritance, and interfaces'],
      detailedExplanation:
        'Java exceptions inherit from Throwable -> Error (unrecoverable JVM issues) or Exception. Subclasses of RuntimeException (e.g., NullPointerException, ArithmeticException) are unchecked; all other Exception subclasses (e.g., IOException, SQLException) are checked at compile time and must be handled via try/catch or declared via throws.\n\nIntermediate Depth — Multithreading Synchronization: Concurrent threads sharing mutable fields race unless guarded by mutual exclusion. Marking methods synchronized acquires the object intrinsic monitor lock; inside synchronized loops, always use `while (!condition) wait();` (never `if`) so spurious wakeups re-verify invariants before proceeding.',
      importantDefinitions: [
        { term: 'Checked Exception', definition: 'Compile-time verified exception outside RuntimeException/Error requiring explicit catch or throws.' },
        { term: 'Intrinsic Lock (Monitor)', definition: 'Per-object mutex automatically acquired upon entering a synchronized method or block.' },
      ],
      keyConcepts: [
        'Order multiple catch blocks from most specific subclass to most general Exception',
        'finally executes even when return or an exception occurs (use try-with-resources for AutoCloseable JDBC objects)',
        'Always prefer PreparedStatement over concatenated SQL Statement strings to eliminate SQL injection',
      ],
      stepByStepExplanation:
        'Producer-Consumer ITC: 1. Acquire synchronized(sharedQueue). 2. Producer waits while queue full; adds item and calls notifyAll(). 3. Consumer waits while queue empty; removes item and calls notifyAll().',
      diagramSpecs: [
        {
          title: 'Java Thread Lifecycle States',
          type: 'ascii',
          caption: 'Thread state transitions under start(), sleep/wait(), and monitor contention',
          source:
            '[NEW] --start()--> [RUNNABLE] <--notify()-- [WAITING]\n' +
            '                     |    ^                     ^\n' +
            '            wait/sleep    | lock free       wait()\n' +
            '                     v    |                     |\n' +
            '                 [BLOCKED / TIMED_WAITING] -----+',
        },
      ],
      realWorldApplications: [
        'Concurrent backend request workers and connection pooling',
        'Spring / JDBC transactional enterprise database updates',
      ],
      commonMistakes: [
        'Calling Thread.run() directly instead of Thread.start(), executing synchronously on caller thread!',
        'Catching broader Exception before specific IOException causing unreachable catch compile error',
      ],
      importantPoints: [
        'Type-4 Pure Java Thin JDBC Driver communicates directly with DB TCP protocol cleanly',
        'throw raises one exception instance; throws declares possible exceptions in method signature',
      ],
      revisionNotes: 'Checked != RuntimeException. Call thread.start(). Wait in a while-loop. Always use PreparedStatement.',
      summary: 'Robust Java applications pair structured exception propagation, monitor synchronization, and parameterized JDBC access.',
    },
    examples: [
      {
        exampleType: 'code',
        title: 'Custom Exception & Synchronized Counter in Java',
        problemStatement: 'Show checked custom exception and thread-safe increment.',
        codeLanguage: 'java',
        codeSnippet:
          'class InsufficientBalanceException extends Exception {\n' +
          '    InsufficientBalanceException(String msg) { super(msg); }\n' +
          '}\n' +
          'public class Main {\n' +
          '    private int balance = 100;\n' +
          '    public synchronized void withdraw(int amt) throws InsufficientBalanceException {\n' +
          '        if (amt > balance) throw new InsufficientBalanceException("Low balance: " + balance);\n' +
          '        balance -= amt;\n' +
          '    }\n' +
          '    public static void main(String[] args) {\n' +
          '        Main acct = new Main();\n' +
          '        try { acct.withdraw(40); System.out.println("Remaining: " + acct.balance); }\n' +
          '        catch (InsufficientBalanceException e) { System.out.println(e.getMessage()); }\n' +
          '    }\n' +
          '}',
        expectedOutput: 'Remaining: 60',
        codeExplanation: 'withdraw acquires the instance lock via synchronized and throws a meaningful checked domain exception.',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'Which keyword in a Java method header declares that the caller must handle checked exceptions thrown by that method?',
        explanation: '`throws` declares checked exceptions in a method signature, whereas `throw` actively throws an exception object.',
        options: [
          { text: 'throw', isCorrect: false },
          { text: 'throws', isCorrect: true },
          { text: 'catch', isCorrect: false },
          { text: 'final', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-1-programming-dsa',
    subjectSlug: 'full-stack-development',
    unitNumber: 2,
    topicMatch: 'React',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Modern frontend applications combine declarative DOM abstractions, immutable unidirectional data flow in React, and stateful server REST integration to deliver responsive multi-view web interfaces.',
      learningObjectives: [
        'Explain DOM event delegation, bubbling, and React virtual DOM reconciliation',
        'Differentiate read-only props from reactive component state and controlled form inputs',
        'Prevent stale state bugs using functional state updaters and Effect cleanup hooks',
      ],
      prerequisites: ['HTML5 semantics, CSS Flexbox/Grid, JavaScript ES6 modules'],
      detailedExplanation:
        'Browser DOM updates trigger expensive layout and repaint cycles. React maintains a lightweight virtual UI tree driven by props (inputs passed down from parent) and state (component-owned data). Whenever setState runs, React diffs virtual snapshots and commits minimal DOM mutations.\n\nIntermediate Depth — Functional Updates & Hooks Rules: Updating state based on previous values must use setCount(c => c + 1) because React batches multiple updates asynchronously within an event handler. Controlled inputs bind `value={text}` and `onChange={e => setText(e.target.value)}` so React remains the single source of truth.',
      importantDefinitions: [
        { term: 'Props', definition: 'Read-only data and callback arguments passed top-down from parent to child component.' },
        { term: 'Controlled Component', definition: 'Form input whose displayed value is governed completely by React state.' },
      ],
      keyConcepts: [
        'Mutating state arrays/objects directly (`arr.push()`) fails React shallow reference comparison—always return `[...arr, item]`',
        'Provide stable unique `key` IDs (never raw array index on reorderable lists) in `.map()` renders',
      ],
      stepByStepExplanation:
        '1. Model minimal state with useState.\n2. Derive computed values during render rather than duplicating state.\n3. Fetch async backend REST endpoints inside useEffect with AbortController cleanup.',
      diagramSpecs: [
        {
          title: 'Unidirectional React Data Flow',
          type: 'ascii',
          caption: 'Props flow top-down while events bubble upward via callbacks',
          source:
            '[Parent State] --(props: items, onAdd)--> [Child Component]\n' +
            '      ^                                          |\n' +
            '      +-----------(callback onClick/onChange)----+',
        },
      ],
      realWorldApplications: [
        'Single-page exam dashboards, live search typeahead UIs, and full-stack CRUD portals',
      ],
      commonMistakes: [
        'Using array index as React key on dynamic filter/delete lists causing mismatched input focus/state',
        'Calling hooks conditionally inside an if block (breaks hook call ordering across renders)',
      ],
      importantPoints: [
        'State updates trigger re-render only when Object.is(prev, next) is false',
        'Keep side effects isolated inside event handlers or useEffect',
      ],
      revisionNotes: 'Props immutable downward; State owned internally; use functional updater prev => next; use unique entity keys.',
      summary: 'Predictable React UIs rely on immutable state updates, controlled forms, and clean effect lifecycles.',
    },
    examples: [
      {
        exampleType: 'code',
        title: 'Controlled React Filter Input & List Render',
        problemStatement: 'Filter syllabus items safely without mutating source state.',
        codeLanguage: 'js',
        codeSnippet:
          'function SubjectFilter({ items }) {\n' +
          '  const [query, setQuery] = React.useState("");\n' +
          '  const filtered = items.filter((s) =>\n' +
          '    s.title.toLowerCase().includes(query.trim().toLowerCase())\n' +
          '  );\n' +
          '  return (\n' +
          '    <div>\n' +
          '      <input value={query} onChange={(e) => setQuery(e.target.value)} />\n' +
          '      <ul>{filtered.map((s) => <li key={s.id}>{s.title}</li>)}</ul>\n' +
          '    </div>\n' +
          '  );\n' +
          '}',
        expectedOutput: 'Dynamically filters matching items with zero source mutation',
        codeExplanation: '`filtered` is computed directly during render rather than synced manually inside a redundant second useState.',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'Why should React list items receive stable entity IDs instead of raw array indices as `key` props?',
        explanation: 'Reordering, inserting, or deleting items changes indices, causing React to reuse wrong DOM state/inputs across shifted items.',
        options: [
          { text: 'Keys must be integers only', isCorrect: false },
          { text: 'Unstable indices break element identity during insertions, deletions, or reordering', isCorrect: true },
          { text: 'Array indices cause syntax errors in JSX', isCorrect: false },
          { text: 'Entity IDs bypass React virtual DOM diffing', isCorrect: false },
        ],
      },
    ],
  },
];
