import type { TopicLesson } from './programmingCurriculumC';

export const JAVA_TOPICS: TopicLesson[] = [
  {
    id: 'java-fundamentals',
    title: 'Java Fundamentals',
    summary: 'Class-centered entry point (main), static typing, packages, and strong compilation checks.',
    explanation:
      'Every Java application executes inside a public static void main(String[] args) entry method contained in a class matching the file name cleanly. The class boundary gives the runtime a predictable place to start, while the declared types let the compiler catch many mismatches before execution.',
    keyPoints: ['Case-sensitive identifiers and PascalCase class names', 'Strongly typed variables checked at compile time', 'Packages organize namespaces cleanly'],
    code: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java on GNITS Portal");\n    }\n}`,
    output: 'Hello from Java on GNITS Portal',
    pitfall: 'Mismatched public class name vs. source filename fails javac compilation.',
  },
  {
    id: 'java-jvm-jre-jdk',
    title: 'JVM, JRE and JDK',
    summary: 'How JDK developer tools compile bytecode that the JRE and JVM execute safely across platforms.',
    explanation:
      'The JDK (Java Development Kit) bundles javac, debugger, and development utilities plus the JRE. The JRE packages core standard libraries and the JVM, which loads .class bytecode, verifies safety, and optimizes execution via JIT. In practice, javac turns source into bytecode once, and a compatible JVM can run that bytecode on its platform.',
    keyPoints: ['JDK = JRE + compiler/development tools', 'JRE = JVM + core class libraries', 'JVM executes platform-neutral bytecode (.class)'],
    code: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Runtime spec: " + System.getProperty("java.specification.name"));\n    }\n}`,
    output: 'Runtime spec: Java Platform API Specification',
    pitfall: 'Installing only a JRE does not include javac, so compilation fails until a JDK is installed.',
  },
  {
    id: 'java-variables',
    title: 'Variables and Data Types',
    summary: '8 primitives (byte, short, int, long, float, double, char, boolean) and object references.',
    explanation:
      'Primitive variables store values directly on the stack/object inline, while object references point to heap-allocated objects wrapped by classes such as Integer, Double, and String. Collections store wrapper types rather than primitives, so conversions between int and Integer may happen automatically through boxing and unboxing.',
    keyPoints: ['Default int is 32-bit; append L for 64-bit long literals', 'boolean cannot convert to integers in Java', 'Wrapper classes allow primitives inside Collections'],
    code: `public class Main {\n    public static void main(String[] args) {\n        long population = 1400000000L;\n        boolean active = true;\n        System.out.println(population + " active=" + active);\n    }\n}`,
    output: '1400000000 active=true',
    pitfall: 'Writing long x = 3000000000; without trailing L overflows a 32-bit int literal at compile time.',
  },
  {
    id: 'java-operators',
    title: 'Operators',
    summary: 'Arithmetic, overflow care, short-circuit logic, instanceof, and bitwise shifts (>> vs >>>).',
    explanation:
      'Java provides signed right shift (>>) preserving sign bit and unsigned logical right shift (>>>) shifting zeroes from the left—vital for binary search midpoints and hashing. Integer arithmetic can overflow silently, so widen values before multiplication and use a midpoint formula that avoids adding two large bounds directly.',
    keyPoints: ['Use low + (high - low) / 2 or (low + high) >>> 1 to avoid midpoint overflow', 'Never use == for String value equality', 'instanceof safely checks runtime subtyping'],
    code: `public class Main {\n    public static void main(String[] args) {\n        int mid = (10 + 20) >>> 1;\n        System.out.println("Safe mid = " + mid);\n    }\n}`,
    output: 'Safe mid = 15',
    pitfall: 'Multiplying two large ints (a * b) before assigning to a long overflows before widening unless cast upfront: (long)a * b.',
  },
  {
    id: 'java-conditions',
    title: 'Conditions',
    summary: 'if/else branches, boolean expressions, traditional switch, and modern switch expressions.',
    explanation:
      'Condition expressions in Java strictly require boolean expressions—integers never implicitly evaluate as truthy/falsy. Combine small boolean checks into readable guards, and test for null before calling methods on a reference that may be absent.',
    keyPoints: ['Condition must evaluate strictly to boolean', 'switch supports int, char, enum, and String values', 'Guard against NullPointerException before calling methods on nullable Strings'],
    code: `public class Main {\n    public static void main(String[] args) {\n        String role = "STUDENT";\n        System.out.println("STUDENT".equals(role) ? "Portal User" : "Guest");\n    }\n}`,
    output: 'Portal User',
    pitfall: 'Calling role.equals("STUDENT") when role is null throws NullPointerException; putting the constant literal first avoids crashes.',
  },
  {
    id: 'java-loops',
    title: 'Loops',
    summary: 'Classic for, enhanced for-each, while, do-while, break, and continue.',
    explanation:
      'Enhanced for-each loops simplify array and Collection traversal without off-by-one indexing risks when index positions are unnecessary. Use an indexed loop only when the position is part of the logic, and avoid structural collection changes during iteration unless using the collection’s supported iterator operations.',
    keyPoints: ['for-each cannot modify primitive array slots in place', 'while loops rely on explicit progress invariants', 'Break labels allow exiting nested 2D loops cleanly'],
    code: `public class Main {\n    public static void main(String[] args) {\n        int[] nums = {3, 6, 9};\n        int sum = 0;\n        for (int n : nums) sum += n;\n        System.out.println("Sum = " + sum);\n    }\n}`,
    output: 'Sum = 18',
    pitfall: 'Removing elements from an ArrayList inside an enhanced for-each loop throws ConcurrentModificationException.',
  },
  {
    id: 'java-arrays',
    title: 'Arrays',
    summary: 'Fixed-length typed arrays, length property, 2D arrays, and java.util.Arrays utilities.',
    explanation:
      'Java arrays are heap objects with a checked .length field, throwing ArrayIndexOutOfBoundsException rather than silently corrupting memory on bad offsets. A two-dimensional array is an array of row arrays, so rows can have different lengths and each row must be checked before accessing a column.',
    keyPoints: ['arr.length is a field, whereas String.length() is a method', 'Arrays.sort and Arrays.binarySearch operate efficiently in place', 'Arrays.fill initializes default values cleanly'],
    code: `import java.util.Arrays;\npublic class Main {\n    public static void main(String[] args) {\n        int[] a = {5, 1, 4, 2};\n        Arrays.sort(a);\n        System.out.println(Arrays.toString(a));\n    }\n}`,
    output: '[1, 2, 4, 5]',
    pitfall: 'Printing an array directly via System.out.println(a) prints a type hash like [I@1b6d3586 instead of values—use Arrays.toString(a).',
  },
  {
    id: 'java-strings',
    title: 'Strings',
    summary: 'Immutable String pool vs. mutable StringBuilder performance and essential methods.',
    explanation:
      'Java Strings are immutable objects, enabling safe sharing and caching in the string pool. Whenever constructing Strings dynamically inside loops, switch to StringBuilder for O(N) runtime. Compare their contents with equals, and choose equalsIgnoreCase only when the problem explicitly treats letter case as irrelevant.',
    keyPoints: ['Compare characters using .equals() or .equalsIgnoreCase()', 'charAt, substring, split, trim, and toCharArray handle parsing cleanly', 'StringBuilder beats += concatenation inside loops'],
    code: `public class Main {\n    public static void main(String[] args) {\n        StringBuilder sb = new StringBuilder("GNITS");\n        sb.reverse();\n        System.out.println(sb.toString());\n    }\n}`,
    output: 'STING',
    pitfall: 'Repeatedly writing res += ch inside an O(N) loop degrades runtime to O(N^2).',
  },
  {
    id: 'java-oop',
    title: 'Object-Oriented Java',
    summary: 'Encapsulation, constructors, this keyword, static vs. instance state, and records/POJOs.',
    explanation:
      'Java organizes systems into classes encapsulating private state behind public methods. Static members belong to the shared class definition rather than individual objects. A constructor is a good place to validate an object’s starting state so later methods can rely on its invariants.',
    keyPoints: ['this disambiguates shadow fields in constructors', 'final prevents field reassignment or subclassing', 'Encapsulation validates invariants at object boundaries'],
    code: `class Account {\n    private int balance;\n    Account(int b) { this.balance = Math.max(0, b); }\n    int getBalance() { return balance; }\n}\npublic class Main { public static void main(String[] a) { System.out.println(new Account(500).getBalance()); } }`,
    output: '500',
    pitfall: 'Attempting to access non-static instance variables directly inside static main() fails compilation.',
  },
  {
    id: 'java-inheritance',
    title: 'Inheritance',
    summary: 'extends keyword, super() constructor chaining, method overriding, and @Override checks.',
    explanation:
      'Subclasses extend a single parent class using extends, invoking parent initialization via super(...) and refining behavior cleanly using @Override. The annotation asks the compiler to verify that a method really replaces an inherited method, catching signature typos that would otherwise create a new method.',
    keyPoints: ['Java supports single class inheritance cleanly', '@Override catches typos at compile time', 'Object is the implicit root superclass of all classes'],
    code: `class Base { String tag() { return "Base"; } }\nclass Child extends Base { @Override String tag() { return super.tag() + "->Child"; } }\npublic class Main { public static void main(String[] a) { System.out.println(new Child().tag()); } }`,
    output: 'Base->Child',
    pitfall: 'Reducing visibility when overriding a public parent method (e.g., making it private) is illegal.',
  },
  {
    id: 'java-interfaces',
    title: 'Interfaces',
    summary: 'Behavioral contracts, multiple interface implementation, and functional interfaces + lambdas.',
    explanation:
      'Interfaces specify capabilities without tying implementations to a single parent hierarchy. A class may implement multiple interfaces simultaneously, and single-method interfaces enable Java lambda expressions. Program to the interface when callers need a capability rather than a specific implementation, making alternate implementations easier to test and substitute.',
    keyPoints: ['implements supports multiple contracts cleanly', 'Interfaces suit Strategy and Comparator design patterns', 'Default methods add backward-compatible interface behavior'],
    code: `interface Formatter { String fmt(int x); }\npublic class Main {\n    public static void main(String[] args) {\n        Formatter f = x -> "Score=" + x;\n        System.out.println(f.fmt(98));\n    }\n}`,
    output: 'Score=98',
    pitfall: 'Assuming an interface constructor exists—interfaces cannot be instantiated directly without an implementation or lambda.',
  },
  {
    id: 'java-exceptions',
    title: 'Exception Handling',
    summary: 'Checked vs. unchecked exceptions, try-catch-finally, throw/throws, and try-with-resources.',
    explanation:
      'Checked exceptions (IOException, SQLException) must be declared or caught; unchecked RuntimeExceptions (NullPointerException, IllegalArgumentException) indicate caller bugs or invalid inputs. Handle exceptions at a level that can recover or explain the failure, and use try-with-resources for files and connections that must always close.',
    keyPoints: ['Use try-with-resources for AutoCloseable streams', 'Never swallow exceptions with an empty catch block', 'finally runs cleanup regardless of success/throw'],
    code: `public class Main {\n    public static void main(String[] args) {\n        try {\n            Integer.parseInt("abc");\n        } catch (NumberFormatException e) {\n            System.out.println("Invalid numeric input");\n        }\n    }\n}`,
    output: 'Invalid numeric input',
    pitfall: 'Returning a value from a finally block unexpectedly overrides returns or exceptions thrown in try.',
  },
  {
    id: 'java-collections',
    title: 'Collections Framework',
    summary: 'ArrayList, ArrayDeque, HashSet, TreeSet, HashMap, TreeMap, PriorityQueue, and Comparator.',
    explanation:
      'java.util provides industrial-strength generic collections. Choose ArrayList for dynamic indexed sequences, ArrayDeque for fast stacks/queues, HashSet/HashMap for O(1) lookup, and PriorityQueue for heaps. Match the structure to the dominant operation: frequent middle inserts, ordered keys, and minimum-element retrieval each call for different choices.',
    keyPoints: ['Prefer ArrayDeque over legacy Stack class', 'Pass Comparator lambdas to sort custom objects cleanly', 'getOrDefault avoids verbose null checks in frequency maps'],
    code: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        PriorityQueue<Integer> minHeap = new PriorityQueue<>(Arrays.asList(30, 10, 20));\n        System.out.println("Smallest = " + minHeap.poll());\n    }\n}`,
    output: 'Smallest = 10',
    pitfall: 'Assuming a PriorityQueue iterator prints elements in sorted order—only poll() yields sorted elements.',
  },
  {
    id: 'java-multithreading',
    title: 'Multithreading',
    summary: 'Runnable tasks, Thread lifecycle, synchronized blocks, race conditions, and ExecutorService.',
    explanation:
      'Multithreading runs concurrent units inside shared heap memory. Because multiple threads racing to update shared fields lose increments, synchronization or atomic classes protect critical sections. Keep shared mutable state small, protect each read-modify-write operation consistently, and wait for worker completion when the result is needed.',
    keyPoints: ['Call thread.start(), never thread.run(), to launch an OS thread', 'Prefer Runnable lambdas and ExecutorService pools', 'volatile ensures visibility across CPU caches but not compound atomicity'],
    code: `public class Main {\n    public static void main(String[] args) throws InterruptedException {\n        Thread worker = new Thread(() -> System.out.println("Worker running"));\n        worker.start();\n        worker.join();\n    }\n}`,
    output: 'Worker running',
    pitfall: 'Calling run() directly runs code synchronously on the main thread rather than concurrently.',
  },
  {
    id: 'java-file-handling',
    title: 'File Handling',
    summary: 'BufferedReader, BufferedWriter, Path/Files NIO APIs, and try-with-resources cleanup.',
    explanation:
      'Modern Java NIO (java.nio.file.Files) and try-with-resources simplify buffered reading and deterministic resource closure even when exceptions occur mid-stream. For large inputs, stream or buffer records rather than loading the entire file into memory, and specify how character data is encoded when interoperability matters.',
    keyPoints: ['Always wrap streams inside try (...) for auto-close', 'BufferedReader dramatically outperforms unbuffered FileReader calls', 'Files.readString / readAllLines streamline small text file processing'],
    code: `import java.io.*;\npublic class Main {\n    public static void main(String[] args) throws IOException {\n        BufferedReader br = new BufferedReader(new StringReader("Line1\\nLine2"));\n        System.out.println(br.readLine());\n    }\n}`,
    output: 'Line1',
    pitfall: 'Leaving FileWriter/Streams unclosed leaks file handles and drops trailing buffered bytes.',
  },
  {
    id: 'java-jdbc',
    title: 'JDBC',
    summary: 'DriverManager, Connection, PreparedStatement SQL parameterization, and ResultSet traversal.',
    explanation:
      'JDBC connects Java applications cleanly to relational databases such as MySQL and PostgreSQL. Always use PreparedStatement with ? placeholders instead of concatenating user input. Bind values in placeholder order, close the statement and connection reliably, and group related updates into a transaction when they must succeed together.',
    keyPoints: ['PreparedStatement prevents SQL injection automatically', 'Always close ResultSet, Statement, and Connection with try-with-resources', 'Connection pooling (HikariCP / pool) avoids slow per-request handshakes'],
    code: `// Canonical parameterized JDBC pattern (conceptual snippet)\nString sql = "SELECT full_name FROM students WHERE roll_number = ?";\n// PreparedStatement ps = conn.prepareStatement(sql);\n// ps.setString(1, rollNumber);\nSystem.out.println("Prepared query template: " + sql);`,
    output: 'Prepared query template: SELECT full_name FROM students WHERE roll_number = ?',
    pitfall: 'Concatenating request inputs inside raw Statement strings exposes databases to SQL injection.',
  },
  {
    id: 'java-interview-problems',
    title: 'Coding Interview Problems',
    summary: 'Two-Sum with HashMap, Balanced Parentheses with ArrayDeque, and Kadane’s Subarray pattern.',
    explanation:
      'Classic Java interview tasks pair clean Collection choices with single-pass O(N) logic, verifying edge cases like empty arrays, duplicate values, and overflow cleanly. Before coding, state the invariant—for Two-Sum, for example, the map contains exactly the earlier values already checked—and then test it against a duplicate-value case.',
    keyPoints: ['Track seen indices inside a HashMap for O(N) Two-Sum', 'Use Deque<Character> to match opening/closing brackets', 'Verify constraints before selecting int vs long accumulators'],
    code: `import java.util.*;\npublic class Main {\n    static boolean isBalanced(String s) {\n        Deque<Character> st = new ArrayDeque<>();\n        for (char c : s.toCharArray()) {\n            if (c == '(' || c == '{') st.push(c);\n            else if (st.isEmpty() || (c == ')' && st.pop() != '(') || (c == '}' && st.pop() != '{')) return false;\n        }\n        return st.isEmpty();\n    }\n    public static void main(String[] a) { System.out.println(isBalanced("({()})")); }\n}`,
    output: 'true',
    pitfall: 'Forgetting to verify st.isEmpty() both before pop() AND at the end of the loop.',
  },
];
