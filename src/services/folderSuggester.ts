import type {
  AutoSortItem,
  DriveFileItem,
  DriveFolderItem,
  DriveSharedDrive,
  FileCategory,
  MovedFileRecord,
  SharedDriveFileSample,
} from '../types';

interface DomainRule {
  id: string;
  keywords: string[];
  folderAliases: string[];
  department: string;
  subfolder: string;
  yearAware?: boolean;
}

const DOMAIN_RULES: DomainRule[] = [
  {
    id: 'invoices-billing',
    keywords: [
      'invoice',
      'invoices',
      'inv',
      'invois',
      'receipt',
      'receipts',
      'resit',
      'billing',
      'claim',
      'claims',
      'reimbursement',
      'payment',
      'remittance',
      'tax',
      'sst',
      'gst',
      'po',
      'purchase',
    ],
    folderAliases: ['invoice', 'invoices', 'billing', 'receipt', 'receipts', 'claims', 'finance', 'accounts', 'ap', 'ar'],
    department: 'Finance',
    subfolder: 'Invoices & Billing',
    yearAware: true,
  },
  {
    id: 'budgets-finance',
    keywords: [
      'budget',
      'budgets',
      'bajet',
      'forecast',
      'expense',
      'expenses',
      'finance',
      'financial',
      'kewangan',
      'akaun',
      'ledger',
      'pnl',
      'revenue',
      'audit',
      'valuation',
      'capex',
      'opex',
      'costing',
    ],
    folderAliases: ['budget', 'budgets', 'finance', 'financial', 'forecast', 'accounts', 'accounting', 'kewangan'],
    department: 'Finance',
    subfolder: 'Budgets & Forecasts',
    yearAware: true,
  },
  {
    id: 'proposals-sales',
    keywords: [
      'proposal',
      'proposals',
      'cadangan',
      'pitch',
      'deck',
      'quotation',
      'quote',
      'quotes',
      'sebut',
      'harga',
      'rfp',
      'rfq',
      'tender',
      'client',
      'sales',
      'commercial',
      'deal',
      'prospect',
      'ratecard',
      'rate',
      'sponsorship',
      'package',
    ],
    folderAliases: ['proposal', 'proposals', 'pitch', 'client', 'clients', 'sales', 'commercial', 'quotations', 'decks', 'sponsorship'],
    department: 'Commercial',
    subfolder: 'Proposals & Pitch Decks',
  },
  {
    id: 'contracts-legal',
    keywords: [
      'contract',
      'contracts',
      'kontrak',
      'nda',
      'agreement',
      'agreements',
      'perjanjian',
      'legal',
      'policy',
      'policies',
      'polisi',
      'terms',
      'compliance',
      'msa',
      'mou',
      'sla',
      'amendment',
      'addendum',
      'license',
      'licence',
    ],
    folderAliases: ['contract', 'contracts', 'legal', 'agreement', 'agreements', 'nda', 'compliance', 'policies'],
    department: 'Legal',
    subfolder: 'Contracts & Agreements',
  },
  {
    id: 'reports-analytics',
    keywords: [
      'report',
      'reports',
      'laporan',
      'analytics',
      'analysis',
      'kpi',
      'metrics',
      'performance',
      'dashboard',
      'summary',
      'quarterly',
      'monthly',
      'annual',
      'postmortem',
      'insights',
      'ratings',
    ],
    folderAliases: ['report', 'reports', 'analytics', 'kpi', 'performance', 'insights', 'monthly', 'quarterly'],
    department: 'Reports',
    subfolder: 'Performance Reports',
    yearAware: true,
  },
  {
    id: 'meetings-minutes',
    keywords: [
      'meeting',
      'meetings',
      'minutes',
      'minit',
      'mesyuarat',
      'agenda',
      'notes',
      'mom',
      'recap',
      'sync',
      'standup',
      'townhall',
      'briefing',
      'brainstorm',
      'workshop',
    ],
    folderAliases: ['meeting', 'meetings', 'minutes', 'notes', 'mom', 'sync'],
    department: 'Operations',
    subfolder: 'Meeting Notes',
  },
  {
    id: 'operations-schedules',
    keywords: [
      'ops',
      'operations',
      'tracker',
      'trackers',
      'sop',
      'schedule',
      'schedules',
      'jadual',
      'roster',
      'rundown',
      'inventory',
      'logistics',
      'process',
      'checklist',
      'workflow',
      'runbook',
      'timeline',
    ],
    folderAliases: ['ops', 'operations', 'tracker', 'trackers', 'sop', 'schedule', 'schedules', 'roster', 'rundown', 'rundowns'],
    department: 'Operations',
    subfolder: 'Trackers & SOPs',
  },
  {
    id: 'marketing-campaigns',
    keywords: [
      'brand',
      'marketing',
      'campaign',
      'campaigns',
      'kempen',
      'social',
      'media',
      'press',
      'release',
      'launch',
      'copy',
      'newsletter',
      'promo',
      'promotion',
      'promosi',
      'creative',
      'editorial',
      'script',
      'content',
      'pr',
    ],
    folderAliases: ['marketing', 'campaign', 'campaigns', 'brand', 'social', 'editorial', 'press', 'pr', 'promo', 'content'],
    department: 'Marketing',
    subfolder: 'Campaigns & Content',
  },
  {
    id: 'design-assets',
    keywords: [
      'design',
      'wireframe',
      'mockup',
      'figma',
      'asset',
      'assets',
      'logo',
      'logos',
      'photo',
      'photos',
      'gambar',
      'banner',
      'poster',
      'keyvisual',
      'artwork',
      'thumbnail',
      'brandbook',
      'guidelines',
    ],
    folderAliases: ['design', 'assets', 'creative', 'artwork', 'logos', 'brand', 'media', 'visuals'],
    department: 'Design',
    subfolder: 'Creative Assets',
  },
  {
    id: 'product-engineering',
    keywords: [
      'roadmap',
      'spec',
      'specs',
      'prd',
      'engineering',
      'architecture',
      'api',
      'release',
      'sprint',
      'tech',
      'technical',
      'system',
      'deployment',
      'qa',
      'uat',
      'bug',
      'migration',
    ],
    folderAliases: ['product', 'engineering', 'tech', 'technical', 'specs', 'roadmap', 'uat', 'qa', 'architecture'],
    department: 'Product & Tech',
    subfolder: 'Specs & Roadmaps',
  },
  {
    id: 'people-hr',
    keywords: [
      'hr',
      'hiring',
      'recruitment',
      'resume',
      'cv',
      'candidate',
      'onboarding',
      'handbook',
      'offer',
      'appraisal',
      'payroll',
      'gaji',
      'leave',
      'cuti',
      'staff',
      'employee',
      'training',
      'latihan',
      'intern',
    ],
    folderAliases: ['hr', 'people', 'hiring', 'recruitment', 'onboarding', 'payroll', 'training', 'staff', 'team'],
    department: 'People & HR',
    subfolder: 'Team & HR Docs',
  },
];

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'into',
  'this',
  'that',
  'copy',
  'final',
  'draft',
  'edited',
  'edit',
  'updated',
  'update',
  'new',
  'old',
  'rev',
  'version',
  'ver',
  'file',
  'doc',
  'docs',
  'document',
  'untitled',
  'scan',
  'scanned',
  'img',
  'image',
  'screenshot',
  'sheet',
  'slide',
  'slides',
  'pdf',
  'xlsx',
  'docx',
  'pptx',
  'csv',
  'png',
  'jpg',
  'jpeg',
  'dan',
  'untuk',
  'yang',
  'dari',
  'pada',
  'dengan',
]);

