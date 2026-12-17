const mongoose = require('mongoose');
const LeetCodeDaily = require('./leetcodeDaily.model');
const LeetCodePractice = require('./leetcodePractice.model');
const User = require('../auth/auth.model');
const { getTodayDate, addDays } = require('../../utils/dateUtils');
const { ApiError } = require('../../middleware/error.middleware');
const { DSA_TOPICS, CURATED_DSA_QUESTIONS } = require('./dsaCurriculum.data');
const { PREP_GUIDE } = require('./prepGuide.data');

// Cache structures to prevent hitting LeetCode rate limits
const cache = {
  daily: { timestamp: 0, data: null },
  users: new Map(), // username -> { timestamp, data }
  topicProblems: new Map(), // topicTag_difficulty -> { timestamp, data }
};

const DAILY_CACHE_TTL = 10 * 60 * 1000; // 10 minutes
const USER_CACHE_TTL = 3 * 60 * 1000;   // 3 minutes
const LIVE_PROBLEMS_CACHE_TTL = 12 * 60 * 60 * 1000; // 12 hours

const LEETCODE_GRAPHQL_URL = 'https://leetcode.com/graphql';

/**
 * Fetch today's official LeetCode Daily Challenge.
 */
async function getDailyProblem(userId) {
  const today = getTodayDate();
  let dailyData = null;

  if (cache.daily.data && Date.now() - cache.daily.timestamp < DAILY_CACHE_TTL) {
    dailyData = { ...cache.daily.data };
  } else {
    try {
      const res = await fetch(LEETCODE_GRAPHQL_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'EduTrack-Student-Portal/1.0 (Student Dashboard)',
        },
        body: JSON.stringify({
          query: `
            query questionOfToday {
              activeDailyCodingChallengeQuestion {
                date
                link
                question {
                  questionFrontendId
                  title
                  titleSlug
                  difficulty
                  topicTags {
                    name
                    slug
                  }
                }
              }
            }
          `,
        }),
        signal: AbortSignal.timeout(8000),
      });

      const json = await res.json();
      const challenge = json?.data?.activeDailyCodingChallengeQuestion;
      if (challenge?.question) {
        const q = challenge.question;
        dailyData = {
          date: challenge.date || today,
          problemNumber: q.questionFrontendId || '',
          title: q.title || 'Daily Challenge',
          titleSlug: q.titleSlug || '',
          difficulty: q.difficulty || 'Medium',
          topicTags: Array.isArray(q.topicTags) ? q.topicTags.map(t => t.name) : [],
          link: `https://leetcode.com${challenge.link || `/problems/${q.titleSlug}/`}`,
        };
        cache.daily = { timestamp: Date.now(), data: dailyData };
      }
    } catch (err) {
      console.warn('[LeetCode] Could not fetch live daily challenge:', err.message);
      if (cache.daily.data) dailyData = { ...cache.daily.data };
    }
  }

  // Graceful fallback if LeetCode GraphQL is temporarily unreachable
  if (!dailyData) {
    dailyData = {
      date: today,
      problemNumber: '1614',
      title: 'Maximum Nesting Depth of the Parentheses',
      titleSlug: 'maximum-nesting-depth-of-the-parentheses',
      difficulty: 'Easy',
      topicTags: ['String', 'Stack'],
      link: 'https://leetcode.com/problems/maximum-nesting-depth-of-the-parentheses/',
    };
  }

  // Check user's saved status for this daily question if userId is provided
  let userStatus = 'not-started';
  if (userId) {
    let record = await LeetCodeDaily.findOne({ userId, date: dailyData.date });
    if (record) {
      userStatus = record.status;
    }

    // Auto-fetch: If not already solved, check if user has solved it on LeetCode!
    if (userStatus !== 'solved') {
      try {
        const user = await User.findById(userId);
        if (user?.leetcodeUsername) {
          const profile = await getUserProfile(user.leetcodeUsername);
          if (profile?.recentSolvedSlugs?.includes(dailyData.titleSlug)) {
            userStatus = 'solved';
            if (!record) {
              record = new LeetCodeDaily({
                userId,
                date: dailyData.date,
                problemNumber: dailyData.problemNumber,
                title: dailyData.title,
                titleSlug: dailyData.titleSlug,
                difficulty: dailyData.difficulty,
                status: 'solved',
                solvedAt: new Date(),
              });
            } else {
              record.status = 'solved';
              record.solvedAt = new Date();
            }
            await record.save();
          } else if (profile?.recentAttemptedSlugs?.includes(dailyData.titleSlug) && userStatus === 'not-started') {
            userStatus = 'attempted';
          }
        }
      } catch (e) {
        // Silently continue if network/user lookup fails
      }
    }
  }

  return {
    ...dailyData,
    status: userStatus,
  };
}

