/**
 * Comprehensive SDE Roles & Online Assessment (OA) Preparation Guide Data
 */

const PREP_GUIDE = {
  sheets: [
    {
      id: 'striver-sde',
      name: "Striver's SDE Sheet",
      author: 'Take U Forward (Raj Vikramaditya)',
      count: '180 Problems',
      idealDuration: '60 - 90 Days',
      bestFor: 'Targeting Top MNCs (Amazon, Microsoft, Google, Uber, Goldman Sachs) with deep foundational clarity.',
      description: 'The gold standard for Indian and global tech placements. Sequenced meticulously topic-by-topic so every core concept builds on the previous one.',
      keyTopics: ['Arrays & Matrices', 'Linked Lists', 'Greedy Algorithms', 'Recursion & Backtracking', 'Binary Trees & BST', 'Graphs', 'Dynamic Programming'],
      url: 'https://takeuforward.org/interviews/strivers-sde-sheet-top-coding-interview-problems/',
      practiceFilter: 'Striver SDE',
      features: [
        'Complete video explanations and editorial write-ups for every question.',
        'Heavy focus on edge cases and optimal O(1) space tricks.',
        'High overlap with Indian campus placement online tests and FAANG interview loops.',
      ],
    },
    {
      id: 'neetcode-150',
      name: 'NeetCode 150',
      author: 'NeetCode (Navdeep Singh)',
      count: '150 Problems',
      idealDuration: '45 - 60 Days',
      bestFor: 'Pattern-first master plan for US & European big tech hiring (Google, Meta, Apple, Netflix).',
      description: 'Organized around the "Blind 75" foundation expanded into 150 essential questions categorized by concrete coding patterns.',
      keyTopics: ['Arrays & Hashing', 'Two Pointers', 'Sliding Window', 'Stack', 'Binary Search', 'Trees', 'Tries', 'Heap', 'Intervals', 'Math & Geometry'],
      url: 'https://neetcode.io/practice',
      practiceFilter: 'NeetCode 150',
      features: [
        'Clean, Pythonic and multilingual reference implementations.',
        'Focuses on pattern recognition rather than memorizing isolated problem statements.',
        'Great visual roadmap and step-by-step dependency tree.',
      ],
    },
    {
      id: 'blind-75',
      name: 'Blind 75',
      author: 'Yangshun Tay (Meta Staff Engineer)',
      count: '75 Problems',
      idealDuration: '20 - 30 Days',
      bestFor: 'Fast-track revision and emergency prep when an interview or OA is scheduled in 2 to 4 weeks.',
      description: 'The original curated list of 75 high-yield problems that cover virtually all core data structures with zero fluff.',
      keyTopics: ['Array', 'Binary', 'Dynamic Programming', 'Graph', 'Interval', 'Linked List', 'Matrix', 'String', 'Tree', 'Heap'],
      url: 'https://neetcode.io/practice',
      practiceFilter: 'Blind 75',
      features: [
        'Minimalist, highest ROI per minute spent.',
        'Filters out repetitive variations to maximize concept density.',
        'Mandatory benchmark before appearing for any technical screening round.',
      ],
    },
    {
      id: 'love-babbar-450',
      name: 'Love Babbar 450 DSA Cracker',
      author: 'Love Babbar',
      count: '450 Problems',
      idealDuration: '90 - 120 Days',
      bestFor: 'Comprehensive college placements (Tier 1/2/3 campuses) and exhaustive DSA mastery.',
      description: 'Comprehensive sheet with a wide breadth of classic problems covering both standard LeetCode and GeeksforGeeks interview favorites.',
      keyTopics: ['Array', 'Matrix', 'String', 'Searching & Sorting', 'LinkedList', 'Binary Trees', 'BST', 'Greedy', 'BackTracking', 'Stacks & Queues', 'Heap', 'Graph', 'Trie', 'Dynamic Programming', 'Bit Manipulation'],
      url: 'https://450dsa.com/',
      practiceFilter: 'Love Babbar 450',
      features: [
        'Wide coverage of edge-case scenarios.',
        'Great for practicing speed and pattern fluency across 100+ variations.',
      ],
    },
  ],

  onlineAssessmentPlaybook: {
    title: 'Online Assessment (OA) Playbook for SDE Roles',
    overview: 'Online Assessments are the first automated filter in tech hiring. Platforms like HackerRank, CodeSignal, Mettl, and AMCAT evaluate correctness, time limit constraints, and hidden edge cases.',
    platforms: [
      {
        name: 'CodeSignal (General Coding Assessment - GCA)',
        format: '4 Questions in 70 Minutes (Score: 600 - 840)',
        questionProfile: [
          'Q1: Basic array/string simulation (Easy, ~5 mins)',
          'Q2: 2D Matrix traversal or string processing (Easy-Medium, ~10 mins)',
          'Q3: Complex business logic implementation / simulation (Medium-Hard, ~25 mins)',
          'Q4: Advanced algorithmic optimization (Prefix sums, binary search, sliding window, or DP, ~30 mins)',
        ],
        proTip: 'In CodeSignal, Q3 usually involves intricate implementation with lots of edge rules, while Q4 tests computational efficiency. If stuck on Q3, tackle Q4 first!',
      },
      {
        name: 'HackerRank (Amazon, Goldman Sachs, Uber, Cisco)',
        format: '2 to 3 Questions in 60 - 90 Minutes + Work Style Assessment',
        questionProfile: [
          'Amazon OA: Usually 2 Medium/Hard problems (Commonly Tree DFS, Graph BFS, Sliding Window, or DP) + Leadership Principles survey.',
          'Goldman Sachs: 2 Programming questions (Math/DP/Hashing) + Math/Aptitude MCQs.',
        ],
        proTip: 'HackerRank gives partial scores for test cases passed. Always submit a working brute force solution first to secure partial credit before attempting asymptotic optimization.',
      },
    ],
    timeComplexityRules: [
      { constraint: 'N <= 10 - 12', expectedComplexity: 'O(N!) or O(N^2 * 2^N)', technique: 'Full Permutations / TSP / Exhaustive Search' },
      { constraint: 'N <= 20 - 25', expectedComplexity: 'O(2^N)', technique: 'Subsets / Backtracking / Bitmask DP' },
      { constraint: 'N <= 500', expectedComplexity: 'O(N^3)', technique: 'Floyd-Warshall, 3D DP, Matrix Multiplication' },
      { constraint: 'N <= 2,000 - 5,000', expectedComplexity: 'O(N^2)', technique: 'Nested loops, 2D DP, Two Pointers, Expand Center' },
      { constraint: 'N <= 100,000 - 200,000', expectedComplexity: 'O(N log N) or O(N)', technique: 'Sorting, Binary Search, Heaps, Hash Map, Prefix Sum, Sliding Window, Segment Tree' },
      { constraint: 'N <= 10^9 - 10^18', expectedComplexity: 'O(log N) or O(1)', technique: 'Binary Search on answer, Math, Binary Exponentiation, Bitwise trick' },
    ],
    hiddenEdgeCasesChecklist: [
      'Empty inputs or arrays with length 0 and length 1.',
      'Negative numbers when calculating maximum products or subarray sums.',
      'Integer overflow: Use 64-bit integer types (BigInt in JS, long long in C++, long in Java) when values exceed 2 * 10^9.',
      'Duplicate elements: Sets losing multiplicity or two pointers skipping duplicates.',
      'Disconnected graph components in BFS/DFS problems.',
      'Strictly equal values in binary search or interval endpoints.',
    ],
  },

  interviewPlaybook: {
    title: 'FAANG Technical Interview Strategy (45-Minute SDE Loop)',
    structure: [
      {
        timeSlot: '00:00 - 05:00',
        stage: 'Introduction & Rapport',
        whatToDo: 'Deliver a punchy 60-second elevator pitch: who you are, your core tech stack, a notable project or impact, and your enthusiasm for the role.',
      },
      {
        timeSlot: '05:00 - 12:00',
        stage: 'Problem Understanding & Clarification',
        whatToDo: 'NEVER start coding immediately! Restate the problem in your own words. Ask clarifying questions on constraints: Are inputs sorted? Can numbers be negative? What are the space boundaries? Write 2 custom examples including 1 edge case.',
      },
      {
        timeSlot: '12:00 - 18:00',
        stage: 'Brainstorming & Complexity Agreement',
        whatToDo: 'Mention the brute force solution quickly ("We could check all pairs in O(N^2)..."). Then propose the optimized pattern ("Instead, we can use a hash map to drop lookup to O(1)..."). Confirm time and space complexity with the interviewer before writing code.',
      },
      {
        timeSlot: '18:00 - 35:00',
        stage: 'Clean Coding & Thinking Out Loud',
        whatToDo: 'Write modular, production-ready code with meaningful variable names. Talk continuously: "I am initializing two pointers left and right...", "Now I handle the boundary condition where right exceeds array bounds...".',
      },
      {
        timeSlot: '35:00 - 42:00',
        stage: 'Manual Dry-Run & Edge Case Verification',
        whatToDo: 'Trace through your code line-by-line using your test example without clicking run. Catch off-by-one errors and null references yourself—interviewers give huge bonus points for self-correction!',
      },
      {
        timeSlot: '42:00 - 45:00',
        stage: 'Reverse Interviewing (Questions for Interviewer)',
        whatToDo: 'Ask thoughtful questions: "What is the biggest engineering bottleneck your team recently faced?", "How does engineering collaborate with product on feature rollouts here?".',
      },
    ],
    starMethodForBehavioral: {
      framework: 'STAR (Situation, Task, Action, Result)',
      guidelines: [
        'Situation: Set the scene in 1-2 sentences with relevant context and constraints.',
        'Task: Clearly define what your specific responsibility was (use "I", not "We").',
        'Action: The core 70% of the story. Detail the technical trade-offs you evaluated, tools chosen, and conflicts navigated.',
        'Result: Quantifiable metric outcome (e.g. "Reduced API latency by 42%", "Shipped 2 weeks ahead of deadline with zero regression bugs").',
      ],
    },
  },

  cppCourse: {
    title: 'Complete C++ for Beginners & STL Course',
    author: 'Take U Forward (Raj Vikramaditya / Striver)',
    description: 'The definitive zero-to-hero C++ foundation curriculum specifically tailored for DSA preparation. Covers basic syntax, control flow, functions, pointers, and the all-important C++ Standard Template Library (STL: vectors, sets, maps, heaps, and iterators).',
    courseUrl: 'https://takeuforward.org/c-plus-plus/cpp-for-beginners/',
    stlGuideUrl: 'https://takeuforward.org/c/c-plus-plus-stl-complete-guide/',
    youtubeChannelUrl: 'https://www.youtube.com/@takeUforward',
    idealDuration: '7 - 14 Days',
    recommendation: 'Must-do starting point for students before writing complex DSA logic. Once comfortable with C++ basics & STL, transition directly to the Striver SDE Sheet.',
    modules: [
      { name: 'Module 1: C++ Basics & Setup', details: 'User input/output, data types, if-else conditionals, switch statements, and loop structures.' },
      { name: 'Module 2: Arrays, Strings & Functions', details: '1D & 2D arrays, string manipulation, pass-by-value vs pass-by-reference.' },
      { name: 'Module 3: Pointers & Memory Basics', details: 'Address-of operator, dereferencing, dynamic memory allocation with new/delete.' },
      { name: 'Module 4: Complete C++ STL (Core DSA)', details: 'Vector, pair, list, deque, stack, queue, priority_queue, set, multiset, unordered_map, sort(), and iterators.' },
      { name: 'Module 5: Asymptotic Complexity', details: 'Big-O notation, time complexity analysis, space complexity, and constraints calculation.' },
    ],
  },
};

module.exports = {
  PREP_GUIDE,
};