interface ParsedTitle {
  tokens: string[];
  meaningfulTokens: string[];
  bigrams: string[];
  years: string[];
  quarters: string[];
  normalizedText: string;
}

function stripExtension(name: string): string {
  return name.replace(/\.[a-z0-9]{1,5}$/i, '');
}

function parseTitle(rawTitle: string): ParsedTitle {
  const withoutExt = stripExtension(rawTitle);
  // Split camelCase, PascalCase, and letter-digit boundaries while preserving full tokens too
  const expanded = withoutExt
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-zA-Z])(\d)/g, '$1 $2')
    .replace(/(\d)([a-zA-Z])/g, '$1 $2');

  const rawTokens = expanded
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !/^v\d+$/.test(t));

  // Keep joined alphanumeric tokens (e.g. Q4, FY26, TV3) from unexpanded chunks as well
  const chunkTokens = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !/^v\d+$/.test(t));

  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const t of [...chunkTokens, ...rawTokens]) {
    if (!seen.has(t)) {
      seen.add(t);
      tokens.push(t);
    }
  }

  const meaningfulTokens = tokens.filter(
    (t) => !STOP_WORDS.has(t) && !/^\d{1,3}$/.test(t)
  );

  const bigrams: string[] = [];
  for (let i = 0; i < meaningfulTokens.length - 1; i += 1) {
    bigrams.push(`${meaningfulTokens[i]} ${meaningfulTokens[i + 1]}`);
  }

  const years = tokens.filter((t) => /^20[2-3]\d$/.test(t));
  const quarters = tokens.filter((t) => /^q[1-4]$/.test(t));

  return {
    tokens,
    meaningfulTokens,
    bigrams,
    years,
    quarters,
    normalizedText: meaningfulTokens.join(' '),
  };
}