/**
 * Fetch LeetCode public profile, ranking, and solved breakdown.
 */
async function getUserProfile(username) {
  if (!username || typeof username !== 'string') {
    throw new ApiError(400, 'Valid LeetCode username is required.', 'BAD_REQUEST');
  }

  const clean = username.trim().toLowerCase();
  const cached = cache.users.get(clean);
  if (cached && Date.now() - cached.timestamp < USER_CACHE_TTL) {
    return cached.data;
  }

  try {
    const res = await fetch(LEETCODE_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'EduTrack-Student-Portal/1.0',
      },
      body: JSON.stringify({
        query: `
          query userProfile($username: String!) {
            matchedUser(username: $username) {
              username
              profile {
                ranking
                userAvatar
                realName
              }
              submitStatsGlobal {
                acSubmissionNum {
                  difficulty
                  count
                }
              }
              userCalendar {
                streak
                totalActiveDays
              }
            }
            recentAcSubmissionList(username: $username, limit: 30) {
              titleSlug
            }
            recentSubmissionList(username: $username) {
              titleSlug
              statusDisplay
            }
          }
        `,
        variables: { username: clean },
      }),
      signal: AbortSignal.timeout(9000),
    });

    const json = await res.json();
    const matched = json?.data?.matchedUser;
    if (!matched) {
      throw new ApiError(404, `LeetCode profile for "${clean}" not found.`, 'NOT_FOUND');
    }

    const acStats = matched.submitStatsGlobal?.acSubmissionNum || [];
    const allStat = acStats.find(s => s.difficulty === 'All') || { count: 0 };
    const easyStat = acStats.find(s => s.difficulty === 'Easy') || { count: 0 };
    const mediumStat = acStats.find(s => s.difficulty === 'Medium') || { count: 0 };
    const hardStat = acStats.find(s => s.difficulty === 'Hard') || { count: 0 };

    const recentAcList = json?.data?.recentAcSubmissionList || [];
    const recentSubList = json?.data?.recentSubmissionList || [];

    const recentSolvedSlugs = Array.from(new Set([
      ...recentAcList.map(s => s.titleSlug).filter(Boolean),
      ...recentSubList.filter(s => s.statusDisplay === 'Accepted').map(s => s.titleSlug).filter(Boolean),
    ]));

    const recentAttemptedSlugs = Array.from(new Set(
      recentSubList.filter(s => s.statusDisplay !== 'Accepted').map(s => s.titleSlug).filter(Boolean)
    ));

    const profileData = {
      username: matched.username,
      realName: matched.profile?.realName || matched.username,
      avatar: matched.profile?.userAvatar || '',
      ranking: matched.profile?.ranking || 0,
      currentStreak: matched.userCalendar?.streak || 0,
      totalActiveDays: matched.userCalendar?.totalActiveDays || 0,
      totalSolved: allStat.count || 0,
      easySolved: easyStat.count || 0,
      mediumSolved: mediumStat.count || 0,
      hardSolved: hardStat.count || 0,
      recentSolvedSlugs,
      recentAttemptedSlugs,
    };

    cache.users.set(clean, { timestamp: Date.now(), data: profileData });
    return profileData;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, `Failed to query LeetCode API: ${err.message}`, 'BAD_GATEWAY');
  }
}

