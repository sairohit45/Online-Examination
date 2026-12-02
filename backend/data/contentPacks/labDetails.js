/**
 * backend/data/contentPacks/labDetails.js
 * Detailed official procedure steps, sample starter implementations, expected outputs,
 * and viva questions for key laboratory courses + clearly separated Additional Practice.
 */
'use strict';

module.exports = {
  'programming-lab': {
    defaultTheory:
      'Focuses on translating computational engineering specifications into structured, modular ANSI C programs with explicit memory management, bounds checks, and clean CLI test outputs.',
    byNum: {
      'Week 4': {
        procedureSteps: [
          'Read input integer N (and floating x if evaluating cosine power series).',
          'For Armstrong number: count digits d, accumulate pow(digit, d) in loop and compare against original N.',
          'For Primality: test divisibility strictly up to sqrt(N) handling edge cases N <= 1 cleanly.',
          'For series sum 1 - x^2/2! + x^4/4! - ... up to x^10/10!: maintain alternating sign and iterative term ratio instead of recomputing large factorials repeatedly.',
        ],
        codeLanguage: 'c',
        implementationCode:
          '#include <stdio.h>\nint main(void) {\n    int n = 153, orig = n, sum = 0;\n    while (n > 0) {\n        int d = n % 10;\n        sum += d * d * d;\n        n /= 10;\n    }\n    printf("%d is %s\\n", orig, (sum == orig) ? "Armstrong" : "Not Armstrong");\n    return 0;\n}',
        expectedOutput: '153 is Armstrong',
        vivaQuestions: [
          { question: 'Why test divisors only up to sqrt(n) for primality?', answer: 'If n = a * b has a factor > sqrt(n), its paired factor must be <= sqrt(n), cutting runtime from O(n) to O(sqrt(n)).' },
          { question: 'What is the difference between while and do-while loops?', answer: 'while checks the predicate before executing the body (0 or more times); do-while executes once before testing (1 or more times).' },
        ],
      },
      'Week 7': {
        procedureSteps: [
          'Allocate bool array isPrime[n+1] initialized to true (indices 0,1 false).',
          'For p = 2 to sqrt(n), mark all multiples p*p, p*p+p ... <= n as false.',
          'Implement binary search on sorted arrays computing mid = low + (high - low)/2 to prevent integer overflow.',
        ],
        codeLanguage: 'c',
        implementationCode:
          '#include <stdio.h>\nint binarySearch(const int a[], int n, int target) {\n    int l = 0, r = n - 1;\n    while (l <= r) {\n        int mid = l + (r - l) / 2;\n        if (a[mid] == target) return mid;\n        if (a[mid] < target) l = mid + 1;\n        else r = mid - 1;\n    }\n    return -1;\n}\nint main(void) {\n    int a[] = {2, 5, 8, 12, 19};\n    printf("Index = %d\\n", binarySearch(a, 5, 12));\n    return 0;\n}',
        expectedOutput: 'Index = 3',
        vivaQuestions: [
          { question: 'Why write mid = l + (r - l) / 2 instead of (l + r) / 2?', answer: 'Adding large l + r can overflow signed 32-bit int; subtracting r - l first stays within bounds.' },
        ],
      },
    },
    additionalPractice: [
      {
        experimentNumber: 'Practice +1',
        title: 'Run-Length String Compression in C (Additional Practice)',
        objective: 'Compress consecutive repeated characters cleanly in O(n) time without buffer overflow.',
        theory: 'Extension practice building upon Week 9 string pointer traversal skills.',
        tools: ['GCC Compiler'],
        codeLanguage: 'c',
        implementationCode:
          '#include <stdio.h>\nint main(void) {\n    const char *s = "aaabbcccca";\n    for (int i = 0; s[i]; ) {\n        char ch = s[i]; int cnt = 0;\n        while (s[i] == ch) { cnt++; i++; }\n        printf("%c%d", ch, cnt);\n    }\n    printf("\\n");\n    return 0;\n}',
        expectedOutput: 'a3b2c4a1',
        vivaQuestions: [{ question: 'What is the worst-case output size of RLE on "abcd"?', answer: '2*N characters (e.g. a1b1c1d1), so output buffer capacity must be checked carefully.' }],
      },
    ],
  },
  'data-structures-lab': {
    defaultTheory:
      'Constructs core abstract data types in C using structs, self-referential pointers, dynamic memory management, sorting passes, hash tables, trees, and graph traversals.',
    byNum: {
      'Week 2': {
        procedureSteps: [
          'Define struct Node { int data; struct Node *next; };.',
          'Allocate new node with malloc; check NULL.',
          'Handle head-insertion, k-th position traversal and empty/single-node deletion edge cases freeing removed nodes.',
        ],
        codeLanguage: 'c',
        implementationCode:
          '#include <stdio.h>\n#include <stdlib.h>\nstruct Node { int data; struct Node *next; };\nstruct Node* pushFront(struct Node *head, int val) {\n    struct Node *n = malloc(sizeof(*n));\n    n->data = val; n->next = head;\n    return n;\n}\nint main(void) {\n    struct Node *h = NULL;\n    h = pushFront(h, 20); h = pushFront(h, 10);\n    for (struct Node *p = h; p; p = p->next) printf("%d -> ", p->data);\n    printf("NULL\\n");\n    return 0;\n}',
        expectedOutput: '10 -> 20 -> NULL',
        vivaQuestions: [
          { question: 'What is the time complexity of inserting at the front vs kth position in a Singly Linked List?', answer: 'Front insertion is O(1); kth insertion requires traversing k-1 nodes taking O(k) = O(n) time.' },
        ],
      },
      'Week 11': {
        procedureSteps: [
          'Insert values into BST comparing key < root->data vs key > root->data.',
          'Verify Inorder traversal always prints BST keys in sorted non-decreasing order.',
        ],
        codeLanguage: 'c',
        implementationCode:
          '#include <stdio.h>\n#include <stdlib.h>\nstruct Node { int v; struct Node *l, *r; };\nstruct Node* ins(struct Node* r, int x) {\n    if (!r) { r = calloc(1, sizeof(*r)); r->v = x; return r; }\n    if (x < r->v) r->l = ins(r->l, x); else if (x > r->v) r->r = ins(r->r, x);\n    return r;\n}\nvoid inorder(struct Node* r) { if (!r) return; inorder(r->l); printf("%d ", r->v); inorder(r->r); }\nint main(void) { struct Node *r = NULL; int a[]={40,20,60,10,30}; for(int i=0;i<5;i++) r=ins(r,a[i]); inorder(r); printf("\\n"); return 0; }',
        expectedOutput: '10 20 30 40 60',
        vivaQuestions: [
          { question: 'Which traversal gives sorted ascending output on a BST?', answer: 'Inorder traversal (Left -> Root -> Right).' },
        ],
      },
    },
    additionalPractice: [
      {
        experimentNumber: 'Practice +1',
        title: 'Cycle Detection in Linked List (Floyds Tortoise & Hare) (Additional Practice)',
        objective: 'Detect cycles in O(n) time and O(1) extra space beyond official Week 2/3 linked lists.',
        theory: 'Two pointers advancing by 1 and 2 steps meet inside any cycle cleanly.',
        tools: ['GCC Compiler'],
        codeLanguage: 'c',
        implementationCode:
          '/* Slow advances 1 step, fast advances 2 steps; if slow == fast then cycle exists */',
        expectedOutput: 'Cycle status printed in O(1) space',
        vivaQuestions: [{ question: 'Why is Floyds algorithm preferred over a hash set?', answer: 'It reduces auxiliary memory from O(n) down to O(1).' }],
      },
    ],
  },
  'database-management-systems-lab': {
    defaultTheory:
      'Executes relational schema creation, referential integrity constraints, nested SQL queries, joins, views, triggers, procedures, and cursor iteration.',
    byNum: {
      'Week 5': {
        procedureSteps: [
          'Load sample Employees/Orders relational table.',
          'Filter pre-aggregation tuples in WHERE and post-group summaries in HAVING.',
        ],
        codeLanguage: 'sql',
        implementationCode:
          'SELECT dept_name, COUNT(*) AS emp_cnt, ROUND(AVG(salary), 2) AS avg_sal\nFROM employees\nWHERE active = 1\nGROUP BY dept_name\nHAVING COUNT(*) >= 3\nORDER BY avg_sal DESC;',
        expectedOutput: 'Aggregated department counts & averages for groups >= 3 active employees',
        vivaQuestions: [
          { question: 'Why cannot WHERE filter aggregate values like SUM(sal) > 50000?', answer: 'WHERE runs on individual rows before GROUP BY executes; HAVING evaluates after aggregation.' },
        ],
      },
    },
    additionalPractice: [
      {
        experimentNumber: 'Practice +1',
        title: 'Window Functions (RANK & DENSE_RANK) Top-N per Department (Additional Practice)',
        objective: 'Practice analytical SQL ranking queries used frequently in placement interviews.',
        theory: 'PARTITION BY segments rows without collapsing detail records like GROUP BY.',
        tools: ['MySQL 8'],
        codeLanguage: 'sql',
        implementationCode:
          'SELECT name, dept, salary, DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS rnk\nFROM employees;',
        expectedOutput: 'Per-department salary rankings without row collapse',
        vivaQuestions: [{ question: 'Difference between RANK() and DENSE_RANK()?', answer: 'RANK leaves gaps after ties (1,1,3); DENSE_RANK assigns consecutive integers (1,1,2).' }],
      },
    ],
  },
  'machine-learning-lab': {
    defaultTheory:
      'Implements core supervised, unsupervised, instance-based, and evolutionary learning algorithms from scratch and with scikit-learn in Python.',
    byNum: {
      'Weeks 7-9': {
        procedureSteps: [
          'Split dataset cleanly into train and test folds BEFORE fitting scalers/models to prevent data leakage.',
          'Fit StandardScaler on X_train only, then transform X_train and X_test.',
          'Print confusion matrix, accuracy, precision and recall.',
        ],
        codeLanguage: 'python',
        implementationCode:
          'from sklearn.datasets import load_iris\n' +
          'from sklearn.model_selection import train_test_split\n' +
          'from sklearn.neighbors import KNeighborsClassifier\n' +
          'from sklearn.metrics import accuracy_score\n\n' +
          'X, y = load_iris(return_X_y=True)\n' +
          'Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, random_state=42)\n' +
          'clf = KNeighborsClassifier(n_neighbors=5).fit(Xtr, ytr)\n' +
          'print(f"kNN Accuracy: {accuracy_score(yte, clf.predict(Xte)):.2f}")',
        expectedOutput: 'kNN Accuracy: 1.00',
        vivaQuestions: [
          { question: 'Why is feature scaling critical for k-NN and SVM with RBF kernels?', answer: 'Euclidean distances and dot products get dominated by large-magnitude features unless standardized.' },
        ],
      },
    },
  },
};
