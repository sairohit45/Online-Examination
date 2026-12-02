/**
 * backend/data/contentPacks/packElectronicsAndHumanities.js
 * Reviewed educational packs completing every browse category: Software Engineering,
 * Cloud Computing, DevOps, Applied Physics, Data Science & MEFA.
 */
'use strict';

module.exports = [
  {
    batch: 'batch-6-se-cloud-physics-hm',
    subjectSlug: 'software-engineering',
    unitNumber: 3,
    topicMatch: 'UML',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Good software architecture minimizes inter-module dependencies (Low Coupling) while keeping responsibilities inside each module tightly focused (High Cohesion). UML diagrams standardize visual communication across structural classes and runtime interactions.',
      learningObjectives: [
        'Evaluate software modularity cleanly via High Cohesion and Low Coupling',
        'Differentiate Structural (Class, Component) vs Behavioral (Use Case, Sequence) UML diagrams',
        'Draw association, aggregation (hollow diamond), and composition (filled diamond) links accurately',
      ],
      prerequisites: ['OOP classes/interfaces and Requirements Engineering SRS'],
      detailedExplanation:
        'Modularity decomposes complex systems into independently testable units:\n- Cohesion (intra-module strength, best -> worst): Functional > Sequential > Communicational > Procedural > Temporal > Logical > Coincidental.\n- Coupling (inter-module dependence, best -> worst): Data < Stamp < Control < External < Common (global state) < Content.\n\nUML Relationship Cheat Sheet:\n- Association: General "uses/knows" link.\n- Aggregation (hollow diamond `o---`): Weak whole-part ("Department o--- Professor" — Professor outlives Department deletion).\n- Composition (filled diamond `*---`): Strong ownership ("House *--- Room" — destroying House destroys Rooms).',
      importantDefinitions: [
        { term: 'High Cohesion', definition: 'Single module performs one crisp, unified responsibility cleanly.' },
        { term: 'Low Coupling', definition: 'Modules depend only via narrow well-defined data interfaces without sharing hidden globals.' },
      ],
      keyConcepts: [
        'Target ALWAYS High Cohesion + Low Coupling',
        'Sequence diagrams capture chronological lifelines (vertical time top-to-bottom); Use Case captures actor goals',
      ],
      stepByStepExplanation: 'Identify nouns for Class candidates, verbs for Operations/Sequence messages, and ownership lifetime for Aggregation vs Composition.',
      diagramSpecs: [
        {
          title: 'UML Sequence Diagram Lifeline Flow',
          type: 'ascii',
          caption: 'Chronological REST login sequence across Student, API, and DB',
          source:
            'Student          API Controller        AuthService           MySQL\n' +
            '   |---POST /login--->|                     |                   |\n' +
            '   |                  |--verifyPassword()-->|                   |\n' +
            '   |                  |                     |--SELECT user----->|\n' +
            '   |                  |                     |<--row + hash------|\n' +
            '   |<---200 JWT-------|<--JWT Token---------|                   |',
        },
      ],
      realWorldApplications: ['Microservice bounded-context design and enterprise API sequence documentation'],
      commonMistakes: ['Swapping Aggregation (weak shared lifecycle) and Composition (exclusive owned lifecycle)'],
      importantPoints: ['Use Case `<<include>>` is mandatory sub-step; `<<extend>>` is conditional optional extension'],
      revisionNotes: 'Aim: Functional Cohesion + Data Coupling! Filled diamond = Composition (dies together).',
      summary: 'High-cohesion, low-coupling UML blueprints lower maintenance cost before writing code.',
    },
    examples: [
      {
        exampleType: 'conceptual',
        title: 'UML Class Multiplicities for University Exam Schema',
        problemStatement: 'Represent "One Department manages 0..* Exams; Each Exam contains 1..* Questions".',
        solutionSteps: 'Department `1` ---- `0..*` Exam (Association)\nExam `1` <*>---- `1..*` Question (Composition if questions belong strictly to that exam config lifecycle).',
        expectedOutput: 'Department (1) -- (0..*) Exam *-- (1..*) Question',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'Which combination represents ideal modular software engineering design?',
        explanation: 'Ideal modular systems exhibit High Cohesion within each module and Low Coupling between modules.',
        options: [
          { text: 'Low Cohesion and High Coupling', isCorrect: false },
          { text: 'High Cohesion and Low Coupling', isCorrect: true },
          { text: 'Coincidental Cohesion and Content Coupling', isCorrect: false },
          { text: 'Global Shared Coupling', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-6-se-cloud-physics-hm',
    subjectSlug: 'cloud-computing',
    unitNumber: 2,
    topicMatch: 'Virtualization',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Virtualization decouples physical hardware from OS instances using a Hypervisor (VMM), enabling elastic multi-tenant cloud provisioning, live VM migration, and resource isolation.',
      learningObjectives: [
        'Compare Type-1 Bare-Metal Hypervisors (Xen, ESXi, KVM) vs Type-2 Hosted Hypervisors',
        'Distinguish Full Virtualization, Paravirtualization, Hardware-Assisted (VT-x), and OS Containers (Docker)',
        'Trace Pre-Copy Live VM Migration pages across shared storage',
      ],
      prerequisites: ['OS kernel/user protection rings and virtual memory paging'],
      detailedExplanation:
        'In classical x86 systems, OS kernels expect Ring 0 privilege. Type-1 Hypervisors run directly on physical metal in root Ring 0 hosting isolated guest VMs cleanly (e.g., AWS Nitro/KVM, VMware ESXi). Type-2 Hypervisors (VirtualBox) run atop a host OS causing extra context hops.\n\nContainers vs VMs: VMs virtualize an entire guest OS + virtual hardware kernel per instance (GB footprint, strong kernel isolation), whereas Linux Containers (Docker) share ONE host OS kernel via Namespaces (PID/NET/MNT isolation) and cgroups (CPU/RAM caps), booting in milliseconds!',
      importantDefinitions: [
        { term: 'Hypervisor (VMM)', definition: 'Abstraction layer multiplexing physical CPU, RAM, and I/O across concurrent isolated virtual machines.' },
        { term: 'Live Migration', definition: 'Moving an active running VM from Host A to Host B with sub-second downtime via iterative memory pre-copy.' },
      ],
      keyConcepts: [
        'Type-1 runs on bare metal (production datacenters); Type-2 runs over host OS (laptop testing)',
        'Containers share host OS kernel -> lighter/faster boot than VMs',
      ],
      stepByStepExplanation: '1. Hypervisor traps privileged guest instructions (or runs VT-x non-root guest mode).\n2. Extended Page Tables translate Guest Virtual -> Guest Physical -> Host Physical addresses.',
      diagramSpecs: [
        {
          title: 'Type-1 VM Stack vs Shared-Kernel Container Stack',
          type: 'ascii',
          caption: 'Why Containers boot in milliseconds compared to full Guest OS VMs',
          source:
            'Virtual Machines:                 Containers (Docker):\n' +
            '[App A][App B]                    [App A][App B]\n' +
            '[Guest OS][Guest OS]              [Namespace/cgroup Engine]\n' +
            '[Type-1 Hypervisor]               [Shared Host OS Kernel]\n' +
            '[Physical Hardware]               [Physical Hardware]',
        },
      ],
      realWorldApplications: ['AWS EC2 Xen/Nitro isolation and Kubernetes containerized microservice autoscaling'],
      commonMistakes: ['Assuming Docker containers each run their own full Linux kernel like KVM VMs'],
      importantPoints: ['IaaS exposes virtual hardware (EC2), PaaS exposes managed runtime (App Engine), SaaS exposes end apps'],
      revisionNotes: 'Type-1 = Bare metal; Type-2 = Host OS. VMs = Full Guest OS; Containers = Namespaces + cgroups on shared kernel.',
      summary: 'Hardware virtualization and lightweight containerization form the execution fabric of modern cloud providers.',
    },
    examples: [
      {
        exampleType: 'conceptual',
        title: 'Selecting Between VM & Container Deployments',
        problemStatement: 'Choose deployment isolation for (a) running untrusted kernel modules vs (b) autoscaling 200 stateless Node.js APIs.',
        solutionSteps: '(a) Untrusted OS kernels require VM Type-1 isolation (shared kernel container risks kernel exploit escalation).\n(b) 200 homogeneous Node.js microservices gain huge density and <1s startup via Containers.',
        expectedOutput: '(a) Type-1 VM; (b) Containers + Kubernetes',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'Which Linux kernel features underpin Docker containers to isolate process IDs and limit RAM/CPU without running separate guest OS kernels?',
        explanation: 'Linux Namespaces isolate views (PID, network, mounts) while cgroups meter and cap CPU/memory quotas.',
        options: [
          { text: 'Extended Page Tables (EPT) only', isCorrect: false },
          { text: 'Linux Namespaces and Control Groups (cgroups)', isCorrect: true },
          { text: 'BIOS Binary Translation', isCorrect: false },
          { text: 'MBR Swap Partitions', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-6-se-cloud-physics-hm',
    subjectSlug: 'applied-physics',
    unitNumber: 1,
    topicMatch: 'Quantum Mechanics',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Quantum Mechanics replaces deterministic classical trajectories with de-Broglie matter waves, probability amplitude wavefunctions |psi|^2, Heisenberg uncertainty bounds, and quantized energy eigenstates governing semiconductor band gaps.',
      learningObjectives: [
        'Compute de-Broglie wavelength lambda = h / p for accelerated electrons cleanly',
        'Solve time-independent Schrodinger equation for an infinite 1D potential well yielding quantized En',
        'Interpret Kronig-Penney periodic crystal potentials forming conduction, valence, and forbidden energy bands',
      ],
      prerequisites: ['Calculus differential equations and electrostatics (eV energy units)'],
      detailedExplanation:
        'de-Broglie proposed matter exhibits wavelength lambda = h / (m*v) = h / sqrt(2*m*q*V). For an electron accelerated across V volts: lambda = 12.27 / sqrt(V) Angstroms! Davisson and Germers nickel-crystal electron diffraction experiment confirmed wave interference directly.\n\n1D Infinite Potential Box (width L): Requiring psi(0) = psi(L) = 0 yields discrete standing wavefunctions psi_n(x) = sqrt(2/L) sin(n*pi*x / L) and strictly quantized energy levels E_n = (n^2 * h^2) / (8 * m * L^2), proving n=1 zero-point energy cannot vanish.\n\nKronig-Penney Model: Modeling crystal lattice ions as periodic rectangular barriers explains why bulk solids split discrete atomic levels into allowed Energy Bands separated by Forbidden Gaps (E_g)—distinguishing Conductors (overlapping bands), Semiconductors (small E_g ~ 0.7-1.1 eV), and Insulators (wide E_g > 5 eV).',
      importantDefinitions: [
        { term: 'Born Probability Density', definition: '|psi(x)|^2 dx gives probability of locating particle in [x, x+dx], normalized to total integral 1.' },
        { term: 'Fermi-Dirac Distribution', definition: 'Probability f(E) = 1 / (1 + exp((E - E_F)/(k_B T))) that an electron occupies state at energy E.' },
      ],
      keyConcepts: [
        'Shortcut for electrons accelerated through voltage V: lambda (Angstroms) = 12.27 / sqrt(V)',
        'At T > 0 K, Fermi level E_F always has exact occupancy probability f(E_F) = 0.5!',
      ],
      stepByStepExplanation:
        '1. Convert accelerating voltage V to Joules (e*V).\n2. Compute lambda = 12.27 / sqrt(V) A.\n3. Check energy scaling E_n = n^2 * E_1.',
      diagramSpecs: [
        {
          title: 'Energy Band Gaps Across Solid Types',
          type: 'ascii',
          caption: 'Conductor overlap vs Semiconductor ~1 eV gap vs Insulator wide gap',
          source:
            'Conductor:       [Conduction] overlaps [Valence]\n' +
            'Semiconductor:   [Conduction] --- ~1.1 eV Gap --- [Valence]\n' +
            'Insulator:       [Conduction] ---  >5 eV Gap  --- [Valence]',
        },
      ],
      realWorldApplications: ['Scanning Tunneling Microscopes (STM), silicon CMOS transistors, and quantum dots'],
      commonMistakes: ['Forgetting to convert electron-volts (eV) to Joules (* 1.6e-19) in SI calculations'],
      importantPoints: ['Heisenberg Uncertainty: dx * dp >= h_bar / 2 prevents simultaneous exact position + momentum'],
      revisionNotes: 'Electron lambda = 12.27/sqrt(V) A. Particle in box En = n^2 h^2/(8mL^2). f(E_F) = 0.5 for T > 0 K.',
      summary: 'Wave-particle duality and Kronig-Penney periodic band theory explain semiconductor electronics from first principles.',
    },
    examples: [
      {
        exampleType: 'numerical',
        title: 'Electron de-Broglie Wavelength at 100 V',
        problemStatement: 'Calculate de-Broglie wavelength of an electron accelerated from rest through 100 Volts.',
        solutionSteps: 'Using electron shortcut lambda = 12.27 / sqrt(V) Angstroms = 12.27 / sqrt(100) = 1.227 Angstroms (matches Davisson-Germer X-ray lattice spacing).',
        expectedOutput: '1.227 A (0.1227 nm)',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'For any non-zero absolute temperature `T > 0 K`, what is the Fermi-Dirac occupation probability `f(E)` exactly at the Fermi energy level `E = E_F`?',
        explanation: 'At E = E_F, exp(0) = 1, giving f(E_F) = 1 / (1 + 1) = 0.5 (50%).',
        options: [
          { text: '0.0', isCorrect: false },
          { text: '0.5', isCorrect: true },
          { text: '1.0', isCorrect: false },
          { text: 'Depends linearly on temperature T', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-6-se-cloud-physics-hm',
    subjectSlug: 'managerial-economics-financial-analysis',
    unitNumber: 3,
    topicMatch: 'Break Even Analysis',
    difficulty: 'Beginner',
    content: {
      introduction:
        'Break-Even Analysis (Cost-Volume-Profit Analysis) determines the minimum production volume and sales revenue needed for a business to cover all Fixed and Variable Costs (Zero Profit / Zero Loss threshold).',
      learningObjectives: [
        'Derive Contribution Margin per unit (S - V) and P/V Ratio cleanly',
        'Calculate Break-Even Point (BEP) in Units and Rupees plus Target-Profit Volume',
        'Evaluate Margin of Safety and oligopoly vs perfect competition market structures',
      ],
      prerequisites: ['Cost classification (Fixed Costs F vs Variable Cost per unit V)'],
      detailedExplanation:
        'At Break-Even Point, Total Revenue equals Total Cost: `S * Q = F + V * Q`.\nEssential Exam Formulas:\n- Contribution per unit = Selling Price S - Variable Cost V\n- P/V Ratio (Profit-Volume Ratio) = (Contribution / Sales) * 100 = ((S - V) / S) * 100\n- BEP (Units) = Fixed Cost F / (S - V)\n- BEP (Sales Revenue) = Fixed Cost F / (P/V Ratio)\n- Margin of Safety (MOS) = Actual Sales - BEP Sales = Profit / (P/V Ratio).',
      importantDefinitions: [
        { term: 'Break-Even Point', definition: 'Activity level where Total Revenue exactly equals Total Fixed + Variable Cost (zero profit/loss).' },
        { term: 'Margin of Safety', definition: 'Buffer revenue above Break-Even Sales before operations slip into losses.' },
      ],
      keyConcepts: [
        'Fixed cost stays constant across relevant capacity; variable cost scales linearly per unit produced',
        'Higher P/V ratio implies faster profit growth once Fixed Costs are recovered',
      ],
      stepByStepExplanation:
        '1. Subtract Variable Cost V from Selling Price S for Contribution per unit.\n2. Divide Fixed Cost F by unit contribution to get BEP units.\n3. Multiply BEP units by S (or divide F by P/V) for BEP Revenue.',
      diagramSpecs: [
        {
          title: 'Break-Even CVP Zone Chart',
          type: 'ascii',
          caption: 'Revenue crosses Total Cost at BEP; region to right yields Profit',
          source:
            'Cost/Rev |\n' +
            '         |       / Revenue\n' +
            '         |     X  <-- BEP (Profit = 0)\n' +
            '         |   /   \\ Total Cost (F + V*Q)\n' +
            '         |--------- Fixed Cost (F)\n' +
            '         +-------------------- Units (Q)',
        },
      ],
      realWorldApplications: ['SaaS unit-economics pricing and startup manufacturing scale-up viability analysis'],
      commonMistakes: ['Expressing P/V Ratio as percentage e.g. 40 without dividing by 0.40 in BEP = F / PV formula'],
      importantPoints: ['Required Sales for Target Profit P = (Fixed Cost + Desired Profit) / (P/V Ratio)'],
      revisionNotes: 'BEP Units = F / (S-V); P/V = (S-V)/S; Target Sales = (F+Profit)/(P/V).',
      summary: 'CVP and Break-Even ratios equip engineering managers to assess profitability thresholds and pricing risk.',
    },
    examples: [
      {
        exampleType: 'numerical',
        title: 'BEP Units, Sales Revenue & Target Profit Volume',
        problemStatement: 'Fixed Cost F = Rs. 60,000, Selling Price S = Rs. 50/unit, Variable Cost V = Rs. 30/unit. Find BEP (units & Rs.) and units needed for Rs. 20,000 profit.',
        solutionSteps:
          'Contribution/unit = 50 - 30 = Rs. 20.\nP/V Ratio = 20 / 50 = 0.40 (40%).\nBEP Units = 60,000 / 20 = 3,000 units.\nBEP Sales = 60,000 / 0.40 = Rs. 1,50,000.\nUnits for Rs. 20,000 Profit = (60,000 + 20,000) / 20 = 4,000 units.',
        expectedOutput: 'BEP = 3,000 units (Rs. 1,50,000); Target Profit = 4,000 units',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'If Fixed Cost is Rs. 40,000, Selling Price is Rs. 25, and Variable Cost is Rs. 15 per unit, what is the Break-Even quantity?',
        explanation: 'Contribution/unit = 25 - 15 = Rs. 10. BEP = 40,000 / 10 = 4,000 units.',
        options: [
          { text: '1,600 units', isCorrect: false },
          { text: '2,667 units', isCorrect: false },
          { text: '4,000 units', isCorrect: true },
          { text: '10,000 units', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-6-se-cloud-physics-hm',
    subjectSlug: 'data-science',
    unitNumber: 1,
    topicMatch: 'Statistical Learning',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Statistical Learning formalizes predictive modeling y = f(X) + eps and the Bias-Variance Trade-off decomposing expected test MSE into reducible Bias^2 + Variance plus irreducible noise Var(eps).',
      learningObjectives: [
        'Decompose expected prediction error cleanly into Bias^2 + Variance + Irreducible Noise',
        'Diagnose Underfitting (High Bias) vs Overfitting (High Variance) from train vs validation curves',
        'Select exploratory data analysis (EDA) summary statistics resilient to outliers (Median/IQR)',
      ],
      prerequisites: ['Mean, variance, Python basics'],
      detailedExplanation:
        'Total Expected MSE at unseen test point x0 = (Bias[f_hat(x0)])^2 + Var(f_hat(x0)) + Var(eps).\n- Rigid low-flexibility models (Linear Regression on curved manifolds) exhibit HIGH BIAS / LOW VARIANCE (Underfitting).\n- Over-parameterized high-degree polynomials memorize random training noise (zero train error, huge test spike -> HIGH VARIANCE / LOW BIAS -> Overfitting).\n- Proper k-fold Cross-Validation locates the U-shaped test MSE minimum balancing both terms cleanly.',
      importantDefinitions: [
        { term: 'Bias-Variance Trade-off', definition: 'Tension where reducing model approximation error tends to increase sensitivity to training sample fluctuations.' },
      ],
      keyConcepts: [
        'NEVER tune hyperparameters directly on the final test holdout set (causes optimistic test leakage!)',
        'Median and IQR resist heavy extreme outliers far better than Mean and Standard Deviation',
      ],
      stepByStepExplanation: '1. Inspect missingness and IQR outliers via EDA.\n2. Plot Train vs Validation loss across model complexity.\n3. Increase regularization or gather data if Validation >> Train (Variance); add features/flexibility if both Train & Validation are poor (Bias).',
      diagramSpecs: [
        {
          title: 'U-Shaped Validation Test Error Curve',
          type: 'ascii',
          caption: 'Optimal complexity sits at minimum total Bias^2 + Variance error',
          source:
            'Error | \\  Test Error           /\n' +
            '      |  \\_______*____________/\n' +
            '      |   \\   (Optimal)   --- Train Error\n' +
            '      +--------------------------- Model Flexibility',
        },
      ],
      realWorldApplications: ['Model selection pipelines and A/B production telemetry monitoring'],
      commonMistakes: ['Optimizing purely for R^2 or training accuracy without k-fold cross-validation'],
      importantPoints: ['Training MSE decreases monotonically with flexibility; Test MSE follows a U-curve'],
      revisionNotes: 'MSE = Bias^2 + Variance + Noise. Underfit = High Bias; Overfit = High Variance.',
      summary: 'Understanding Bias-Variance prevents training overfit models and guides disciplined cross-validation.',
    },
    examples: [
      {
        exampleType: 'code',
        title: 'Train vs Cross-Validation Score Check in Python',
        problemStatement: 'Inspect median/IQR and cross-validate regression fit on clean synthetic arrays.',
        codeLanguage: 'python',
        codeSnippet:
          'import numpy as np\n' +
          'vals = np.array([10, 12, 11, 13, 14, 150])\n' +
          'q1, q3 = np.percentile(vals, [25, 75])\n' +
          'print(f"Mean={vals.mean():.1f}, Median={np.median(vals):.1f}, IQR={q3-q1:.1f}")',
        expectedOutput: 'Mean=35.0, Median=12.5, IQR=2.5',
        codeExplanation: 'A single 150 outlier shifts Mean from ~12 to 35, whereas Median (12.5) and IQR (2.5) stay robust.',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'A regression model achieves 99.8% accuracy on training data yet drops to 61.0% on unseen test validation folds. Which condition does this illustrate?',
        explanation: 'Huge gap between low training error and high test error signals Overfitting (High Variance).',
        options: [
          { text: 'Underfitting (High Bias)', isCorrect: false },
          { text: 'Overfitting (High Variance)', isCorrect: true },
          { text: 'Zero Irreducible Noise', isCorrect: false },
          { text: 'Optimal Regularization', isCorrect: false },
        ],
      },
    ],
  },
];
