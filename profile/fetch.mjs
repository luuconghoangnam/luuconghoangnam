import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const OUT_DIR = path.join(__dirname, 'data');
const OUT_FILE = path.join(OUT_DIR, 'github.json');

const QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    followers {
      totalCount
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      nodes {
        name
        stargazerCount
        forkCount
        primaryLanguage {
          name
          color
        }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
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

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

function computeStreaks(days) {
  let longest = { length: 0, start: null, end: null };
  let runLen = 0;
  let runStart = null;

  for (const day of days) {
    if (day.count > 0) {
      if (runLen === 0) runStart = day.date;
      runLen += 1;
      if (runLen > longest.length) {
        longest = { length: runLen, start: runStart, end: day.date };
      }
    } else {
      runLen = 0;
      runStart = null;
    }
  }

  let current = { length: 0, start: null, end: null };
  if (days.length > 0) {
    let idx = days.length - 1;
    // Allow today to have 0 commits without breaking an ongoing streak
    if (days[idx].count === 0 && idx > 0) {
      idx -= 1;
    }
    let endIdx = idx;
    while (idx >= 0 && days[idx].count > 0) {
      idx -= 1;
    }
    const len = endIdx - idx;
    if (len > 0) {
      current = {
        length: len,
        start: days[idx + 1].date,
        end: days[endIdx].date,
      };
    }
  }

  return { current, longest };
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log('No GITHUB_TOKEN set; skipping GitHub GraphQL fetch (render.mjs will use existing data or sample data).');
    return;
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'pixel-profile-cards/1.0',
    },
    body: JSON.stringify({ query: QUERY, variables: { login: username } }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub GraphQL error ${res.status}: ${text}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL returned errors: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  const repos = user.repositories.nodes || [];
  const stars = repos.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

  const langTotals = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = langTotals.get(name) || { name, size: 0, color: edge.node.color || '#E1141A' };
      prev.size += edge.size || 0;
      if (edge.node.color) prev.color = edge.node.color;
      langTotals.set(name, prev);
    }
  }

  const sortedLangs = [...langTotals.values()].sort((a, b) => b.size - a.size);
  const totalLangBytes = sortedLangs.reduce((sum, l) => sum + l.size, 0);
  const languages = sortedLangs.map((l) => ({
    name: l.name,
    size: l.size,
    color: l.color,
    percent: totalLangBytes > 0 ? Number(((l.size / totalLangBytes) * 100).toFixed(1)) : 0,
  }));

  const weeks = (user.contributionsCollection?.contributionCalendar?.weeks || []).map((week) =>
    (week.contributionDays || []).map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: LEVEL_MAP[d.contributionLevel] ?? 0,
    }))
  );

  const allDays = weeks.flat();
  const streaks = computeStreaks(allDays);

  const payload = {
    fetchedAt: new Date().toISOString(),
    isSample: false,
    username: user.login,
    stats: {
      commits:
        (user.contributionsCollection?.totalCommitContributions || 0) +
        (user.contributionsCollection?.restrictedContributionsCount || 0),
      prs: user.pullRequests?.totalCount || 0,
      issues: user.issues?.totalCount || 0,
      stars,
      repos: user.repositories?.totalCount || 0,
      followers: user.followers?.totalCount || 0,
    },
    calendar: {
      totalContributions: user.contributionsCollection?.contributionCalendar?.totalContributions || 0,
      weeks,
      streaks,
    },
    languages,
  };

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(OUT_FILE, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`Saved GitHub data for @${username} to ${path.relative(ROOT, OUT_FILE)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
