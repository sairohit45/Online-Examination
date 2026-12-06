import type { TopicLesson } from './programmingCurriculumC';

export const PYTHON_TOPICS: TopicLesson[] = [
  {
    id: 'python-fundamentals',
    title: 'Python Fundamentals',
    summary: 'Indentation blocks, dynamic strong typing, REPL readability, and clean print/input basics.',
    explanation:
      'Python uses consistent whitespace indentation instead of braces to delimit blocks, making code readable and concise across web backends, scripts, and data workflows. A block begins after a colon and includes the consistently indented statements beneath it; keeping that structure uniform makes nested control flow easier to scan.',
    keyPoints: ['4 spaces per indentation level (PEP 8)', 'type(x) inspects the runtime class of any value', 'f-strings format values cleanly'],
    code: `portal = "GNITS Portal"\nprint(f"Welcome to Python on {portal}")`,
    output: 'Welcome to Python on GNITS Portal',
    pitfall: 'Mixing tabs and spaces raises TabError during compilation.',
  },
  {
    id: 'python-variables',
    title: 'Variables',
    summary: 'Dynamic name-to-object binding, multiple unpacking assignment, and scoping.',
    explanation:
      'Assigning x = 10 binds a reference name x to an integer object 10 without declaring types upfront. Multiple values unpack cleanly in one statement. Names point to objects rather than acting as fixed typed boxes, so rebinding a name is different from mutating a collection that several names share.',
    keyPoints: ['a, b = b, a swaps two values atomically without temp vars', 'Constants are capitalized by convention', 'Names hold object references'],
    code: `x, y = 10, 25\nx, y = y, x\nprint(x, y)`,
    output: '25 10',
    pitfall: 'Assuming b = a copies a mutable list when both names alias the identical list object.',
  },
  {
    id: 'python-data-types',
    title: 'Data Types',
    summary: 'int (arbitrary precision), float, bool, str, None, and safe explicit type conversions.',
    explanation:
      'Python integers expand cleanly to arbitrary precision without 32/64-bit overflow, while str holds Unicode sequences and None represents an explicit absence of value. Convert input deliberately because input() always returns text, and distinguish an absent value (None) from valid values such as 0, False, or an empty string.',
    keyPoints: ['Compare against None using is None / is not None', 'isinstance(x, int) checks type cleanly', 'int() and float() parse strings explicitly'],
    code: `n = 2 ** 70\nprint(type(n).__name__, n > 10**20)`,
    output: 'int True',
    pitfall: 'Writing if val: skips valid integer 0 or empty collections; check if val is not None when 0 is valid.',
  },
  {
    id: 'python-operators',
    title: 'Operators',
    summary: '/ true division vs // floor division, ** power, and, or, not, in membership, and is identity.',
    explanation:
      'Python distinguishes / (float division, 7 / 2 == 3.5) from // (floor division, 7 // 2 == 3), and differentiates == (value equality) from is (identical object memory identity). Floor division rounds toward negative infinity, which matters for negative operands; use is primarily for singleton checks such as value is None.',
    keyPoints: ['Always use == for values and is only for None/singletons', 'Chained comparisons like 0 <= x < 10 work natively', 'Exponentiation uses **'],
    code: `print(7 / 2, 7 // 2, 2 ** 5, (3 < 5 < 8))`,
    output: '3.5 3 32 True',
    pitfall: 'Using is instead of == to compare dynamic strings or integers breaks outside small CPython cache ranges.',
  },
  {
    id: 'python-conditions',
    title: 'Conditions',
    summary: 'if, elif, else, truthy/falsy rules, and single-line conditional expressions.',
    explanation:
      'Zero, None, empty strings, and empty collections evaluate falsy; everything else evaluates truthy cleanly inside if/elif chains. Use explicit comparisons when zero or an empty collection is a meaningful input, and order branches from the most specific condition to the general fallback.',
    keyPoints: ['elif prevents deeply nested else { if { } } trees', 'Ternary syntax: yes if cond else no', 'Keep boolean guards crisp and readable'],
    code: `score = 88\ngrade = "A+" if score >= 85 else "A"\nprint("Grade:", grade)`,
    output: 'Grade: A+',
    pitfall: 'Forgetting colon : after if/elif/else headers causes SyntaxError.',
  },
  {
    id: 'python-loops',
    title: 'Loops',
    summary: 'for item in iterable, range(), enumerate(), zip(), while, and loop-else semantics.',
    explanation:
      'Python for-loops iterate directly over elements of any sequence or generator. enumerate() yields (index, item) pairs without manual index counters. Iterating over values directly avoids fragile index bookkeeping, while zip lets related sequences advance together until the shortest one ends.',
    keyPoints: ['Use enumerate(seq) rather than range(len(seq))', 'zip(a, b) iterates two sequences together cleanly', 'break exits loops early; continue skips current step'],
    code: `for idx, ch in enumerate(["C", "Java", "Python"], start=1):\n    print(f"{idx}.{ch}", end=" ")`,
    output: '1.C 2.Java 3.Python',
    pitfall: 'Mutating a list while iterating directly over it skips subsequent items.',
  },
  {
    id: 'python-functions',
    title: 'Functions',
    summary: 'def parameters, default arguments, *args/**kwargs, lambdas, and docstrings.',
    explanation:
      'Functions are first-class objects in Python, supporting keyword arguments, multiple tuple returns, and arbitrary positional/keyword collectors. Defaults are evaluated once when the function is defined, so use None and create a fresh list or dictionary inside the call when each invocation needs independent mutable state.',
    keyPoints: ['Never use mutable lists/dicts as default arguments (use None)', 'Add concise """Docstrings""" explaining purpose', 'Tuple returns unpack directly into caller variables'],
    code: `def min_max(nums):\n    return min(nums), max(nums)\nlo, hi = min_max([8, 3, 14, 6])\nprint(lo, hi)`,
    output: '3 14',
    pitfall: 'def f(x, cache=[]): shares the same cache list across every future invocation!',
  },
  {
    id: 'python-lists',
    title: 'Lists',
    summary: 'Dynamic ordered mutable arrays, slicing [start:stop:step], sorting, and comprehensions.',
    explanation:
      'Lists back stack and array algorithms cleanly with O(1) indexing and amortized append/pop at the tail, plus expressive list comprehensions. Inserting or removing at the front shifts later elements, so use collections.deque for queues that repeatedly add on one end and remove on the other.',
    keyPoints: ['Use deque from collections for O(1) left pops rather than list.pop(0)', 'Slicing returns shallow copies', 'List comprehensions replace verbose append loops'],
    code: `evens = [x * x for x in range(1, 7) if x % 2 == 0]\nprint(evens)`,
    output: '[4, 16, 36]',
    pitfall: 'list.sort() sorts in-place and returns None, whereas sorted(list) returns a new sorted list.',
  },
  {
    id: 'python-tuples',
    title: 'Tuples',
    summary: 'Immutable ordered sequences, structured unpacking, and hashable dictionary keys.',
    explanation:
      'Tuples safeguard fixed records (such as coordinates or database rows) from accidental mutation and serve cleanly as dictionary keys when holding hashable elements. Immutability is shallow: a tuple cannot replace its slots, but a mutable object stored inside it can still change.',
    keyPoints: ['Single-element tuples require a trailing comma: (42,)', 'Packing/unpacking allows clean multi-value returns', 'Tuples cannot append or reassign indices'],
    code: `coord = (17, 78)\nlat, lon = coord\nprint(f"({lat}, {lon})")`,
    output: '(17, 78)',
    pitfall: 'Writing (5) creates plain integer 5 instead of a 1-tuple (5,).',
  },
  {
    id: 'python-sets',
    title: 'Sets',
    summary: 'Unique unordered elements with average O(1) membership lookup and mathematical set algebra.',
    explanation:
      'Sets hash unique elements internally, making duplicate removal and intersection/union checks instantaneous compared to list scans. They are especially useful when the question asks whether a value has appeared before; use a sorted list instead when output order or repeated values matter.',
    keyPoints: ['{} creates an empty dict—always call set() for an empty set', 'Supports union |, intersection &, and difference -', 'O(1) average containment testing'],
    code: `a = {1, 2, 3, 2}\nb = {2, 3, 4}\nprint(sorted(a & b), sorted(a - b))`,
    output: '[2, 3] [1]',
    pitfall: 'Mutable lists or dicts cannot be inserted directly into a set.',
  },
  {
    id: 'python-dictionaries',
    title: 'Dictionaries',
    summary: 'Insertion-ordered key-value hash maps, get(), items(), setdefault(), and Counter.',
    explanation:
      'Dictionaries map immutable keys to arbitrary values in average O(1) lookup time, preserving key insertion order since Python 3.7+. A frequency table is a common pattern: visit each item once and increment its key, then use get or Counter when missing keys should start at zero.',
    keyPoints: ['Use d.get(key, default) instead of direct d[key] to avoid KeyError', 'Iterate via for k, v in d.items():', 'collections.Counter accelerates frequency histograms'],
    code: `from collections import Counter\nfreq = Counter("banana")\nprint(dict(sorted(freq.items())))`,
    output: "{'a': 3, 'b': 1, 'n': 2}",
    pitfall: 'Indexing a missing key raises KeyError unless wrapped via .get() or collections.defaultdict.',
  },
  {
    id: 'python-file-handling',
    title: 'File Handling',
    summary: 'Context managers (with open), text/JSON read-write modes, and UTF-8 encoding safety.',
    explanation:
      'The with statement automatically flushes and closes files upon exiting the block, even if exceptions raise inside. Read line by line for large files to keep memory usage bounded, and use an explicit encoding when text may move between different operating systems.',
    keyPoints: ['Specify encoding="utf-8" explicitly across OS platforms', 'Iterate lines directly with for line in f: for low memory usage', 'json.load / json.dump serialize structured data cleanly'],
    code: `import io\nbuf = io.StringIO("alpha\\nbeta\\n")\nlines = [line.strip() for line in buf]\nprint(lines)`,
    output: "['alpha', 'beta']",
    pitfall: 'Calling f.read() twice hits EOF and returns an empty string on the second call without seeking.',
  },
  {
    id: 'python-exceptions',
    title: 'Exception Handling',
    summary: 'try, except specific types, else, finally, and raising ValueError cleanly.',
    explanation:
      'Catch explicit exception classes (ValueError, KeyError, ZeroDivisionError) so programming bugs are never silenced blindly. Keep the try block limited to the operation that may fail, and report a useful fallback or message rather than hiding unrelated errors with a bare except.',
    keyPoints: ['else runs only when the try block raised zero exceptions', 'finally executes cleanup unconditionally', 'raise ValueError("...") validates API contracts'],
    code: `def parse_port(s):\n    try:\n        return int(s)\n    except ValueError:\n        return 8080\nprint(parse_port("abc"))`,
    output: '8080',
    pitfall: 'Writing bare except: swallows KeyboardInterrupt and unexpected bugs.',
  },
  {
    id: 'python-oop',
    title: 'OOP in Python',
    summary: 'Classes, __init__, self parameter, inheritance via super(), and @property encapsulation.',
    explanation:
      'Python OOP passes the instance explicitly as the first self parameter and uses single/multiple inheritance with C3 Method Resolution Order cleanly. Instance fields belong on self inside initialization; fields declared on the class are shared unless an instance replaces them, which is why mutable class attributes can surprise beginners.',
    keyPoints: ['Define instance attributes inside __init__, never as shared mutable class vars', '__repr__ makes debugging crisp', '@property validates reads/writes gracefully'],
    code: `class Course:\n    def __init__(self, code):\n        self.code = code\n    def label(self):\n        return f"CS-{self.code}"\nprint(Course(201).label())`,
    output: 'CS-201',
    pitfall: 'Declaring tags = [] directly on the class body shares one single list across every object instance.',
  },
  {
    id: 'python-modules',
    title: 'Modules and Packages',
    summary: 'import mechanics, standard library tools (math, heapq, itertools), and __name__ == "__main__".',
    explanation:
      'Any .py file forms a reusable module. Guarding top-level scripts under if __name__ == "__main__": prevents test code from running when imported elsewhere. Keep imports at the top and separate reusable functions from command-line execution so tests and other modules can safely reuse the same code.',
    keyPoints: ['Prefer explicit imports over from mod import *', 'Standard library batteries include math, bisect, heapq, itertools', 'Virtual environments isolate project package versions cleanly'],
    code: `import math, bisect\narr = [10, 20, 30, 40]\nprint(math.gcd(24, 36), bisect.bisect_left(arr, 25))`,
    output: '12 2',
    pitfall: 'Naming a local script random.py or json.py shadows the standard library module on import.',
  },
  {
    id: 'python-numpy',
    title: 'NumPy Foundations',
    summary: 'Vectorized ndarray storage, element-wise math, broadcasting, and dot products.',
    explanation:
      'NumPy stores contiguous typed numeric arrays backed by C/BLAS loops, accelerating matrix math orders of magnitude beyond Python loops. Array shape and dtype determine which operations can broadcast together and how much memory is used, so inspect both when a vectorized result has an unexpected shape.',
    keyPoints: ['Vectorized array ops avoid slow Python for-loops', 'Shape and dtype drive memory footprint and broadcasting rules', 'axis=0 collapses rows; axis=1 collapses columns'],
    code: `# Vectorized normalization preview (pure Python equivalent shown alongside NumPy concept)\nscores = [60, 80, 100]\nmean = sum(scores) / len(scores)\ncentered = [s - mean for s in scores]\nprint("Centered:", centered)`,
    output: 'Centered: [-20.0, 0.0, 20.0]',
    pitfall: 'Expecting NumPy slice views b = arr[1:3] to copy values independently—mutating b mutates arr unless .copy() is called.',
  },
  {
    id: 'python-pandas',
    title: 'Pandas Data Processing',
    summary: 'Series, DataFrames, missing-value handling, loc/iloc indexing, and groupby summaries.',
    explanation:
      'Pandas brings relational filtering, grouping, time-series resampling, and CSV ingestion to tabular datasets cleanly in Python. Check missing values and column types before calculating summaries, then use loc for label-based selection and iloc when positions—not labels—are intended.',
    keyPoints: ['.loc selects by label; .iloc selects strictly by integer offset', 'Check .isna().sum() before modeling', 'Assign filtered copies with .copy() cleanly'],
    code: `# Tabular aggregation logic mirrored in Pandas groupby("dept")["marks"].mean()\nrows = [("CSE", 85), ("CSE", 95), ("IT", 80)]\ndept_totals = {}\nfor d, m in rows:\n    dept_totals.setdefault(d, []).append(m)\nprint({k: sum(v)/len(v) for k, v in dept_totals.items()})`,
    output: "{'CSE': 90.0, 'IT': 80.0}",
    pitfall: 'Chained indexing df[df.a > 1]["b"] = 0 triggers SettingWithCopyWarning; use df.loc[df.a > 1, "b"] = 0.',
  },
  {
    id: 'python-ml-fundamentals',
    title: 'Machine Learning Fundamentals',
    summary: 'Train/test separation, fitting scalers strictly on training data, and evaluating classification metrics.',
    explanation:
      'Scikit-learn Pipelines bundle scaling, encoding, and model training behind uniform .fit(X_train, y_train) and .predict(X_test) APIs, eliminating accidental validation data leakage. Split first, fit every learned preprocessing step on training data only, and use validation or cross-validation to compare models before evaluating once on the held-out test set.',
    keyPoints: ['Split data before scaling or feature selection', 'Use F1 / ROC-AUC alongside Accuracy on skewed data', 'Cross-validate hyperparameters cleanly before touching test splits'],
    code: `y_true = [1, 1, 0, 1, 0]\ny_pred = [1, 0, 0, 1, 0]\ntp = sum(t == 1 and p == 1 for t, p in zip(y_true, y_pred))\nacc = sum(t == p for t, p in zip(y_true, y_pred)) / len(y_true)\nprint(f"TP={tp}, Accuracy={acc:.2f}")`,
    output: 'TP=2, Accuracy=0.80',
    pitfall: 'Inspecting or normalizing the entire dataset before train_test_split inflates test scores artificially.',
  },
];