function isLikelyDraftOrAmbiguous(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.includes('draft') ||
    lower.includes('brainstorm') ||
    lower.includes('untitled') ||
    lower.includes('copy of') ||
    lower.includes('screenshot') ||
    lower.includes('temp') ||
    lower.includes('scratch') ||
    /^img[_-]?\d+/i.test(name) ||
    /^pxl[_-]?\d+/i.test(name)
  );
}

function matchDomainRules(parsed: ParsedTitle): Array<{ rule: DomainRule; hits: string[] }> {
  const tokenSet = new Set(parsed.tokens);
  const results: Array<{ rule: DomainRule; hits: string[] }> = [];

  for (const rule of DOMAIN_RULES) {
    const hits = rule.keywords.filter((kw) => tokenSet.has(kw));
    if (hits.length > 0) {
      results.push({ rule, hits });
    }
  }

  results.sort((a, b) => b.hits.length - a.hits.length);
  return results;
}

interface FolderPatternProfile {
  folder: DriveFolderItem;
  leafTokens: string[];
  pathTokens: string[];
  years: string[];
  quarters: string[];
  sampleCount: number;
  sampleTokenCounts: Map<string, number>;
  sampleBigrams: Set<string>;
  dominantCategory: FileCategory | null;
  dominantCategoryRatio: number;
}

function buildFolderProfiles(
  folders: DriveFolderItem[],
  samples: SharedDriveFileSample[]
): {
  profiles: FolderPatternProfile[];
  tokenFolderFrequency: Map<string, number>;
  totalPopulatedFolders: number;
} {
  const samplesByFolder = new Map<string, SharedDriveFileSample[]>();
  for (const s of samples) {
    const list = samplesByFolder.get(s.parentId) ?? [];
    list.push(s);
    samplesByFolder.set(s.parentId, list);
  }

  const tokenFolderFrequency = new Map<string, number>();
  const profiles: FolderPatternProfile[] = [];
  let totalPopulatedFolders = 0;

  for (const folder of folders) {
    const leafParsed = parseTitle(folder.name);
    const pathParsed = parseTitle(folder.path);
    const folderSamples = samplesByFolder.get(folder.id) ?? [];

    const sampleTokenCounts = new Map<string, number>();
    const sampleBigrams = new Set<string>();
    const categoryCounts = new Map<FileCategory, number>();
    const seenFolderTokens = new Set<string>();

    if (folderSamples.length > 0) {
      totalPopulatedFolders += 1;
    }

    for (const sample of folderSamples) {
      const parsed = parseTitle(sample.name);
      categoryCounts.set(sample.category, (categoryCounts.get(sample.category) ?? 0) + 1);
      for (const bg of parsed.bigrams) {
        sampleBigrams.add(bg);
      }
      const uniqueInFile = new Set(parsed.meaningfulTokens);
      for (const tok of uniqueInFile) {
        sampleTokenCounts.set(tok, (sampleTokenCounts.get(tok) ?? 0) + 1);
        seenFolderTokens.add(tok);
      }
    }

    for (const tok of seenFolderTokens) {
      tokenFolderFrequency.set(tok, (tokenFolderFrequency.get(tok) ?? 0) + 1);
    }

    let dominantCategory: FileCategory | null = null;
    let dominantCount = 0;
    for (const [cat, count] of categoryCounts.entries()) {
      if (count > dominantCount) {
        dominantCount = count;
        dominantCategory = cat;
      }
    }

    profiles.push({
      folder,
      leafTokens: leafParsed.meaningfulTokens,
      pathTokens: pathParsed.meaningfulTokens,
      years: pathParsed.years,
      quarters: pathParsed.quarters,
      sampleCount: folderSamples.length,
      sampleTokenCounts,
      sampleBigrams,
      dominantCategory,
      dominantCategoryRatio:
        folderSamples.length > 0 ? dominantCount / folderSamples.length : 0,
    });
  }

  return { profiles, tokenFolderFrequency, totalPopulatedFolders };
}