/**
 * Connect LeetCode username to authenticated user's profile.
 */
async function connectAccount(userId, username) {
  const profile = await getUserProfile(username);
  await User.findByIdAndUpdate(userId, { leetcodeUsername: profile.username });
  return profile;
}

/**
 * Update daily problem status for user (Not Started / Attempted / Solved).
 */
async function updateDailyStatus(userId, { date, problemNumber, title, titleSlug, difficulty, status }) {
  const targetDate = date || getTodayDate();
  const validStatus = ['not-started', 'attempted', 'solved'].includes(status) ? status : 'not-started';

  const record = await LeetCodeDaily.findOneAndUpdate(
    { userId, date: targetDate },
    {
      problemNumber: problemNumber || '',
      title: (title || 'Daily Challenge').trim(),
      titleSlug: (titleSlug || '').trim(),
      difficulty: difficulty || 'Medium',
      status: validStatus,
      solvedAt: validStatus === 'solved' ? new Date() : null,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return record;
}

/**
 * Calculate streak and return complete daily challenge history for student.
 */
async function getDailyHistory(userId) {
  const records = await LeetCodeDaily.find({ userId }).sort({ date: -1 });

  const solvedDates = new Set(
    records.filter(r => r.status === 'solved').map(r => r.date)
  );

  const today = getTodayDate();
  let currentStreak = 0;
  let curr = today;

  if (!solvedDates.has(curr)) {
    curr = addDays(curr, -1);
  }

  while (solvedDates.has(curr)) {
    currentStreak++;
    curr = addDays(curr, -1);
  }

  const sortedDates = Array.from(solvedDates).sort();
  let longestStreak = 0;
  let tempStreak = 0;
  let lastDate = null;

  for (const d of sortedDates) {
    if (!lastDate) {
      tempStreak = 1;
    } else {
      const expected = addDays(lastDate, 1);
      if (d === expected) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak);
    lastDate = d;
  }

  const solvedCount = records.filter(r => r.status === 'solved').length;
  const attemptedCount = records.filter(r => r.status === 'attempted').length;

  return {
    records,
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    solvedCount,
    attemptedCount,
    totalTracked: records.length,
  };
}

/**
 * Query live problems dynamically from LeetCode GraphQL by topic tag.
 */
async function fetchLiveLeetCodeProblems(tagSlug, difficulty = null, limit = 50) {
  const cacheKey = `${tagSlug || 'all'}_${difficulty || 'all'}_${limit}`;
  const cached = cache.topicProblems.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < LIVE_PROBLEMS_CACHE_TTL) {
    return cached.data;
  }

  try {
    const filters = {};
    if (tagSlug) filters.tags = [tagSlug];
    if (difficulty && ['EASY', 'MEDIUM', 'HARD'].includes(difficulty.toUpperCase())) {
      filters.difficulty = difficulty.toUpperCase();
    }

    const res = await fetch(LEETCODE_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'EduTrack-Student-Portal/1.0',
      },
      body: JSON.stringify({
        query: `
          query problemsetQuestionList($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
            problemsetQuestionList: questionList(
              categorySlug: $categorySlug
              limit: $limit
              skip: $skip
              filters: $filters
            ) {
              total: totalNum
              questions: data {
                acRate
                difficulty
                frontendQuestionId: questionFrontendId
                isFavor
                paidOnly: isPaidOnly
                title
                titleSlug
                topicTags {
                  name
                  slug
                }
              }
            }
          }
        `,
        variables: {
          categorySlug: '',
          limit,
          skip: 0,
          filters,
        },
      }),
      signal: AbortSignal.timeout(9000),
    });

    const json = await res.json();
    const questions = json?.data?.problemsetQuestionList?.questions || [];
    const formatted = questions
      .filter(q => !q.paidOnly) // Only open public questions
      .map(q => ({
        problemId: q.frontendQuestionId,
        title: q.title,
        titleSlug: q.titleSlug,
        difficulty: q.difficulty === 'EASY' ? 'Easy' : q.difficulty === 'HARD' ? 'Hard' : 'Medium',
        acceptance: q.acRate ? `${q.acRate.toFixed(1)}%` : '50.0%',
        topicTags: Array.isArray(q.topicTags) ? q.topicTags.map(t => t.name) : [],
        link: `https://leetcode.com/problems/${q.titleSlug}/`,
      }));

    cache.topicProblems.set(cacheKey, { timestamp: Date.now(), data: formatted });
    return formatted;
  } catch (err) {
    console.warn(`[LeetCode] Could not fetch live questions for tag "${tagSlug}":`, err.message);
    if (cached) return cached.data;
    return [];
  }
}

