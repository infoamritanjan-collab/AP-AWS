import type { AIClient, StructuredPromptOptions } from '../../server/src/ai/geminiClient.js';

export class MockAIClient implements AIClient {
  public calls: Array<{ systemInstruction: string; prompt: string }> = [];
  public failNextWithError: Error | null = null;
  public returnInvalidJsonOnce = false;

  isConfigured(): boolean {
    return true;
  }

  getModelName(): string {
    return 'mock-gemini-3.8-flash';
  }

  async generateStructured<T>(options: StructuredPromptOptions<T>): Promise<T> {
    this.calls.push({
      systemInstruction: options.systemInstruction,
      prompt: options.prompt,
    });

    if (this.failNextWithError) {
      const err = this.failNextWithError;
      this.failNextWithError = null;
      throw err;
    }

    if (this.returnInvalidJsonOnce) {
      this.returnInvalidJsonOnce = false;
      throw new Error('Simulated invalid AI output');
    }

    const sys = options.systemInstruction;

    if (sys.includes('resume extraction')) {
      const data = {
        detectedEducation: {
          currentEducation: 'Undergraduate (B.Tech / B.S. / B.A.)',
          degree: 'Bachelor of Science',
          specialization: 'Computer Science',
          university: 'Metro University',
          graduationYear: '2027',
          notes: 'Extracted from resume header.',
        },
        detectedSkills: [
          {
            name: 'SQL',
            category: 'technical',
            suggestedProficiency: 'Developing',
            evidence: 'Built analytics queries for campus project',
          },
          {
            name: 'User Research',
            category: 'business',
            suggestedProficiency: 'Beginner',
            evidence: 'Conducted student survey for study app',
          },
        ],
        detectedExperiences: [
          {
            type: 'internship',
            title: 'Product Operations Intern',
            organization: 'CampusTech Labs',
            period: 'Summer 2025',
            description: 'Analyzed onboarding funnel metrics and wrote user feedback summaries.',
          },
        ],
        detectedTools: ['Figma', 'SQL', 'Notion'],
        strengths: ['Strong technical CS foundation', 'Demonstrated leadership in student initiatives'],
        missingInformation: ['Quantified product outcome metrics on bullet points'],
        careerRelevance: {
          targetRole: 'Product Manager',
          alignmentSummary: 'Good foundation of technical fluency and coordination; needs deeper product metrics and discovery artifacts.',
          relevantHighlights: ['Product Operations Intern at CampusTech Labs'],
          gapsForRole: ['Formal PRD writing and prioritization case studies'],
        },
        suggestedImprovements: ['Add measurable KPI outcomes to internship bullets.'],
      };
      return options.zodSchema.parse(data);
    }

    if (sys.includes('senior career advisor')) {
      const isSoftware = options.prompt.includes('"Software Engineer"');
      const data = {
        careerSuitabilityObservations: isSoftware
          ? 'Your Computer Science foundation aligns directly with entry-level Software Engineer expectations, though additional system design and testing depth will strengthen readiness.'
          : 'Your combination of Computer Science coursework, communication, and event coordination provides promising building blocks for Product Manager roles, though formal product discovery and analytics artifacts are still developing.',
        existingStrengths: ['Clear communication', 'Cross-team coordination experience'],
        relevantExperience: ['Campus hackathon & leadership coordination'],
        existingCompetencies: ['Communication', 'Basic programming', 'Team coordination'],
        missingCompetencies: isSoftware
          ? ['Automated Testing & Debugging', 'System Design Fundamentals']
          : ['User Research & Discovery', 'Data & Product Analytics (SQL / Metrics)'],
        importantSkillsToDevelop: isSoftware
          ? ['REST API & Backend Design', 'Automated Testing & Debugging']
          : ['User Research & Discovery', 'SQL & Product Metrics', 'PRD Writing'],
        recommendedLearningPriorities: [
          'Close top high-importance skill gaps',
          'Build one portfolio case study demonstrating practical execution',
        ],
        suggestedFirstActions: [
          'Review your quantified skill gaps matrix',
          'Complete Phase 1 Week 1 task on your 90-day roadmap',
        ],
        uncertaintyNotes:
          'These observations reflect patterns in your self-reported profile rather than an objective career verdict; validate fit through hands-on Phase 1 exercises.',
      };
      return options.zodSchema.parse(data);
    }

    if (sys.includes('competency assessment engine')) {
      const isSoftware = options.prompt.includes('TARGET ROLE: Software Engineer');
      const data = {
        frameworkSummary: isSoftware
          ? 'Entry-level Software Engineer benchmark.'
          : 'Associate Product Manager benchmark.',
        skills: [
          {
            skillName: 'Communication',
            category: 'communication',
            currentProficiency: 'Proficient',
            expectedProficiency: 'Proficient',
            importance: 'High',
            source: 'self_reported',
            whyItMatters: 'Aligns stakeholders and clarifies product or engineering decisions.',
            recommendedActivity: 'Write concise weekly product or engineering decision memos.',
          },
          {
            skillName: isSoftware ? 'Automated Testing & Debugging' : 'User Research & Discovery',
            category: isSoftware ? 'technical' : 'business',
            currentProficiency: 'Beginner',
            expectedProficiency: 'Proficient',
            importance: 'High',
            source: 'gemini_inferred',
            whyItMatters: 'Core daily competency expected in internships and junior roles.',
            recommendedActivity: isSoftware
              ? 'Add unit and integration tests to an existing project.'
              : 'Conduct 5 structured user interviews and synthesize insights.',
          },
          {
            skillName: 'SQL & Data Analytics',
            category: 'technical',
            currentProficiency: 'Not started',
            expectedProficiency: 'Developing',
            importance: 'High',
            source: 'gemini_inferred',
            whyItMatters: 'Enables independent metric verification and funnel analysis.',
            recommendedActivity: 'Practice SELECT, JOIN, and retention cohort queries.',
          },
        ],
      };
      return options.zodSchema.parse(data);
    }

    if (sys.includes('90-day learning architect')) {
      const data = {
        summary: 'A 90-day execution plan calibrated to your weekly learning schedule.',
        weeklyCommitmentNote: 'Designed to fit within your 10 hours/week budget.',
        phases: [
          {
            phase: 'phase_1',
            title: 'DAYS 1–30: BUILD THE FOUNDATION',
            daysRange: 'Days 1–30',
            focusSummary: 'Establish core mental models and close critical beginner gaps.',
            learningObjectives: ['Master foundational terminology and frameworks'],
            weeklyGoals: ['Complete 1 teardown or core exercise per week'],
          },
          {
            phase: 'phase_2',
            title: 'DAYS 31–60: DEVELOP PRACTICAL SKILLS',
            daysRange: 'Days 31–60',
            focusSummary: 'Apply skills to realistic case studies and portfolio builds.',
            learningObjectives: ['Ship tangible case artifacts'],
            weeklyGoals: ['Complete 1 practical deliverable every 2 weeks'],
          },
          {
            phase: 'phase_3',
            title: 'DAYS 61–90: DEMONSTRATE READINESS',
            daysRange: 'Days 61–90',
            focusSummary: 'Refine portfolio, resume, and interview storytelling.',
            learningObjectives: ['Prepare for internship applications and interviews'],
            weeklyGoals: ['Complete 2 mock interviews and finalize portfolio'],
          },
        ],
        tasks: [
          {
            taskCode: 'RM-P1-01',
            title: 'Write a 2-page Product Teardown',
            description: 'Analyze target users, core loop, and one metric opportunity for a product you use weekly.',
            relatedSkill: 'User Research & Discovery',
            skillGapId: null,
            phase: 'phase_1',
            weekRange: 'Weeks 1–2',
            priority: 'High',
            estimatedEffort: '4 hours',
          },
          {
            taskCode: 'RM-P1-02',
            title: 'SQL Funnel Query Practice',
            description: 'Write activation and retention queries on sample event tables.',
            relatedSkill: 'SQL & Data Analytics',
            skillGapId: null,
            phase: 'phase_1',
            weekRange: 'Weeks 3–4',
            priority: 'High',
            estimatedEffort: '5 hours',
          },
          {
            taskCode: 'RM-P2-01',
            title: 'Run 5 User Discovery Interviews',
            description: 'Draft an interview guide, talk to 5 target users, and synthesize pain points.',
            relatedSkill: 'User Research & Discovery',
            skillGapId: null,
            phase: 'phase_2',
            weekRange: 'Weeks 5–6',
            priority: 'High',
            estimatedEffort: '6 hours',
          },
          {
            taskCode: 'RM-P2-02',
            title: 'Author a Feature PRD & Prioritization Matrix',
            description: 'Write a structured PRD with success metrics and RICE tradeoffs.',
            relatedSkill: 'Communication',
            skillGapId: null,
            phase: 'phase_2',
            weekRange: 'Weeks 7–8',
            priority: 'Medium',
            estimatedEffort: '5 hours',
          },
          {
            taskCode: 'RM-P3-01',
            title: 'Publish Portfolio Case Study & Update Resume',
            description: 'Package your teardown and PRD into a clean portfolio link.',
            relatedSkill: 'Communication',
            skillGapId: null,
            phase: 'phase_3',
            weekRange: 'Weeks 9–10',
            priority: 'High',
            estimatedEffort: '4 hours',
          },
          {
            taskCode: 'RM-P3-02',
            title: 'Complete 2 Structured Mock Product Interviews',
            description: 'Practice product sense and analytical estimation questions aloud.',
            relatedSkill: 'User Research & Discovery',
            skillGapId: null,
            phase: 'phase_3',
            weekRange: 'Weeks 11–12',
            priority: 'Medium',
            estimatedEffort: '4 hours',
          },
        ],
      };
      return options.zodSchema.parse(data);
    }

    if (sys.includes('portfolio project designer')) {
      const data = {
        projects: [
          {
            projectName: 'Campus Transit App Teardown & Retention PRD',
            problemStatement: 'Students abandon campus transit trackers due to inaccurate arrival estimates.',
            explanation: 'Directly builds user discovery, metrics framing, and PRD communication.',
            difficulty: 'Starter',
            skillsDemonstrated: ['User Research & Discovery', 'Communication'],
            relatedSkillGapIds: [],
            estimatedTime: '8 hours',
            implementationSteps: [
              'Interview 5 students about transit pain points',
              'Define 3 measurable retention KPIs',
              'Write a concise 2-page PRD with wireframe sketches',
            ],
            expectedDeliverable: 'Shareable 2-page PRD & teardown document',
          },
          {
            projectName: 'SQL Cohort & Funnel Analysis Case Study',
            problemStatement: 'Product teams need to diagnose where new signups drop off in week 1.',
            explanation: 'Addresses SQL & Data Analytics gap with concrete query evidence.',
            difficulty: 'Intermediate',
            skillsDemonstrated: ['SQL & Data Analytics'],
            relatedSkillGapIds: [],
            estimatedTime: '10 hours',
            implementationSteps: [
              'Load an open product event schema into SQLite',
              'Write D1/D7 retention and funnel queries',
              'Summarize 3 actionable product hypotheses',
            ],
            expectedDeliverable: 'SQL query notebook + 1-page insight memo',
          },
          {
            projectName: 'Feature Prioritization & Launch Simulation',
            problemStatement: 'Early-stage teams struggle to sequence competing roadmap requests.',
            explanation: 'Demonstrates structured tradeoff reasoning.',
            difficulty: 'Stretch',
            skillsDemonstrated: ['Communication', 'User Research & Discovery'],
            relatedSkillGapIds: [],
            estimatedTime: '12 hours',
            implementationSteps: [
              'Score 8 candidate features with RICE',
              'Document trade-offs and non-goals',
              'Present a 1-quarter roadmap rationale',
            ],
            expectedDeliverable: 'Prioritization matrix & executive pitch deck',
          },
        ],
      };
      return options.zodSchema.parse(data);
    }

    // Assistant fallback
    const data = {
      reply:
        'Based on your saved profile and roadmap, focus first on RM-P1-01 (Write a 2-page Product Teardown) to close your User Research & Discovery gap.',
      referencedSkills: ['User Research & Discovery', 'SQL & Data Analytics'],
      referencedTasks: ['RM-P1-01: Write a 2-page Product Teardown'],
      guidanceDistinction:
        'Verified facts: your saved target role, skill gaps, and task RM-P1-01. General guidance: structuring teardown memos for interviews.',
    };
    return options.zodSchema.parse(data);
  }
}