export function suggestDestinationsForFiles(
  files: DriveFileItem[],
  existingFolders: DriveFolderItem[],
  sharedDrives: DriveSharedDrive[],
  defaultSharedDriveName: string,
  sharedDriveFileSamples: SharedDriveFileSample[] = [],
  pastMoves: MovedFileRecord[] = []
): AutoSortItem[] {
  const subfolders = existingFolders.filter((f) => !f.isSharedDriveRoot);
  const candidateFolders = subfolders.length > 0 ? subfolders : existingFolders;

  const { profiles, tokenFolderFrequency, totalPopulatedFolders } = buildFolderProfiles(
    candidateFolders,
    sharedDriveFileSamples
  );

  // Index active user move history (excluding undone records) by valid Shared Drive folder
  const folderById = new Map(existingFolders.map((f) => [f.id, f]));
  const folderByPath = new Map(existingFolders.map((f) => [f.path.toLowerCase(), f]));

  const activePastMoves = pastMoves
    .filter((rec) => !rec.undone)
    .map((rec, idx) => {
      const targetFolder =
        folderById.get(rec.destinationFolderId) ??
        folderByPath.get(rec.destinationPath.toLowerCase()) ??
        null;
      return {
        record: rec,
        targetFolder,
        parsed: parseTitle(rec.fileName),
        recencyWeight: Math.max(0.5, 1.3 - idx * 0.04),
      };
    })
    .filter((entry) => entry.targetFolder !== null);

  return files.map((file) => {
    if (sharedDrives.length === 0) {
      return {
        file,
        approved: false,
        destinationPath: '',
        destinationFolderId: null,
        isNewFolder: false,
        suggestionReason: 'No Shared Drives accessible',
      };
    }

    const parsed = parseTitle(file.name);
    const domainMatches = matchDomainRules(parsed);
    const topDomain = domainMatches[0] ?? null;

    let bestFolder: DriveFolderItem | null = null;
    let bestScore = 0;
    let bestReason = '';

    for (const profile of profiles) {
      const { folder } = profile;
      let score = 0;
      const reasons: string[] = [];

      // 1. Direct match against folder leaf name and full Shared Drive hierarchy path
      let folderMatchPoints = 0;
      const matchedLeafWords: string[] = [];

      if (
        folder.name.length >= 3 &&
        parsed.normalizedText.includes(parseTitle(folder.name).normalizedText) &&
        parseTitle(folder.name).normalizedText.length >= 3
      ) {
        folderMatchPoints += 4.5;
        matchedLeafWords.push(folder.name);
      }

      for (const ft of profile.leafTokens) {
        if (parsed.meaningfulTokens.includes(ft)) {
          folderMatchPoints += 3.2;
          matchedLeafWords.push(ft);
        } else if (
          ft.length >= 4 &&
          parsed.meaningfulTokens.some((t) => t.length >= 4 && (t.includes(ft) || ft.includes(t)))
        ) {
          folderMatchPoints += 1.5;
        }
      }

      for (const pt of profile.pathTokens) {
        if (profile.leafTokens.includes(pt)) continue;
        if (parsed.meaningfulTokens.includes(pt)) {
          folderMatchPoints += 1.6;
        }
      }

      if (folderMatchPoints > 0) {
        score += folderMatchPoints;
        reasons.push(`Matches folder "${folder.name}"`);
      }

      // 2. Year & quarter alignment (prevent routing 2026 files into 2024 folders)
      if (parsed.years.length > 0 && profile.years.length > 0) {
        const yearMatches = parsed.years.some((y) => profile.years.includes(y));
        if (yearMatches) {
          score += 2.2;
        } else {
          score -= 2.5;
        }
      }
      if (parsed.quarters.length > 0 && profile.quarters.length > 0) {
        if (parsed.quarters.some((q) => profile.quarters.includes(q))) {
          score += 1.5;
        }
      }

      // 3. Sorting pattern learned from files already organized inside this Shared Drive folder
      if (profile.sampleCount > 0) {
        let patternScore = 0;
        let matchedSampleTokenCount = 0;

        for (const tok of parsed.meaningfulTokens) {
          if (/^20[2-3]\d$/.test(tok)) continue; // year alone shouldn't count as file-content pattern
          const countInFolder = profile.sampleTokenCounts.get(tok) ?? 0;
          if (countInFolder > 0) {
            const df = tokenFolderFrequency.get(tok) ?? 1;
            const idf = 1 + Math.log((Math.max(1, totalPopulatedFolders) + 1) / df);
            const densityBoost = countInFolder >= 2 ? 1.35 : 1.0;
            patternScore += 1.8 * idf * densityBoost;
            matchedSampleTokenCount += 1;
          }
        }

        for (const bg of parsed.bigrams) {
          if (profile.sampleBigrams.has(bg)) {
            patternScore += 2.6;
          }
        }

        if (
          profile.sampleCount >= 2 &&
          profile.dominantCategory === file.category &&
          profile.dominantCategoryRatio >= 0.6 &&
          matchedSampleTokenCount > 0
        ) {
          patternScore += 1.1;
        }

        if (patternScore >= 1.8) {
          const cappedPattern = Math.min(patternScore, 14);
          score += cappedPattern;
          reasons.push(
            `Similar to ${profile.sampleCount} ${
              profile.sampleCount === 1 ? 'file' : 'files'
            } in "${folder.name}"`
          );
        }
      }

      // 4. Personal sorting pattern learned from the user's past move history
      let historyScore = 0;
      let matchedPastFileName = '';
      for (const past of activePastMoves) {
        if (past.targetFolder?.id !== folder.id) continue;
        const sharedTokens = parsed.meaningfulTokens.filter(
          (t) => !/^20[2-3]\d$/.test(t) && past.parsed.meaningfulTokens.includes(t)
        );
        const sharedBigrams = parsed.bigrams.filter((bg) => past.parsed.bigrams.includes(bg));
        if (sharedTokens.length > 0 || sharedBigrams.length > 0) {
          const matchPoints =
            (sharedTokens.length * 2.4 +
              sharedBigrams.length * 2.5 +
              (past.record.category === file.category ? 0.8 : 0)) *
            past.recencyWeight;
          if (matchPoints > historyScore) {
            historyScore = matchPoints;
            matchedPastFileName = past.record.fileName;
          }
        }
      }

      if (historyScore > 0) {
        score += Math.min(historyScore, 12);
        reasons.push(`Matches past move "${matchedPastFileName}"`);
      }

      // 5. Semantic domain affinity against existing Shared Drive folder aliases
      if (domainMatches.length > 0) {
        let semanticPoints = 0;
        for (const dm of domainMatches.slice(0, 2)) {
          const aliasHits = profile.pathTokens.filter((pt) => dm.rule.folderAliases.includes(pt));
          const leafAliasHits = profile.leafTokens.filter((lt) =>
            dm.rule.folderAliases.includes(lt)
          );
          if (leafAliasHits.length > 0) {
            semanticPoints += 2.6 * dm.hits.length;
          } else if (aliasHits.length > 0) {
            semanticPoints += 1.4 * dm.hits.length;
          }
        }
        if (semanticPoints > 0) {
          score += Math.min(semanticPoints, 6);
          if (reasons.length === 0) {
            reasons.push(`Title keywords match "${folder.name}"`);
          }
        }
      }

      // Prefer dedicated subfolders over Shared Drive root when scores are close
      if (!folder.isSharedDriveRoot && score > 0) {
        score += 0.4;
      }

      if (score > bestScore) {
        bestScore = score;
        bestFolder = folder;
        bestReason = reasons[0] || `Matches "${folder.name}"`;
      }
    }

    if (bestFolder && bestScore >= 2.6) {
      return {
        file,
        approved: !isLikelyDraftOrAmbiguous(file.name) && bestScore >= 3.2,
        destinationPath: bestFolder.path,
        destinationFolderId: bestFolder.id,
        isNewFolder: false,
        suggestionReason: bestReason,
      };
    }

    // Fallback: propose a well-structured Shared Drive subfolder anchored to any existing department folder
    let department: string;
    let subfolder: string;
    let reason: string;

    if (topDomain) {
      department = topDomain.rule.department;
      const yearPrefix =
        topDomain.rule.yearAware && parsed.years[0] ? `${parsed.years[0]} ` : '';
      subfolder = `${yearPrefix}${topDomain.rule.subfolder}`;
      reason = `Suggested from title (${topDomain.hits.slice(0, 2).join(', ')})`;
    } else if (file.category === 'sheets') {
      department = 'Operations';
      subfolder = parsed.years[0] ? `${parsed.years[0]} Spreadsheets` : 'Spreadsheets';
      reason = 'Suggested from spreadsheet file type';
    } else if (file.category === 'slides') {
      department = 'Commercial';
      subfolder = 'Presentations';
      reason = 'Suggested from presentation deck type';
    } else if (file.category === 'pdf') {
      department = 'Documents';
      subfolder = 'PDFs & Records';
      reason = 'Suggested from PDF document type';
    } else if (file.category === 'image') {
      department = 'Design';
      subfolder = 'Media Assets';
      reason = 'Suggested from image asset type';
    } else {
      department = 'Documents';
      subfolder = 'General';
      reason = 'Default Shared Drive staging folder';
    }

    const lowerTitle = file.name.toLowerCase();
    const matchingDrive =
      sharedDrives.find((d) => lowerTitle.includes(d.name.toLowerCase())) ??
      sharedDrives.find((d) => d.name.toLowerCase() === defaultSharedDriveName.toLowerCase()) ??
      sharedDrives[0];

    // Prefer an existing folder inside the chosen Shared Drive whose name aligns with the department
    const existingDeptFolder = candidateFolders.find(
      (f) =>
        f.driveId === matchingDrive.id &&
        !f.isSharedDriveRoot &&
        (f.name.toLowerCase() === department.toLowerCase() ||
          (topDomain &&
            parseTitle(f.name).meaningfulTokens.some((t) =>
              topDomain.rule.folderAliases.includes(t)
            )))
    );

    if (existingDeptFolder && existingDeptFolder.name.toLowerCase() === subfolder.toLowerCase()) {
      return {
        file,
        approved: !isLikelyDraftOrAmbiguous(file.name),
        destinationPath: existingDeptFolder.path,
        destinationFolderId: existingDeptFolder.id,
        isNewFolder: false,
        suggestionReason: reason,
      };
    }

    const proposedPath = existingDeptFolder
      ? `${existingDeptFolder.path} / ${subfolder}`
      : `${matchingDrive.name} / ${department} / ${subfolder}`;

    return {
      file,
      approved: Boolean(topDomain) && !isLikelyDraftOrAmbiguous(file.name),
      destinationPath: proposedPath,
      destinationFolderId: null,
      isNewFolder: true,
      suggestionReason: reason,
    };
  });
}
