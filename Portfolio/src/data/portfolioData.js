/**
 * RAHUL S — PORTFOLIO DATA CONFIGURATION
 * Single source of truth containing verified personal, educational,
 * professional, and project details.
 */

export const personalInfo = {
  name: "Rahul S",
  navLogo: "RAHUL.S",
  location: "Tiruppur, Tamil Nadu, India",
  phone: "7904096275",
  email: "rahulsivarr6468@gmail.com",
  linkedin: "https://www.linkedin.com/in/rahul-s-ai", // Configurable
  github: "https://github.com/rahuls-ai", // Configurable
  githubUsername: "rahuls-ai", // For public unauthenticated GitHub REST API
  resumeUrl: "/resume/Rahul_S_Resume.pdf",
  resumeFilename: "Rahul_S_Resume.pdf",

  roles: [
    "AI/ML Engineer",
    "Generative AI Developer",
    "Python Developer",
    "Software Developer"
  ],

  hero: {
    badge: "HELLO, I'M RAHUL S",
    heading: "Building Intelligent Solutions Through AI & Innovation.",
    description:
      "I develop intelligent applications combining Machine Learning, Generative AI, and modern software engineering to solve real-world challenges.",
    primaryCta: "Explore My Work",
    secondaryCta: "Download Resume",
    tertiaryCta: "Let's Connect"
  },

  summary:
    "Specialized in AI/ML with practical knowledge of Python, Generative AI, Machine Learning, Natural Language Processing, and intelligent software development. Experienced in developing enterprise-level applications using AI technology, document intelligence solutions, and data-driven systems using Python, LLMs, REST APIs, and software development technologies.",

  about: {
    heading: "About Me",
    paragraphs: [
      "I am Rahul S, currently pursuing B.Tech in Artificial Intelligence and Data Science at KPR Institute of Engineering and Technology.",
      "I have practical experience in developing AI-driven applications, NLP-based document classification systems, and cloud-integrated IoT solutions.",
      "My technical interests include Generative AI, Machine Learning, Natural Language Processing, Large Language Models, and intelligent software development.",
      "I enjoy exploring emerging technologies and building practical solutions to real-world problems."
    ],
    highlights: [
      {
        id: "ai-ml",
        title: "Artificial Intelligence & Machine Learning",
        description: "Designing multi-horizon predictive models, statistical forecasting algorithms, and intelligent classification systems.",
        icon: "Cpu"
      },
      {
        id: "gen-ai",
        title: "Generative AI & LLM Applications",
        description: "Building production RAG pipelines, prompt engineering workflows, and deterministic guardrail-backed conversational agents.",
        icon: "Sparkles"
      },
      {
        id: "intelligent-sw",
        title: "Intelligent Software Development",
        description: "Engineering scalable backend architectures, high-performance REST APIs, and responsive enterprise interfaces.",
        icon: "Code2"
      }
    ]
  }
};

export const technicalSkills = [
  {
    category: "PROGRAMMING",
    skills: ["Python", "SQL", "C"],
    icon: "Code"
  },
  {
    category: "AI & GENERATIVE AI",
    skills: [
      "Generative AI",
      "Large Language Models",
      "Prompt Engineering",
      "Natural Language Processing",
      "Machine Learning",
      "Predictive Modeling"
    ],
    icon: "Brain"
  },
  {
    category: "AI FRAMEWORKS & TOOLS",
    skills: ["LangChain", "Hugging Face", "RAG", "LLM APIs"],
    icon: "Boxes"
  },
  {
    category: "WEB & BACKEND",
    skills: ["React.js", "FastAPI", "Flask", "Node.js", "REST APIs"],
    icon: "Server"
  },
  {
    category: "DATABASE",
    skills: ["MySQL", "PostgreSQL"],
    icon: "Database"
  },
  {
    category: "DEVELOPER TOOLS",
    skills: ["Git", "GitHub", "VS Code"],
    icon: "Terminal"
  },
  {
    category: "CLOUD",
    skills: ["Cloud Computing", "Cloud Integration"],
    icon: "Cloud"
  }
];

export const experienceTimeline = [
  {
    id: "exp-02",
    company: "Yaane Technologies LLP",
    position: "Data Engineer Intern (Remote)",
    duration: "January 2025 – March 2025",
    type: "Internship",
    description:
      "Created machine learning algorithms and REST APIs using Natural Language Processing to categorize cybercrime documents through Python programming.",
    keyAreas: [
      "Python Development",
      "Natural Language Processing",
      "Machine Learning",
      "REST API Development",
      "Cybercrime Document Classification"
    ]
  },
  {
    id: "exp-01",
    company: "Enthu Technology Solutions",
    position: "Intern",
    duration: "May 2023 – June 2023",
    type: "Internship",
    description:
      "Developed cloud-integrated IoT solutions for real-time device data upload, monitoring, and control using cloud platforms.",
    keyAreas: [
      "IoT Development",
      "Cloud Integration",
      "Real-time Device Monitoring",
      "Data Upload and Control"
    ]
  }
];

