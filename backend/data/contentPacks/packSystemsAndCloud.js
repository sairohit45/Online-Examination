/**
 * backend/data/contentPacks/packSystemsAndCloud.js
 * Reviewed educational packs for Digital Logic Design, Cryptography,
 * Cloud Computing, DevOps & Reinforcement Learning.
 */
'use strict';

module.exports = [
  {
    batch: 'batch-5-systems-cloud',
    subjectSlug: 'digital-logic-design',
    unitNumber: 2,
    topicMatch: 'K-Map',
    difficulty: 'Beginner',
    content: {
      introduction:
        'Karnaugh Maps (K-Maps) simplify Boolean functions visually using Gray-code adjacency so adjacent cells differ in exactly one literal, collapsing minterms into minimum Sum-of-Products (SOP) or Product-of-Sums (POS) gate networks.',
      learningObjectives: [
        'Arrange 2, 3, and 4-variable K-Map cells strictly in Gray code sequence (00, 01, 11, 10)',
        'Identify Prime Implicants (PIs), Essential Prime Implicants (EPIs), and optimal Don-t Care (X) coverings',
        'Realize simplified SOP expressions directly with universal NAND-NAND or NOR-NOR gates',
      ],
      prerequisites: ['Boolean algebra laws and binary minterms/maxterms'],
      detailedExplanation:
        'Because adjacent K-Map columns/rows follow Gray code (`00, 01, 11, 10`), toroidal wrap-around adjacency connects top/bottom rows and left/right edges! Grouping powers-of-two rectangles of size 2^k (8, 4, 2, 1) eliminates k complemented variables.\n\nAlgorithmic Rule:\n1. Circle ONLY maximal valid rectangles (Prime Implicants).\n2. Locate minterms covered by only ONE Prime Implicant -> these PIs are ESSENTIAL (must stay in minimal SOP).\n3. Use Dont Care (d / X) cells to enlarge rectangles ONLY when they help cover required 1s (never form a group consisting purely of X cells).',
      importantDefinitions: [
        { term: 'Essential Prime Implicant', definition: 'Prime implicant covering at least one minterm 1 not covered by any other prime implicant.' },
        { term: 'Gray Code Ordering', definition: 'Adjacent binary sequence (00 -> 01 -> 11 -> 10) changing only 1 bit per transition.' },
      ],
      keyConcepts: [
        'Each group of 2^k cells removes exactly k variables from that product term',
        'A two-level AND-OR circuit converts 1-to-1 into a NAND-NAND circuit cleanly by bubble pushing',
      ],
      stepByStepExplanation:
        'For F(A,B,C,D) = Sum m(0,1,2,4,5,6,8,9,12,13,14): Draw 4x4 Gray table -> group octet across C=0 cols plus quad across bottom/top edge -> extract surviving invariant literals.',
      diagramSpecs: [
        {
          title: '3-Variable K-Map Gray Indexing',
          type: 'ascii',
          caption: 'Columns follow BC = 00, 01, 11, 10; m2 wraps adjacent to m0!',
          source:
            '       BC: 00   01   11   10\n' +
            '  A=0 |  m0 | m1 | m3 | m2 |\n' +
            '  A=1 |  m4 | m5 | m7 | m6 |',
        },
      ],
      realWorldApplications: ['Seven-segment BCD display decoders and compact FPGA LUT synthesis'],
      commonMistakes: [
        'Writing binary column order `00, 01, 10, 11` instead of Gray `00, 01, 11, 10` (invalidates adjacency!)',
        'Including all X dont-cares inside groups unnecessarily',
      ],
      importantPoints: ['All-1 quad in a 3-var K-Map simplifies to 1 literal; octet in 4-var K-Map simplifies to 1 literal'],
      revisionNotes: 'Order 00-01-11-10! Group largest 2^k; pick EPIs first; never build an all-X group.',
      summary: 'K-Maps provide exact low-gate-count combinational logic minimization with Gray-code grouping.',
    },
    examples: [
      {
        exampleType: 'worked',
        title: '3-Variable K-Map Minimization',
        problemStatement: 'Minimize F(A, B, C) = Sum m(0, 2, 4, 6, 7).',
        solutionSteps:
          'm0,m2,m4,m6 occupy both rows under C_bar columns (00 and 10) -> Quad simplifies to `C\'`.\nRemaining m7 wraps with m6 in row A=1 under BC=11,10 -> Pair simplifies to `A*B`.\nMinimal SOP: F = C\' + AB.',
        expectedOutput: "F(A, B, C) = C' + A·B",
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Easy',
        marks: 1,
        questionText: 'In a 4-variable K-Map, circling a valid group of 8 adjacent 1s (octet) eliminates how many literals?',
        explanation: 'Since 8 = 2^3, circling an octet eliminates 3 variables, leaving a single 1-literal term.',
        options: [
          { text: '1 variable', isCorrect: false },
          { text: '2 variables', isCorrect: false },
          { text: '3 variables', isCorrect: true },
          { text: '4 variables', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-5-systems-cloud',
    subjectSlug: 'cryptography-and-network-security',
    unitNumber: 2,
    topicMatch: 'Public-Key',
    difficulty: 'Intermediate',
    content: {
      introduction:
        'Asymmetric Cryptography resolves shared-secret key distribution over public networks using mathematically trapdoor problems: Integer Factorization (RSA) and Discrete Logarithms (Diffie-Hellman / ElGamal).',
      learningObjectives: [
        'Execute full RSA key generation (p, q, n, phi(n), e, d) and modular exponentiation cleanly',
        'Trace Diffie-Hellman shared session key exchange and recognize its Man-in-the-Middle limitation',
        'Combine asymmetric key exchange with symmetric AES bulk encryption in TLS/HTTPS',
      ],
      prerequisites: ['Modular arithmetic, Euler totient phi(n), Extended Euclidean Algorithm'],
      detailedExplanation:
        'In RSA:\n1. Pick large primes p, q; set modulus n = p*q and totient phi(n) = (p-1)(q-1).\n2. Choose public exponent e coprime to phi(n) (e.g., 65537).\n3. Compute private exponent d = e^(-1) mod phi(n).\n- Encrypt: C = M^e mod n; Decrypt: M = C^d mod n (by Eulers Theorem).\n\nIn Diffie-Hellman Key Exchange: Public prime p and primitive root g let Alice (secret a, sends A = g^a mod p) and Bob (secret b, sends B = g^b mod p) independently compute K = B^a mod p = A^b mod p = g^(ab) mod p. Unauthenticated DH is vulnerable to Man-in-the-Middle unless authenticated via digital signatures / X.509 certificates.',
      importantDefinitions: [
        { term: 'Trapdoor One-Way Function', definition: 'Function easy to compute forward (multiplication/mod-exp) yet infeasible to invert without secret trapdoor key d.' },
      ],
      keyConcepts: [
        'Public key encrypts (or verifies signature); Private key decrypts (or signs digest)',
        'RSA encrypts symmetric AES session keys or hashes—never raw gigabytes of stream data due to ~1000x CPU cost vs AES',
      ],
      stepByStepExplanation:
        '1. Compute n = p*q and phi(n) = (p-1)(q-1).\n2. Find d with (e * d) % phi(n) == 1.\n3. Compute C = pow(M, e, n) using square-and-multiply binary exponentiation.',
      diagramSpecs: [
        {
          title: 'Diffie-Hellman Key Agreement Flow',
          type: 'ascii',
          caption: 'Alice & Bob agree on K = g^(ab) mod p over an untrusted wire',
          source:
            'Alice (secret a)                   Bob (secret b)\n' +
            '  A = g^a mod p  -----(A)----->\n' +
            '                 <----(B)------  B = g^b mod p\n' +
            '  K = B^a mod p                  K = A^b mod p',
        },
      ],
      realWorldApplications: ['TLS 1.3 ECDHE-RSA HTTPS handshakes and SSH host-key authentication'],
      commonMistakes: [
        'Computing d inverse modulo n instead of modulo phi(n) = (p-1)(q-1)!',
      ],
      importantPoints: ['Encrypting a plaintext with Private Key serves Digital Authentication, NOT confidentiality'],
      revisionNotes: 'RSA: phi=(p-1)(q-1), ed===1 mod phi. DH: needs certificates/signatures against MitM.',
      summary: 'Asymmetric primitives exchange keys and prove authenticity cleanly, pairing with fast AES for bulk traffic.',
    },
    examples: [
      {
        exampleType: 'numerical',
        title: 'Complete Small-Prime RSA Encryption & Decryption',
        problemStatement: 'Given primes p=5, q=11, public e=3, encrypt plaintext M=9 and find private d.',
        solutionSteps:
          'n = 5*11 = 55; phi(n) = 4*10 = 40.\nSolve 3*d === 1 mod 40 -> 3*27 = 81 === 1 -> d = 27.\nCiphertext C = 9^3 mod 55 = 729 mod 55 = 14.\nVerify M = 14^27 mod 55 = 9.',
        expectedOutput: 'n=55, phi=40, d=27, Ciphertext C=14',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Medium',
        marks: 1,
        questionText: 'In RSA with primes p = 7 and q = 13, what value of `phi(n)` is used to compute private key `d`?',
        explanation: 'phi(n) = (p - 1)(q - 1) = 6 * 12 = 72.',
        options: [
          { text: '91', isCorrect: false },
          { text: '72', isCorrect: true },
          { text: '78', isCorrect: false },
          { text: '84', isCorrect: false },
        ],
      },
    ],
  },

  {
    batch: 'batch-5-systems-cloud',
    subjectSlug: 'reinforcement-learning',
    unitNumber: 4,
    topicMatch: 'Temporal-Difference',
    difficulty: 'Advanced',
    content: {
      introduction:
        'Temporal-Difference (TD) learning blends Monte Carlo experience sampling with Dynamic Programming bootstrapping, updating value estimates on every transition without waiting for episode termination.',
      learningObjectives: [
        'Write the TD(0) update target R_(t+1) + gamma * V(S_(t+1)) and TD error delta_t',
        'Contrast On-Policy Sarsa control vs Off-Policy Q-Learning target updates',
        'Analyze safe vs optimal GridWorld Cliff-Walking paths learned by Sarsa vs Q-Learning',
      ],
      prerequisites: ['MDPs, Bellman Equations, epsilon-greedy exploration'],
      detailedExplanation:
        'While Monte Carlo requires complete episodic returns G_t, TD(0) bootstraps after a single step:\n  V(S_t) <- V(S_t) + alpha * [ R_(t+1) + gamma * V(S_(t+1)) - V(S_t) ].\n\nControl Algorithms:\n- Sarsa (On-Policy): Updates Q(S_t, A_t) toward actual next action A_(t+1) chosen by the current epsilon-greedy policy: `target = R_(t+1) + gamma * Q(S_(t+1), A_(t+1))`.\n- Q-Learning (Off-Policy): Directly estimates optimal Q* regardless of exploration noise by maximizing over next actions: `target = R_(t+1) + gamma * max_a Q(S_(t+1), a)`.\nIn Cliff Walking with epsilon-greedy exploration, Q-Learning learns the risky shortest cliff-edge path (occasionally falling off during exploration), whereas Sarsa learns the safer upper detour accounting for random exploration slips!',
      importantDefinitions: [
        { term: 'TD Error (delta_t)', definition: 'One-step prediction discrepancy R_(t+1) + gamma*V(S_(t+1)) - V(S_t).' },
        { term: 'Off-Policy Learning', definition: 'Updating value estimates of optimal target policy while behaving via a separate exploratory policy.' },
      ],
      keyConcepts: [
        'Q-Learning uses max_a Q(S\', a) -> Off-Policy; Sarsa uses Q(S\', A\') -> On-Policy',
        'Bootstrapping lowers variance compared to Monte Carlo returns and enables continuing infinite-horizon tasks',
      ],
      stepByStepExplanation:
        'Q-Learning loop: observe (s, a, r, s\'), update Q[s,a] += alpha * (r + gamma * max(Q[s\']) - Q[s,a]), transition s = s\'.',
      diagramSpecs: [
        {
          title: 'Sarsa vs Q-Learning Target Update',
          type: 'ascii',
          caption: 'Sarsa evaluates next sampled action A\'; Q-Learning takes greedy max',
          source:
            'Sarsa:      (S, A) --R--> (S\', A\')  => target = R + gamma * Q(S\', A\')\n' +
            'Q-Learning: (S, A) --R-->  S\'        => target = R + gamma * max_a Q(S\', a)',
        },
      ],
      realWorldApplications: ['Robotic locomotion control, game playing AI, and dynamic datacenter cooling control'],
      commonMistakes: ['Calling max() inside terminal states where next-state future value V(terminal) MUST be 0'],
      importantPoints: ['Discount factor gamma in [0, 1) balances immediate vs future reward horizon'],
      revisionNotes: 'TD bootstraps online; Sarsa = on-policy Q(S\', A\'); Q-Learning = off-policy max_a Q(S\', a).',
      summary: 'TD methods unlock online model-free reinforcement learning without full environment dynamics.',
    },
    examples: [
      {
        exampleType: 'worked',
        title: 'One-Step Q-Learning Numerical Update',
        problemStatement: 'Initially all Q=0. Alpha=0.5, gamma=0.9. Agent executes (s1, a1) -> R=10 -> s2 where max_a Q(s2,a)=20. Compute new Q(s1, a1).',
        solutionSteps: 'TD target = 10 + 0.9 * 20 = 28.\nTD error = 28 - 0 = 28.\nNew Q(s1, a1) = 0 + 0.5 * 28 = 14.0.',
        expectedOutput: 'Updated Q(s1, a1) = 14.0',
      },
    ],
    practiceQuestions: [
      {
        questionType: 'mcq',
        difficulty: 'Medium',
        marks: 1,
        questionText: 'Why does Q-Learning classify as an off-policy control algorithm while Sarsa is on-policy?',
        explanation: 'Q-Learning updates Q(S, A) using greedy max_a Q(S\', a) independent of the exploratory action chosen in S\', whereas Sarsa updates using the actual next policy action A\'.',
        options: [
          { text: 'Q-Learning requires full MDP transition matrices', isCorrect: false },
          { text: 'Q-Learning uses max_a Q(S\', a) rather than the behavior policy action A\'', isCorrect: true },
          { text: 'Sarsa never uses epsilon-greedy exploration', isCorrect: false },
          { text: 'Q-Learning waits until episode termination', isCorrect: false },
        ],
      },
    ],
  },
];
