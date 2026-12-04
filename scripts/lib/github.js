/**
 * Live GitHub data fetcher (works both unauthenticated locally and enriched with GITHUB_TOKEN in Actions).
 * Fetches profile metadata, owned repos, languages, recent engineering commits, and 365-day contribution calendar.
 */

const GITHUB_API = "https://api.github.com";
const AUTO_COMMIT_PATTERN = /^(chore|bot|ci)\(?profile\)?:/i;

function buildHeaders(token) {
  const headers = {
    "User-Agent": "TaNoir-Profile-Generator/1.0",
    Accept: "application/vnd.github+json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Parses GitHub's public `https://github.com/users/<user>/contributions` HTML fragment
 * into structured daily cells with date, exact count (from <tool-tip>), and intensity level (0..4).
 */
export function parseContributionsHtml(html) {
  const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in the last year/i);
  const parsedTotal = totalMatch
    ? Number.parseInt(totalMatch[1].replace(/,/g, ""), 10)
    : null;

  // Map tooltip id -> count ("No contributions...", "1 contribution...", "14 contributions...")
  const tipCounts = new Map();
  const tipRegex = /<tool-tip[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  let tipMatch;
  while ((tipMatch = tipRegex.exec(html)) !== null) {
    const id = tipMatch[1];
    const text = tipMatch[2].trim();
    if (/^No contributions/i.test(text)) {
      tipCounts.set(id, 0);
    } else {
      const num = text.match(/(\d+)\s+contributions?/i);
      if (num) tipCounts.set(id, Number.parseInt(num[1], 10));
    }
  }

  const days = [];
  const tdRegex = /<td\b([^>]*)>/g;
  let tdMatch;
  while ((tdMatch = tdRegex.exec(html)) !== null) {
    const attrs = tdMatch[1];
    const dateM = attrs.match(/data-date="(\d{4}-\d{2}-\d{2})"/);
    const levelM = attrs.match(/data-level="(\d)"/);
    if (!dateM || !levelM) continue;
    const idM = attrs.match(/\bid="([^"]+)"/);
    const level = Math.min(4, Math.max(0, Number.parseInt(levelM[1], 10)));
    const count = idM && tipCounts.has(idM[1])
      ? tipCounts.get(idM[1])
      : level > 0 ? level : 0;

    days.push({ date: dateM[1], level, count });
  }

  days.sort((a, b) => a.date.localeCompare(b.date));
  const summed = days.reduce((acc, d) => acc + d.count, 0);
  const totalContributions = parsedTotal ?? summed;

  return { totalContributions, days };
}

/**
 * Computes current streak, best streak, active days, and peak day from sorted daily cells.
 */
export function computeContributionStats(days, referenceDateStr = null) {
  if (!days || days.length === 0) {
    return {
      currentStreak: 0,
      currentRange: null,
      bestStreak: 0,
      bestRange: null,
      activeDays: 0,
      peakDayCount: 0,
    };
  }

  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let bestStreak = 0;
  let bestStart = null;
  let bestEnd = null;
  let run = 0;
  let runStart = null;
  let activeDays = 0;
  let peakDayCount = 0;

  for (const day of sorted) {
    const active = day.count > 0 || day.level > 0;
    if (day.count > peakDayCount) peakDayCount = day.count;
    if (active) {
      activeDays += 1;
      if (run === 0) runStart = day.date;
      run += 1;
      if (run > bestStreak) {
        bestStreak = run;
        bestStart = runStart;
        bestEnd = day.date;
      }
    } else {
      run = 0;
      runStart = null;
    }
  }

  // Current streak: check up to referenceDate (or last entry in calendar).
  // If today is 0, allow streak ending yesterday so an active streak doesn't reset mid-day.
  const limitDate = referenceDateStr || sorted[sorted.length - 1].date;
  let idx = sorted.length - 1;
  while (idx >= 0 && sorted[idx].date > limitDate) idx -= 1;

  if (idx >= 0 && sorted[idx].count === 0 && sorted[idx].level === 0) {
    // Allow stepping back one day (yesterday)
    if (idx - 1 >= 0 && (sorted[idx - 1].count > 0 || sorted[idx - 1].level > 0)) {
      idx -= 1;
    }
  }

  let currentStreak = 0;
  let currentEnd = null;
  let currentStart = null;
  while (idx >= 0 && (sorted[idx].count > 0 || sorted[idx].level > 0)) {
    if (currentStreak === 0) currentEnd = sorted[idx].date;
    currentStart = sorted[idx].date;
    currentStreak += 1;
    idx -= 1;
  }

  return {
    currentStreak,
    currentRange: currentStreak > 0 ? { start: currentStart, end: currentEnd } : null,
    bestStreak,
    bestRange: bestStreak > 0 ? { start: bestStart, end: bestEnd } : null,
    activeDays,
    peakDayCount,
  };
}

export function formatRelativeAge(isoDateStr, now = new Date()) {
  if (!isoDateStr) return "recently";
  const then = new Date(isoDateStr);
  const diffMs = Math.max(0, now.getTime() - then.getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function formatShortDate(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[(m || 1) - 1]} ${d}`;
}

export function formatCompactNumber(n) {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

async function fetchJsonSafe(url, headers, fetchImpl) {
  try {
    const res = await fetchImpl(url, { headers });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchGraphqlStats(username, token, fetchImpl) {
  if (!token) return null;
  const query = `
    query($login: String!) {
      user(login: $login) {
        createdAt
        followers { totalCount }
        repositories(ownerAffiliations: OWNER, isFork: false, first: 100) {
          totalCount
          nodes {
            name
            stargazerCount
            isPrivate
          }
        }
        pullRequests { totalCount }
        contributionsCollection {
          totalCommitContributions
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `;

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  try {
    const res = await fetchImpl(`${GITHUB_API}/graphql`, {
      method: "POST",
      headers: {
        ...buildHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables: { login: username } }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const user = json?.data?.user;
    if (!user) return null;

    const calendar = user.contributionsCollection?.contributionCalendar;
    const days = [];
    if (calendar?.weeks) {
      for (const week of calendar.weeks) {
        for (const day of week.contributionDays) {
          days.push({
            date: day.date,
            count: day.contributionCount,
            level: levelMap[day.contributionLevel] ?? 0,
          });
        }
      }
    }

    const totalStars = (user.repositories?.nodes || []).reduce(
      (sum, repo) => sum + (repo.stargazerCount || 0),
      0
    );

    return {
      totalContributions: calendar?.totalContributions ?? null,
      totalCommits:
        (user.contributionsCollection?.totalCommitContributions || 0) +
        (user.contributionsCollection?.restrictedContributionsCount || 0),
      totalPullRequests: user.pullRequests?.totalCount || 0,
      totalStars,
      days,
    };
  } catch {
    return null;
  }
}

export async function fetchGitHubProfileData(config, options = {}) {
  const {
    token = process.env.GITHUB_TOKEN || "",
    fetchImpl = fetch,
    now = new Date(),
  } = options;
  const username = config.username;
  const headers = buildHeaders(token);

  const [userJson, reposJson, graphql, contribHtmlRes] = await Promise.all([
    fetchJsonSafe(`${GITHUB_API}/users/${username}`, headers, fetchImpl),
    fetchJsonSafe(
      `${GITHUB_API}/users/${username}/repos?per_page=100&sort=pushed`,
      headers,
      fetchImpl
    ),
    fetchGraphqlStats(username, token, fetchImpl),
    fetchImpl(`https://github.com/users/${username}/contributions`, {
      headers: { "User-Agent": "TaNoir-Profile-Generator/1.0" },
    })
      .then((r) => (r.ok ? r.text() : ""))
      .catch(() => ""),
  ]);

  const repos = Array.isArray(reposJson) ? reposJson : [];
  const ownedRepos = repos.filter(
    (r) => !r.fork && r.name.toLowerCase() !== username.toLowerCase()
  );

  // Aggregate language bytes across owned repos + bonus portfolio languages
  const langTotals = new Map();
  const langFetches = ownedRepos.slice(0, 12).map((repo) =>
    fetchJsonSafe(`${GITHUB_API}/repos/${username}/${repo.name}/languages`, headers, fetchImpl)
  );
  const langResults = await Promise.all(langFetches);
  for (const obj of langResults) {
    if (!obj || typeof obj !== "object") continue;
    for (const [lang, bytes] of Object.entries(obj)) {
      langTotals.set(lang, (langTotals.get(lang) || 0) + Number(bytes || 0));
    }
  }
  for (const bonus of config.shelfBonusLanguages || []) {
    if (!langTotals.has(bonus.name)) {
      langTotals.set(bonus.name, bonus.bytes);
    }
  }
  const languages = [...langTotals.entries()]
    .map(([name, bytes]) => ({ name, bytes }))
    .sort((a, b) => b.bytes - a.bytes);

  // Recent real engineering commits across owned repos (skipping automated profile refresh commits)
  const commitLists = await Promise.all(
    ownedRepos.slice(0, 5).map(async (repo) => {
      const commits = await fetchJsonSafe(
        `${GITHUB_API}/repos/${username}/${repo.name}/commits?per_page=6`,
        headers,
        fetchImpl
      );
      if (!Array.isArray(commits)) return [];
      return commits.map((c) => {
        const firstLine = (c.commit?.message || "").split(/\r?\n/)[0].trim();
        return {
          sha: (c.sha || "").slice(0, 7),
          repo: repo.name,
          message: firstLine,
          date: c.commit?.author?.date || c.commit?.committer?.date || "",
        };
      });
    })
  );

  const commits = commitLists
    .flat()
    .filter((c) => c.message && !AUTO_COMMIT_PATTERN.test(c.message) && !/^Merge pull request/i.test(c.message))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8)
    .map((c) => ({
      ...c,
      age: formatRelativeAge(c.date, now),
    }));

  // Contributions calendar: prefer GraphQL if present & populated, else public HTML scrape
  const htmlContrib = contribHtmlRes ? parseContributionsHtml(contribHtmlRes) : null;
  const days =
    graphql?.days && graphql.days.length > 0
      ? graphql.days
      : htmlContrib?.days || [];
  const totalContributions =
    graphql?.totalContributions ?? htmlContrib?.totalContributions ?? 0;

  // Format today's date in user's local timezone for accurate streak calculation
  const localToday = new Intl.DateTimeFormat("en-CA", {
    timeZone: config.location.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const streakStats = computeContributionStats(days, localToday);

  const mostRecentRepo = ownedRepos[0] || repos[0] || null;
  const repoMap = new Map(repos.map((r) => [`${username}/${r.name}`.toLowerCase(), r]));
  const totalStars =
    graphql?.totalStars ??
    repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

  const memberSince = userJson?.created_at
    ? new Date(userJson.created_at).getUTCFullYear()
    : 2024;

  return {
    username,
    memberSince,
    followers: userJson?.followers ?? 1,
    following: userJson?.following ?? 1,
    publicRepos: userJson?.public_repos ?? repos.length,
    totalStars,
    totalContributions,
    totalCommits: graphql?.totalCommits ?? null,
    totalPullRequests: graphql?.totalPullRequests ?? null,
    days,
    ...streakStats,
    languages,
    commits,
    lastPush: mostRecentRepo
      ? {
          repo: mostRecentRepo.name,
          pushedAt: mostRecentRepo.pushed_at,
          age: formatRelativeAge(mostRecentRepo.pushed_at, now),
        }
      : null,
    repoMap,
  };
}
