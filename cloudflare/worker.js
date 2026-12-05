// Scheduled check of public GitHub repositories submitted with Study exercises.
// Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY as Cloudflare Worker secrets.
const IST_OFFSET_MS = 330 * 60 * 1000;

function indiaDay(date) {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function repoFromSubmission(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !['github.com', 'www.github.com'].includes(url.hostname.toLowerCase())) return null;
    const [owner, repo] = url.pathname.split('/').filter(Boolean);
    if (!owner || !repo || !/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo)) return null;
    return `${owner}/${repo.replace(/\.git$/i, '')}`;
  } catch { return null; }
}

async function supabase(env, path, options = {}) {
  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  if (!response.ok) throw new Error(`Database request failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
  return response.status === 204 ? null : response.json();
}

async function allTrackers(env) {
  const rows = [];
  for (let offset = 0; ; offset += 500) {
    const batch = await supabase(env, `tracker_data?select=user_id,content&order=user_id&offset=${offset}&limit=500`);
    rows.push(...batch);
    if (batch.length < 500) return rows;
  }
}

async function checkRepo(repo, day, env) {
  const since = new Date(`${day}T00:00:00.000Z`).getTime() - IST_OFFSET_MS;
  const until = since + 24 * 60 * 60 * 1000;
  const response = await fetch(`https://api.github.com/repos/${repo}/activity?per_page=100`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Daymark-activity-check',
      ...(env.GITHUB_TOKEN ? { Authorization: `Bearer ${env.GITHUB_TOKEN}` } : {})
    }
  });
  if (!response.ok) return { repo, pushes: 0, status: response.status === 404 ? 'not found or private' : `GitHub error ${response.status}` };
  const activity = await response.json();
  const pushes = activity.filter(item => {
    const at = Date.parse(item.pushed_at || '');
    return Number.isFinite(at) && at >= since && at < until;
  });
  return { repo, pushes: pushes.length, status: 'checked', latestPush: pushes.map(item => item.pushed_at).sort().at(-1) || null };
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil((async () => {
      if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Supabase secrets are required.');
      const now = new Date();
      const day = indiaDay(now);
      const trackers = await allTrackers(env);
      for (const row of trackers) {
        const submissions = row.content?.study?.exercises || [];
        const repos = [...new Set(submissions.filter(ex => ex.status === 'Solved').map(ex => repoFromSubmission(ex.submissionUrl)).filter(Boolean))];
        const results = [];
        for (const repo of repos) results.push(await checkRepo(repo, day, env));
        await supabase(env, 'github_activity?on_conflict=user_id,checked_date', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates' },
          body: JSON.stringify({ user_id: row.user_id, checked_date: day, checked_at: now.toISOString(), repositories: results })
        });
      }
    })());
  }
};

export { indiaDay, repoFromSubmission };