/**
 * Return all registered DSA topic categories.
 */
function getDsaTopics() {
  return DSA_TOPICS;
}

/**
 * Retrieve topic problems with mastery tiers (Basic, Intermediate, Advanced),
 * FAANG tags, sheets, and the student's status.
 * By default, solved problems are filtered out of the unsolved view!
 */
async function getTopicProblems(userId, query = {}) {
  const {
    topic = 'arrays',
    level = 'all', // 'basic' | 'intermediate' | 'advanced' | 'all'
    difficulty = 'all', // 'Easy' | 'Medium' | 'Hard' | 'all'
    sheet = 'all', // 'Striver SDE' | 'NeetCode 150' | 'Blind 75' | 'Love Babbar 450' | 'all'
    company = 'all', // 'Google' | 'Meta' | 'Amazon' | etc.
    search = '',
    statusFilter = 'unsolved', // 'unsolved' | 'solved' | 'all'
  } = query;

  // 1. Fetch student's tracked practice statuses for this user
  let userPractices = [];
  let userSolvedSlugs = new Set();
  if (userId) {
    userPractices = await LeetCodePractice.find({ userId });
    userPractices.forEach(p => {
      if (p.status === 'solved') {
        userSolvedSlugs.add(p.titleSlug);
      }
    });

    // Check if user has connected LeetCode profile to also auto-sync recent solves
    try {
      const user = await User.findById(userId);
      if (user?.leetcodeUsername) {
        const profile = await getUserProfile(user.leetcodeUsername);
        (profile?.recentSolvedSlugs || []).forEach(slug => userSolvedSlugs.add(slug));
      }
    } catch {}
  }

  const practiceStatusMap = new Map();
  userPractices.forEach(p => {
    practiceStatusMap.set(p.titleSlug, {
      status: p.status,
      solvedAt: p.solvedAt,
      notes: p.notes,
    });
  });

  // 2. Select curated problems matching the topic
  let topicProblems = [];
  if (topic === 'all') {
    topicProblems = [...CURATED_DSA_QUESTIONS];
  } else {
    topicProblems = CURATED_DSA_QUESTIONS.filter(p => p.topic === topic);
  }

  // If topic has fewer problems, enrich with live LeetCode GraphQL questions dynamically
  const topicMeta = DSA_TOPICS.find(t => t.id === topic);
  if (topicMeta && topicProblems.length < 8) {
    const liveQuestions = await fetchLiveLeetCodeProblems(topicMeta.tagSlug, null, 20);
    const existingSlugs = new Set(topicProblems.map(p => p.titleSlug));

    liveQuestions.forEach(lq => {
      if (!existingSlugs.has(lq.titleSlug)) {
        const inferredLevel = lq.difficulty === 'Easy' ? 'basic' : lq.difficulty === 'Hard' ? 'advanced' : 'intermediate';
        topicProblems.push({
          problemId: lq.problemId,
          title: lq.title,
          titleSlug: lq.titleSlug,
          difficulty: lq.difficulty,
          topic: topic,
          level: inferredLevel,
          acceptance: lq.acceptance,
          companies: ['FAANG Top Pick', 'Amazon', 'Microsoft'],
          sheets: ['LeetCode Top Interview'],
          summary: `Official LeetCode problem under ${topicMeta.name}.`,
        });
        existingSlugs.add(lq.titleSlug);
      }
    });
  }

  // 3. Attach student's current status and live links
  const merged = topicProblems.map(p => {
    const userTracked = practiceStatusMap.get(p.titleSlug);
    let finalStatus = userTracked?.status || 'todo';
    let solvedAt = userTracked?.solvedAt || null;

    // Check if verified solved on LeetCode public profile
    if (userSolvedSlugs.has(p.titleSlug)) {
      finalStatus = 'solved';
      if (!solvedAt) solvedAt = userTracked?.solvedAt || new Date();
    }

    return {
      ...p,
      status: finalStatus,
      solvedAt,
      notes: userTracked?.notes || '',
      link: `https://leetcode.com/problems/${p.titleSlug}/`,
    };
  });

  // Calculate overall stats for this topic before status filtering
  const totalInTopic = merged.length;
  const solvedInTopic = merged.filter(p => p.status === 'solved').length;
  const attemptedInTopic = merged.filter(p => p.status === 'attempted').length;
  const unsolvedInTopic = totalInTopic - solvedInTopic;

  // 4. Apply filters
  let filtered = merged;

  // Status Filter: The user requested "the question we solved dont show that in the unsolved filled only show in hte log"
  if (statusFilter === 'unsolved') {
    filtered = filtered.filter(p => p.status !== 'solved');
  } else if (statusFilter === 'solved') {
    filtered = filtered.filter(p => p.status === 'solved');
  }

  // Level Filter (Basic, Intermediate, Advanced)
  if (level !== 'all') {
    filtered = filtered.filter(p => p.level === level);
  }

  // Difficulty Filter
  if (difficulty !== 'all') {
    filtered = filtered.filter(p => p.difficulty === difficulty);
  }

  // Curated Sheet Filter (Striver, NeetCode 150, Blind 75, Love Babbar 450)
  if (sheet !== 'all') {
    filtered = filtered.filter(p => Array.isArray(p.sheets) && p.sheets.includes(sheet));
  }

  // Company Filter
  if (company !== 'all') {
    filtered = filtered.filter(p =>
      Array.isArray(p.companies) && p.companies.some(c => c.toLowerCase() === company.toLowerCase())
    );
  }

  // Search keyword filter
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      p =>
        p.title.toLowerCase().includes(q) ||
        p.problemId.includes(q) ||
        p.titleSlug.toLowerCase().includes(q) ||
        (p.summary && p.summary.toLowerCase().includes(q))
    );
  }

  return {
    topic: topicMeta || { id: topic, name: topic, description: '' },
    stats: {
      total: totalInTopic,
      solved: solvedInTopic,
      attempted: attemptedInTopic,
      unsolved: unsolvedInTopic,
      completionRate: totalInTopic ? Math.round((solvedInTopic / totalInTopic) * 100) : 0,
    },
    problems: filtered,
  };
}