export const projectShowcase = [
  {
    id: "proj-01",
    featured: true,
    name: "Autonomous Enterprise Decision Intelligence System",
    category: "Enterprise AI | Generative AI | Machine Learning",
    badge: "FLAGSHIP ENTERPRISE SYSTEM",
    description:
      "Built an autonomous AI-driven enterprise decision system based on Large Language Models and Generative AI that analyzes business data and provides intelligent recommendations.",
    highlights: [
      "AI-driven business data analysis.",
      "Intelligent decision recommendations.",
      "LLM-based integration.",
      "Enterprise data intelligence."
    ],
    technologies: [
      "Python",
      "FastAPI",
      "XGBoost",
      "Gemini LLM",
      "React.js",
      "Recharts",
      "SHAP Explainability",
      "SQLAlchemy"
    ],
    hasLiveDemo: true,
    githubUrl: "https://github.com/rahuls-ai/autonomous-enterprise-decision-intelligence",
    detailedOverview: {
      problem: "Small and medium enterprises struggle with fragmented historical data and lag behind in predictive decision-making, while standard LLMs hallucinate numbers.",
      solution: "Engineered a dual-engine decision system combining sub-200ms deterministic SQL aggregations with Google Gemini reasoning, alongside an XGBoost 90-day multi-horizon demand forecasting engine.",
      architecture: [
        "Tier 1: Incremental CSV Ingestion & Deduplication",
        "Tier 2: Multi-Horizon Forecasting Engine (XGBoost + Pure Python Fallback)",
        "Tier 3: Dual-Engine Query Dispatch (Fast Query SQL + Gemini LLM)",
        "Tier 4: Model Explainability Subsystem (SHAP TreeExplainer)",
        "Tier 5: React 18 Enterprise Decision Dashboard"
      ]
    }
  },
  {
    id: "proj-02",
    featured: false,
    name: "AI-Based Crime Document Classification System",
    category: "NLP | Machine Learning | Document Intelligence",
    badge: "NLP INTELLIGENCE",
    description:
      "Developed an NLP-based machine learning system to automatically analyze and classify cybercrime documents for efficient document processing.",
    highlights: [
      "NLP-based document processing.",
      "Automated crime classification.",
      "Machine learning algorithms.",
      "Intelligent document analysis."
    ],
    technologies: [
      "Python",
      "Natural Language Processing",
      "Scikit-Learn",
      "REST APIs",
      "Text Classification",
      "FastAPI"
    ],
    hasLiveDemo: false,
    githubUrl: "https://github.com/rahuls-ai/ai-crime-document-classification",
    detailedOverview: {
      problem: "Law enforcement and legal processing teams face overwhelming volumes of unstructured digital cybercrime reports and logs.",
      solution: "Constructed an automated natural language pipeline extracting key entities, vectorized lexical features, and classified reports into standardized incident categories with REST API delivery.",
      architecture: [
        "Raw Document Preprocessing & Tokenization",
        "TF-IDF & Semantic Vector Feature Extraction",
        "Multi-Class ML Classification Model",
        "REST API Inference Endpoint for Document Ingestion"
      ]
    }
  },
  {
    id: "proj-03",
    featured: false,
    name: "Intelligent Code Review & Bug Prediction Platform",
    category: "AI | Software Engineering | Code Intelligence",
    badge: "CODE INTELLIGENCE",
    description:
      "Developed an AI-based code analysis platform capable of identifying software bugs, detecting code quality problems, and suggesting improvements.",
    highlights: [
      "Automated code analysis.",
      "Bug identification.",
      "Code quality assessment.",
      "Intelligent improvement suggestions."
    ],
    technologies: [
      "Python",
      "AST Parser",
      "Static Analysis",
      "Machine Learning",
      "Code Metrics",
      "LLM Integration"
    ],
    hasLiveDemo: false,
    githubUrl: "https://github.com/rahuls-ai/intelligent-code-review-platform",
    detailedOverview: {
      problem: "Manual code reviews fail to detect subtle anti-patterns, cyclomatic complexity anomalies, and recurring defect signatures early in development cycles.",
      solution: "Engineered an intelligent code analysis tool evaluating Abstract Syntax Trees (AST), predicting bug-prone modules, and synthesizing context-aware remediation recommendations.",
      architecture: [
        "Source Code Lexing & AST Generation",
        "Complexity & Anti-Pattern Metric Extraction",
        "Defect Prediction ML Heuristics",
        "AI-Generated Code Quality Improvement Suggestions"
      ]
    }
  }
];

export const educationList = [
  {
    id: "edu-02",
    institution: "KPR Institute of Engineering and Technology",
    degree: "B.Tech – Artificial Intelligence & Data Science",
    duration: "August 2024 – Present",
    location: "Coimbatore, Tamil Nadu",
    current: true,
    focus: "Specializing in Machine Learning, Deep Learning, Generative AI, Large Language Models, and Advanced Data Engineering."
  },
  {
    id: "edu-01",
    institution: "PSG Polytechnic College",
    degree: "Diploma in Computer Networking",
    duration: "October 2021 – May 2024",
    location: "Coimbatore, Tamil Nadu",
    current: false,
    focus: "Built fundamental expertise in Network Architecture, TCP/IP Protocols, Systems Administration, and Cloud Infrastructure."
  }
];

export const certifications = [
  {
    id: "cert-01",
    title: "NVIDIA CUDA Certified Developer",
    issuer: "NVIDIA Deep Learning Institute",
    badge: "NVIDIA ACCELERATED COMPUTING",
    description:
      "Specialized in parallel computing, high-performance GPU programming, CUDA memory hierarchy, and kernel acceleration.",
    technologies: ["CUDA C/C++", "Parallel Computing", "GPU Acceleration", "High-Performance Computing"],
    certificateUrl: "#",
    verified: true
  }
];
