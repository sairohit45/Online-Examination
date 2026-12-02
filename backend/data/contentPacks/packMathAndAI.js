/**
 * backend/data/contentPacks/packMathAndAI.js
 * Reviewed educational packs for Engineering Mathematics, Probability,
 * Artificial Intelligence, Machine Learning, Data Science & Deep Learning,
 * including ML Sandbox Python coding challenges.
 */
'use strict';

module.exports = [
  {
    batch: 'batch-3-math-foundations',
    subjectSlug: 'linear-algebra-multivariable-calculus',
    unitNumber: 2,
    topicMatch: 'Eigen values',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Eigenvalues lambda and eigenvectors v satisfy A*v = lambda*v, revealing invariant scaling directions under linear transformation A. Spectral decomposition and Cayley-Hamilton directly power Principal Component Analysis (PCA), PageRank, and stability of differential systems.',
      learningObjectives: [
        'Solve characteristic equation det(A - lambda*I) = 0 and find eigenspaces',
        'Verify Cayley-Hamilton Theorem and apply it to compute A^(-1) and high powers A^k cleanly',
        'Diagonalize A = P * D * P^(-1) when n linearly independent eigenvectors exist',
      ],
      prerequisites: ['Matrix determinants, cofactors, linear independence'],
      detailedExplanation:
        'For an n x n matrix A, non-zero vector v is an eigenvector iff (A - lambda*I)v = 0, which holds iff det(A - lambda*I) = 0. Useful invariant sanity checks for exams: Sum(eigenvalues) = Trace(A) and Product(eigenvalues) = det(A)!\n\nIntermediate Depth — Cayley-Hamilton Theorem: Every square matrix satisfies its own characteristic polynomial p(A) = 0. Rearranging a polynomial A^3 + c2*A^2 + c1*A + c0*I = 0 by multiplying by A^(-1) (when det(A) = +-c0 != 0) expresses A^(-1) strictly in terms of A^2, A, I—faster and cleaner than Gauss-Jordan on 3x3 exam matrices.',
      importantDefinitions: [
        { term: 'Characteristic Polynomial', definition: 'Degree-n polynomial p(lambda) = det(A - lambda*I) whose roots are eigenvalues.' },
        { term: 'Diagonalizable Matrix', definition: 'Matrix similar to a diagonal matrix D (holds whenever all n eigenvalues are distinct or geometric = algebraic multiplicity for all).' },
      ],
      keyConcepts: [
        'Check Trace(A) == Sum(lambda_i) and det(A) == Prod(lambda_i) to catch arithmetic mistakes immediately!',
        'Real symmetric matrices (A = A^T) ALWAYS have real eigenvalues and mutually orthogonal eigenvectors',
      ],
      stepByStepExplanation:
        '1. Write det(A - lambda*I) = 0 and expand characteristic cubic/quadratic.\n2. Substitute lambda = A to verify p(A) = 0.\n3. Multiply by A^(-1) and isolate A^(-1) if det(A) != 0.',
      diagramSpecs: [
        {
          title: 'Spectral Geometry: A*v = lambda*v',
          type: 'ascii',
          caption: 'Eigenvector v changes length by factor lambda without rotating off its span',
          source:
            'v  ----(Transform A)----> lambda * v (collinear!)\n' +
            'u  ----(Transform A)----> A*u (rotated off original line)',
        },
      ],
      realWorldApplications: [
        'PCA covariance eigenvectors (maximum-variance data projection axes)',
        'Google PageRank dominant eigenvector of the web link Markov matrix',
      ],
      commonMistakes: [
        'Accepting the zero vector v = [0, 0, ...] as an eigenvector (by definition v != 0)',
        'Assuming repeated eigenvalues are never diagonalizable (only defective matrices with fewer independent eigenvectors fail)',
      ],
      importantPoints: ['Symmetric covariance matrices are positive semi-definite -> all eigenvalues >= 0'],
      revisionNotes: 'Trace = Sum(lambda); Det = Prod(lambda). A^(-1) via Cayley-Hamilton whenever det(A) != 0.',
      summary: 'Eigenvalues and Cayley-Hamilton underpin matrix powers, diagonalization, and dimensionality reduction in AI/DS.',
    },
    examples: [
      {
        exampleType: 'numerical',
        title: 'Eigenvalues & Cayley-Hamilton Inverse for 2x2 Matrix',
        problemStatement: 'Given A = [[4, 1], [2, 3]], find eigenvalues and A^(-1) using Cayley-Hamilton.',
        solutionSteps:
          'Trace = 4+3 = 7, det = 12-2 = 10.\nCharacteristic eq: lambda^2 - 7*lambda + 10 = 0 -> (lambda - 5)(lambda - 2) = 0 -> eigenvalues 5, 2.\nBy Cayley-Hamilton: A^2 - 7A + 10I = 0 => 10*A^(-1) = 7I - A => A^(-1) = (1/10) * [[3, -1], [-2, 4]].',
        expectedOutput: 'Eigenvalues {5, 2}; A^(-1) = [[0.3, -0.1], [-0.2, 0.4]]',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'A 3x3 matrix has trace 9, determinant 24, and two eigenvalues equal to 2 and 3. What is the third eigenvalue?',
        explanation: 'Sum of eigenvalues equals Trace = 9 -> third eigenvalue = 9 - (2 + 3) = 4 (check product: 2*3*4 = 24 = det).',
        options: [
          { text: '1', isCorrect: false },
          { text: '4', isCorrect: true },
          { text: '5', isCorrect: false },
          { text: '6', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-3-math-foundations',
    subjectSlug: 'discrete-mathematics',
    unitNumber: 1,
    topicMatch: 'Propositional Calculus',
    difficulty: 'Beginner',
    content: {
      introduction:
        'Propositional and Predicate Logic formalize truth-functional reasoning, CNF/DNF canonical forms, and sound rules of inference essential for digital circuits, SQL query predicates, and automated theorem proving.',
      learningObjectives: [
        'Construct truth tables and simplify compound propositions using logical equivalences and De Morgans Laws',
        'Convert formulas cleanly into Disjunctive Normal Form (DNF) and Conjunctive Normal Form (CNF)',
        'Prove argument validity via Modus Ponens, Modus Tollens, Resolution, and Contradiction',
      ],
      prerequisites: ['Basic set notation'],
      detailedExplanation:
        'Conditional p -> q (material implication) is FALSE ONLY when p is TRUE and q is FALSE; logically p -> q === ~p OR q. Contrapositive (~q -> ~p) is ALWAYS logically equivalent to p -> q, whereas Converse (q -> p) and Inverse (~p -> ~q) are NOT equivalent to p -> q!\n\nIntermediate Depth — Normal Forms & Predicate Quantifiers:\n- DNF is an OR of AND-clauses (minterms in digital logic); CNF is an AND of OR-clauses (maxterms / SAT solver input format).\n- Predicate quantifiers: ~(forall x P(x)) === exists x ~P(x); beware quantifier swap order! "forall x exists y Loves(x,y)" is far weaker than "exists y forall x Loves(x,y)".',
      importantDefinitions: [
        { term: 'Tautology', definition: 'Compound proposition that evaluates to TRUE under every possible truth assignment.' },
        { term: 'Contrapositive', definition: '~q -> ~p, always logically equivalent to p -> q.' },
      ],
      keyConcepts: [
        'p -> q === ~p v q === ~q -> ~p',
        'Resolution rule ((p v q) and (~p v r) |= (q v r)) powers Prolog and SAT solvers',
      ],
      stepByStepExplanation:
        'To test validity of Premises -> Conclusion: assume Conclusion FALSE, assign forced truth values across premises, and check for contradiction (Indirect Proof / Rule CP).',
      diagramSpecs: [
        {
          title: 'Implication Equivalence Square',
          type: 'ascii',
          caption: 'p -> q matches Contrapositive; Converse matches Inverse',
          source:
            'p -> q   <===EQUIV===>   ~q -> ~p (Contrapositive)\n' +
            '  |  (NOT equiv)            |\n' +
            'q -> p   <===EQUIV===>   ~p -> ~q (Inverse)',
        },
      ],
      realWorldApplications: ['Database SQL WHERE optimizations and Boolean SAT verification in hardware design'],
      commonMistakes: [
        'Treating `if p then q` converse `q -> p` as logically equivalent to `p -> q`',
        'Negating `forall x (P(x) -> Q(x))` incorrectly as `exists x (P(x) -> ~Q(x))`; correct negation is `exists x (P(x) AND ~Q(x))`!',
      ],
      importantPoints: ['~(forall x P(x)) === exists x ~P(x)'],
      revisionNotes: 'p->q === ~p v q; Negate (p->q) = p ^ ~q! Quantifier flip moves negation inside.',
      summary: 'Logical equivalences, normal forms, and inference rules formalize sound mathematical proof.',
    },
    examples: [
      {
        exampleType: 'worked',
        title: 'Equivalence Reduction via De Morgan Laws',
        problemStatement: 'Simplify `~((p -> q) ^ p)` step by step.',
        solutionSteps:
          'Rewrite p -> q as (~p v q): `~((~p v q) ^ p)`\nApply distributive absorption: (~p ^ p) v (q ^ p) = False v (p ^ q) = (p ^ q).\nNegate result: ~(p ^ q) === ~p v ~q.',
        expectedOutput: '~p v ~q',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'What is the logical negation of the statement "Every engineering student knows C or Python"?',
        explanation: 'Negating forall x (C(x) v P(x)) gives exists x ~(C(x) v P(x)) === exists x (~C(x) ^ ~P(x)).',
        options: [
          { text: 'No engineering student knows C or Python', isCorrect: false },
          { text: 'At least one engineering student knows neither C nor Python', isCorrect: true },
          { text: 'Every engineering student knows neither C nor Python', isCorrect: false },
          { text: 'Some engineering students know both C and Python', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-4-ai-ds',
    subjectSlug: 'machine-learning',
    unitNumber: 2,
    topicMatch: 'Decision Tree Learning',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Decision Trees partition feature space hierarchically via orthogonal axis-aligned splits chosen greedily by maximizing Information Gain (entropy reduction) or minimizing Gini Impurity.',
      learningObjectives: [
        'Compute Shannon Entropy H(S) and Information Gain IG(S, A) cleanly for ID3 splits',
        'Explain inductive bias (Occams Razor favoring short trees) and overfitting under deep leaf growth',
        'Apply reduced-error and cost-complexity pruning to generalize across unseen test data',
      ],
      prerequisites: ['Probability distributions and logarithms (base 2)'],
      detailedExplanation:
        'For binary target set S with positive ratio p+ and negative ratio p-, Shannon Entropy is:\n  H(S) = -p+ log2(p+) - p- log2(p-)\nspanning [0, 1] bits (0 = pure class, 1 = 50/50 maximum impurity). Information Gain of splitting S on attribute A with values V(A) is:\n  IG(S, A) = H(S) - sum_{v in V(A)} (|S_v| / |S|) * H(S_v).\nID3 greedily selects the attribute maximizing IG at every node.\n\nAdvanced Depth — Overfitting & Pruning: Unconstrained trees memorize label noise cleanly at 100% training accuracy while failing test data (high variance). Remedies include pre-pruning (max_depth, min_samples_leaf), post-pruning (reduced-error pruning against validation holdout), or averaging decorrelated trees in Random Forests.',
      importantDefinitions: [
        { term: 'Entropy H(S)', definition: 'Information-theoretic measure of target class impurity in subset S (bits).' },
        { term: 'Information Gain', definition: 'Expected reduction in target entropy caused by partitioning S according to attribute A.' },
      ],
      keyConcepts: [
        'IG favors many-valued attributes like StudentID unless normalized via Gain Ratio (C4.5)',
        'No feature scaling is required for axis-aligned decision tree splits!',
      ],
      stepByStepExplanation:
        '1. Calculate root Entropy H(S).\n2. For each candidate feature A, group rows by value v, calculate subset entropy H(Sv), and subtract weighted average from H(S).\n3. Pick highest IG attribute as split root and recurse until pure or depth limit.',
      diagramSpecs: [
        {
          title: 'ID3 Entropy Split Pipeline',
          type: 'ascii',
          caption: 'Selecting root split minimizing weighted child entropy',
          source:
            '      [Root S: H=0.94] (Outlook? -> IG=0.247 WINS)\n' +
            '       /       |         \\\n' +
            '  [Sunny]   [Overcast]  [Rain]\n' +
            '  (split)   [YES 100%]  (split)',
        },
      ],
      realWorldApplications: ['Credit risk scoring (white-box explainability) and Random Forest / XGBoost tabular modeling'],
      commonMistakes: [
        'Splitting directly on unique ID columns (high IG = max, zero test generalization!)',
      ],
      importantPoints: ['Gini = 1 - sum(p_i^2) avoids log2 computation and scales similarly to Entropy in CART'],
      revisionNotes: 'H(pure)=0, H(50/50)=1; IG = H(parent) - weighted H(children). Prune to curb variance.',
      summary: 'Interpretable entropy-driven trees power both standalone diagnostics and state-of-the-art tabular ensembles.',
    },
    examples: [
      {
        exampleType: 'numerical',
        title: 'Shannon Entropy & Information Gain Split Calculation',
        problemStatement: 'Root S has 6 Yes, 2 No. Attribute X splits S into Left(4 Yes, 0 No) and Right(2 Yes, 2 No). Compute IG(S, X).',
        solutionSteps:
          'H(S) = -(6/8)log2(6/8) - (2/8)log2(2/8) = -0.75*(-0.415) - 0.25*(-2) = 0.811 bits.\nH(Left) = 0 (pure!). H(Right) = 1.0 (2/2 tie).\nWeighted child entropy = (4/8)*0 + (4/8)*1.0 = 0.50.\nIG(S, X) = 0.811 - 0.50 = 0.311 bits.',
        expectedOutput: 'IG(S, X) = 0.311 bits',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'What is the binary Shannon Entropy `H(S)` when subset `S` contains 12 positive and 0 negative examples?',
        explanation: 'A pure node has zero uncertainty/impurity -> H(S) = -1 * log2(1) = 0 bits.',
        options: [
          { text: '1.0', isCorrect: false },
          { text: '0.0', isCorrect: true },
          { text: '0.5', isCorrect: false },
          { text: 'Undefined', isCorrect: false },
        ],
      },
    ],
    codingProblems: [
      {
        slug: 'ml-decision-tree-iris',
        title: 'Train & Evaluate Decision Tree Classifier in Python ML Sandbox',
        difficulty: 'Easy',
        executionEngine: 'ml_sandbox',
        mlDomain: 'ML',
        problemDescription:
          'Using scikit-learn load_iris, split the dataset (test_size=0.2, random_state=42), fit a DecisionTreeClassifier(max_depth=3, random_state=42), and print test accuracy formatted to 2 decimals.',
        inputFormat: 'No stdin required; uses built-in sklearn.datasets.load_iris.',
        outputFormat: 'Accuracy: <value>',
        constraintsText: 'Executed securely inside Python ML sandbox.',
        sampleInput: '',
        sampleOutput: 'Accuracy: 1.00',
        exampleExplanation: 'Depth-3 tree separates Iris classes cleanly on test split.',
        supportedLanguages: ['python'],
        starterCode: {
          python:
            'from sklearn.datasets import load_iris\n' +
            'from sklearn.model_selection import train_test_split\n' +
            'from sklearn.tree import DecisionTreeClassifier\n' +
            'from sklearn.metrics import accuracy_score\n\n' +
            '# TODO: fit DecisionTreeClassifier(max_depth=3, random_state=42) and print Accuracy: X.XX\n',
        },
        testCases: [
          { isHidden: false, input: '', expected: 'Accuracy: 1.00' },
        ],
      },
    ],
  },

  {
    batch: 'batch-4-ai-ds',
    subjectSlug: 'machine-learning',
    unitNumber: 3,
    topicMatch: 'Support Vector Machines',
    difficulty: 'Advanced',
    content: {
      introduction:
        'Support Vector Machines (SVMs) construct the maximum-margin separating hyperplane in feature space, formulating a convex Quadratic Program solved via Lagrange duality and non-linear Kernel Tricks.',
      learningObjectives: [
        'Derive the maximum margin objective min (1/2)||w||^2 subject to y_i(w.x_i + b) >= 1',
        'Explain Soft-Margin slack parameter C bias-variance trade-off',
        'Apply RBF and Polynomial Kernel functions K(x, z) without explicit high-dimensional mapping',
      ],
      prerequisites: ['Vector dot products, hyperplane geometry, Lagrange multipliers'],
      detailedExplanation:
        'For linearly separable points, infinitely many planes achieve 0 training error, yet only ONE maximizes geometric margin 2 / ||w|| to nearest boundary points (the Support Vectors). Maximizing margin minimizes ||w||^2 / 2. With noisy overlap, Soft-Margin SVM adds slack xi_i >= 0 and penalty C * sum(xi_i): large C behaves like hard margin (risk overfitting); small C tolerates margin errors for wider generalization.\n\nAdvanced Depth — Kernel Trick: Dual formulation relies strictly on inner products <x_i, x_j>. Replacing <phi(x_i), phi(x_j)> with valid Mercer Kernel K(x_i, x_j) such as RBF exp(-gamma * ||x_i - x_j||^2) classifies non-linear circles/spirals efficiently without computing infinite-dimensional coordinates.',
      importantDefinitions: [
        { term: 'Support Vectors', definition: 'Subset of training instances lying on or inside the margin (alpha_i > 0) solely governing the boundary.' },
        { term: 'Mercer Kernel', definition: 'Symmetric positive semi-definite function K(x,z) representing a valid RKHS dot product.' },
      ],
      keyConcepts: [
        'Feature scaling (StandardScaler) is mandatory before training RBF/Poly SVMs',
        'Removing non-support vectors (alpha_i == 0) does NOT alter the SVM decision boundary!',
      ],
      stepByStepExplanation:
        '1. Standardize features.\n2. Tune regularization C and RBF bandwidth gamma via cross-validation grid search.\n3. Inspect support_vectors_ count.',
      diagramSpecs: [
        {
          title: 'Maximum-Margin Hyperplane & Support Vectors',
          type: 'ascii',
          caption: 'Margin width 2/||w|| determined strictly by boxed boundary points',
          source:
            '  +  +      |          |\n' +
            '    [+] <---w.x+b=+1   |   [-]   -\n' +
            '  +         |   w.x+b=0|   w.x+b=-1\n' +
            '            |<--2/||w|>|',
        },
      ],
      realWorldApplications: ['High-dimensional text spam filtering and bioinformatics protein classification'],
      commonMistakes: ['Training RBF SVM on unscaled millimeter-vs-kilometer features'],
      importantPoints: ['Convex QP guarantees global optimum without local-minima traps'],
      revisionNotes: 'Margin = 2/||w||; large C = narrow fit (low bias, high variance); small C = wide soft margin.',
      summary: 'SVMs combine convex margin maximization with implicit kernel embeddings for strong small-to-medium dataset accuracy.',
    },
    examples: [
      {
        exampleType: 'worked',
        title: 'Geometric Margin Calculation',
        problemStatement: 'Separating line is 3x1 + 4x2 - 5 = 0. What is the distance margin to boundary hyperplanes +-1?',
        solutionSteps: 'Norm ||w|| = sqrt(3^2 + 4^2) = 5. Total margin width = 2 / ||w|| = 2 / 5 = 0.4.',
        expectedOutput: 'Total margin = 0.4 units (half-margin 0.2)',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Medium',
        marks: 1,
        questionText: 'In Soft-Margin SVM, increasing regularization constant `C` toward infinity causes what behavior?',
        explanation: 'Large C heavily penalizes slack errors xi_i, forcing a narrow hard-margin boundary with lower bias and higher risk of overfitting.',
        options: [
          { text: 'Wider margin tolerating more misclassifications', isCorrect: false },
          { text: 'Narrower margin minimizing training errors (higher variance / overfitting risk)', isCorrect: true },
          { text: 'Drops all support vectors to zero', isCorrect: false },
          { text: 'Forces RBF gamma to 0', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-4-ai-ds',
    subjectSlug: 'probability-and-statistics',
    unitNumber: 2,
    topicMatch: 'Probability Distributions',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Discrete (Binomial, Poisson) and Continuous (Normal, Exponential) probability distributions model real-world random arrivals, defect rates, component lifetimes, and Central Limit sample means.',
      learningObjectives: [
        'Apply Binomial B(n, p), Poisson P(lambda), Normal N(mu, sigma^2), and Exponential Exp(lambda) PDF/PMF formulas',
        'Use Z-score standardization Z = (X - mu)/sigma to compute Gaussian tail probabilities',
        'Apply the Central Limit Theorem to sampling distribution of sample means X_bar',
      ],
      prerequisites: ['Random variables, expectation, variance'],
      detailedExplanation:
        'Key Engineering Distributions:\n1. Binomial(n, p): Exact k successes in n independent Bernoulli trials: P(X=k) = C(n,k) p^k (1-p)^(n-k); E[X]=np, Var(X)=np(1-p).\n2. Poisson(lambda): Rare count events in fixed interval as n->inf, np->lambda: P(X=k) = e^(-lambda) lambda^k / k!; E[X] = Var(X) = lambda.\n3. Normal N(mu, sigma^2): Bell-curve density symmetric around mu; 68-95-99.7 rule within +-1, 2, 3 sigma.\n4. Central Limit Theorem (CLT): For n >= 30 i.i.d. observations with finite variance, sample mean X_bar approaches N(mu, sigma^2 / n)!',
      importantDefinitions: [
        { term: 'Standard Error', definition: 'Standard deviation of the sample mean distribution: sigma / sqrt(n).' },
      ],
      keyConcepts: [
        'Poisson Mean and Variance are IDENTICAL (lambda)',
        'Exponential distribution is the ONLY memoryless continuous lifetime distribution: P(T > s+t | T > s) = P(T > t)',
      ],
      stepByStepExplanation:
        'Standardize X ~ N(mu, sigma^2) -> Z = (x - mu) / sigma, then read standard Normal table Phi(z).',
      diagramSpecs: [
        {
          title: 'Poisson vs Normal & Memoryless Exponential',
          type: 'ascii',
          caption: 'Rare Discrete Counts -> Poisson(lambda); Mean of n Samples -> Normal CLT',
          source: 'Bernoulli -> Binomial(n,p) --[n large, p small]--> Poisson(np)\nSamples X_i --[mean X_bar, CLT n>=30]--> Normal(mu, sigma^2/n)',
        },
      ],
      realWorldApplications: ['Web server request queue modeling (Poisson arrivals) and A/B test hypothesis confidence intervals (CLT)'],
      commonMistakes: ['Dividing by sigma instead of Standard Error sigma/sqrt(n) in sample-mean Z tests!'],
      importantPoints: ['Variance scales quadratically: Var(aX + b) = a^2 * Var(X)'],
      revisionNotes: 'Binomial E=np; Poisson E=Var=lambda; Normal Z=(X-mu)/sigma; CLT SE = sigma/sqrt(n).',
      summary: 'Parametric distributions connect probabilistic theory cleanly to hypothesis tests and confidence estimation.',
    },
    examples: [
      {
        exampleType: 'numerical',
        title: 'Poisson Server Failure Calculation',
        problemStatement: 'Requests arrive randomly at mean rate lambda = 2 errors/hour. Find P(exactly 0 errors in an hour).',
        solutionSteps: 'P(X = 0) = e^(-2) * 2^0 / 0! = e^(-2) = 0.1353 (13.53%).',
        expectedOutput: '0.1353',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'For a Poisson random variable X with parameter lambda = 5, what are E[X] and Var(X)?',
        explanation: 'Both the mean and variance of a Poisson(lambda) distribution equal lambda = 5.',
        options: [
          { text: 'Mean = 5, Variance = 25', isCorrect: false },
          { text: 'Mean = 5, Variance = 5', isCorrect: true },
          { text: 'Mean = 25, Variance = 5', isCorrect: false },
          { text: 'Mean = 5, Variance = sqrt(5)', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-4-ai-ds',
    subjectSlug: 'neural-networks-deep-learning',
    unitNumber: 5,
    topicMatch: 'Convolutional Networks',
    difficulty: 'Advanced',
    content: {
      introduction:
        'Convolutional Neural Networks (CNNs) exploit local spatial connectivity, weight-sharing kernels, and hierarchical pooling across landmark architectures (LeNet, AlexNet, VGG, ResNet) for image recognition and vision.',
      learningObjectives: [
        'Compute exact output feature-map spatial dimensions using (W - K + 2P)/S + 1',
        'Explain parameter sharing and translational equivariance over dense MLPs',
        'Trace how ResNet residual skip connections y = F(x) + x overcome vanishing gradients in ultra-deep nets',
      ],
      prerequisites: ['Backpropagation, matrix convolutions'],
      detailedExplanation:
        'A dense MLP on a 224x224x3 RGB image creates ~150k inputs per single hidden neuron—prohibitive parameters and zero shift invariance. A 2D Conv layer slides C_out kernels of size K x K x C_in across space with stride S and zero-padding P:\n  H_out = floor((H_in - K + 2P) / S) + 1.\nTotal learnable weights = (K * K * C_in + 1) * C_out (independent of image resolution!).\n\nLandmark Evolutions:\n- LeNet-5 (1998): 5x5 conv + avg pool for MNIST digits.\n- AlexNet (2012): ReLU + Dropout + GPU training.\n- VGG-16: Deep stacks of small 3x3 kernels (matching 5x5/7x7 receptive field with fewer params).\n- ResNet (2015): Skip identity shortcut `H(x) = F(x) + x` gives gradient highways directly backward during backprop, solving degradation beyond 100+ layers.',
      importantDefinitions: [
        { term: 'Receptive Field', definition: 'Input pixel region influencing one downstream activation map cell.' },
        { term: 'Residual Block', definition: 'Skip-connection module computing F(x) + x so layers learn residual deltas cleanly.' },
      ],
      keyConcepts: [
        'Two stacked 3x3 convolutions cover a 5x5 effective receptive field using 18 weights/channel vs 25',
        'MaxPooling cuts spatial HxW by 4x cleanly without adding learnable parameters',
      ],
      stepByStepExplanation:
        'Output size for 32x32 input, 3x3 kernel, padding=1, stride=1 -> (32 - 3 + 2)/1 + 1 = 32 (Same padding!).',
      diagramSpecs: [
        {
          title: 'ResNet Residual Identity Block',
          type: 'ascii',
          caption: 'Gradient flows unimpeded through + x skip highway during backpropagation',
          source:
            '  x ---> [3x3 Conv -> BN -> ReLU -> 3x3 Conv -> BN] --- (+ Add) ---> ReLU\n' +
            '  |                                                       ^\n' +
            '  +---------------------(Identity Skip x)-----------------+',
        },
      ],
      realWorldApplications: ['Medical X-ray segmentation, autonomous lane perception, and OCR document capture'],
      commonMistakes: ['Forgetting to include bias terms or channel depth C_in when counting CNN parameters'],
      importantPoints: ['Global Average Pooling replaces gigantic FC tail layers in modern CNNs to slash overfitting'],
      revisionNotes: 'Out = floor((W-K+2P)/S)+1. ResNet y = F(x)+x cures degradation; VGG prefers stacked 3x3 kernels.',
      summary: 'Weight-shared convolutions plus residual skip connections unlock accurate, trainable visual hierarchies.',
    },
    examples: [
      {
        exampleType: 'numerical',
        title: 'CNN Feature Map Output & Parameter Count',
        problemStatement: 'Input is 64x64x3. Apply 16 filters of 5x5 with padding P=0, stride S=1. Find output shape and total weights+bias.',
        solutionSteps: 'Spatial dims = (64 - 5 + 0)/1 + 1 = 60 -> output shape (60, 60, 16).\nParameters = ((5 * 5 * 3) + 1) * 16 = 76 * 16 = 1,216 parameters.',
        expectedOutput: 'Shape (60, 60, 16); 1,216 parameters',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Medium',
        marks: 1,
        questionText: 'Applying a 3x3 convolution with stride 2 and zero-padding P=1 on a 28x28 feature map yields what spatial dimensions?',
        explanation: 'floor((28 - 3 + 2*1) / 2) + 1 = floor(27/2) + 1 = 13 + 1 = 14 -> 14x14.',
        options: [
          { text: '28 x 28', isCorrect: false },
          { text: '14 x 14', isCorrect: true },
          { text: '13 x 13', isCorrect: false },
          { text: '15 x 15', isCorrect: false },
        ],
      },
    ],
  },
];