/**
 * Update or set student's practice problem status (todo, attempted, solved) & notes.
 */
async function updatePracticeStatus(userId, data) {
  const { problemId, title, titleSlug, difficulty, topic, level, status, notes, sheets, companies } = data;

  if (!titleSlug) {
    throw new ApiError(400, 'Problem titleSlug is required.', 'BAD_REQUEST');
  }

  const validStatus = ['todo', 'attempted', 'solved'].includes(status) ? status : 'todo';
  const solvedAt = validStatus === 'solved' ? new Date() : null;

  const record = await LeetCodePractice.findOneAndUpdate(
    { userId, titleSlug },
    {
      problemId: problemId || '',
      title: (title || 'Practice Problem').trim(),
      titleSlug: titleSlug.trim(),
      difficulty: difficulty || 'Medium',
      topic: topic || 'arrays',
      level: level || 'intermediate',
      status: validStatus,
      notes: typeof notes === 'string' ? notes.trim() : '',
      sheets: Array.isArray(sheets) ? sheets : [],
      companies: Array.isArray(companies) ? companies : [],
      ...(validStatus === 'solved' ? { solvedAt: new Date() } : {}),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return record;
}

/**
 * Fetch student's dedicated Solved Questions Log.
 * Includes complete problem info, solve date, difficulty, sheet, notes, and aggregate metrics.
 */
async function getPracticeLog(userId, query = {}) {
  const { topic = 'all', difficulty = 'all', sheet = 'all', search = '' } = query;

  const filter = { userId, status: 'solved' };
  if (topic !== 'all') filter.topic = topic;
  if (difficulty !== 'all') filter.difficulty = difficulty;
  if (sheet !== 'all') filter.sheets = sheet;

  const records = await LeetCodePractice.find(filter).sort({ solvedAt: -1, updatedAt: -1 });

  let filteredRecords = records;
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filteredRecords = records.filter(
      r => r.title.toLowerCase().includes(q) || r.problemId.includes(q) || r.notes.toLowerCase().includes(q)
    );
  }

  // All solved records for this user (for stats breakdown)
  const allSolved = await LeetCodePractice.find({ userId, status: 'solved' });

  const easyCount = allSolved.filter(r => r.difficulty === 'Easy').length;
  const mediumCount = allSolved.filter(r => r.difficulty === 'Medium').length;
  const hardCount = allSolved.filter(r => r.difficulty === 'Hard').length;

  // Breakdown by topic
  const topicBreakdown = {};
  DSA_TOPICS.forEach(t => {
    topicBreakdown[t.id] = {
      name: t.name,
      count: allSolved.filter(r => r.topic === t.id).length,
    };
  });

  return {
    records: filteredRecords,
    summary: {
      totalSolved: allSolved.length,
      easyCount,
      mediumCount,
      hardCount,
      topicBreakdown,
    },
  };
}

/**
 * Auto-sync solved problems directly against the student's connected LeetCode profile submissions.
 */
async function syncPracticeWithProfile(userId) {
  const user = await User.findById(userId);
  if (!user || !user.leetcodeUsername) {
    throw new ApiError(400, 'Please connect your LeetCode account first.', 'BAD_REQUEST');
  }

  const profile = await getUserProfile(user.leetcodeUsername);
  const solvedSlugs = new Set(profile.recentSolvedSlugs || []);

  if (solvedSlugs.size === 0) {
    return { syncedCount: 0, message: 'No recent accepted submissions found on LeetCode.' };
  }

  let newlySynced = 0;
  for (const slug of solvedSlugs) {
    const question = CURATED_DSA_QUESTIONS.find(q => q.titleSlug === slug);
    const existing = await LeetCodePractice.findOne({ userId, titleSlug: slug });

    if (!existing || existing.status !== 'solved') {
      await LeetCodePractice.findOneAndUpdate(
        { userId, titleSlug: slug },
        {
          problemId: question?.problemId || '',
          title: question?.title || slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
          titleSlug: slug,
          difficulty: question?.difficulty || 'Medium',
          topic: question?.topic || 'arrays',
          level: question?.level || 'intermediate',
          status: 'solved',
          solvedAt: new Date(),
          sheets: question?.sheets || [],
          companies: question?.companies || ['LeetCode Profile Solve'],
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      newlySynced++;
    }
  }

  return {
    syncedCount: newlySynced,
    totalSolvedDetected: solvedSlugs.size,
    username: user.leetcodeUsername,
  };
}

/**
 * Return curated SDE interview preparation guide and sheets information.
 */
function getPrepGuide() {
  return PREP_GUIDE;
}

module.exports = {
  getDailyProblem,
  getUserProfile,
  connectAccount,
  updateDailyStatus,
  getDailyHistory,
  fetchLiveLeetCodeProblems,
  getDsaTopics,
  getTopicProblems,
  updatePracticeStatus,
  getPracticeLog,
  syncPracticeWithProfile,
  getPrepGuide,
};
