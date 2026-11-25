const { execFileSync } = require('node:child_process');
const { mkdirSync, writeFileSync } = require('node:fs');
const { metrics, markdown } = require('./dora-metrics');

const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const environment = process.env.DORA_ENVIRONMENT || 'catalogo-production';
const api = process.env.GITHUB_API_URL || 'https://api.github.com';

async function list(path, query = {}) {
  const items = [];
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({ ...query, per_page: 100, page });
    const res = await fetch(`${api}/repos/${repo}/${path}?${params}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) throw new Error(`GitHub devolvió ${res.status} al consultar ${path}`);
    const batch = await res.json();
    items.push(...batch);
    if (batch.length < 100) return items;
  }
}

async function getDeployments(end) {
  const deployments = [];
  for (const deployment of await list('deployments', { environment })) {
    if (!/^[a-f0-9]{40}$/i.test(deployment.sha)) throw new Error('SHA de despliegue inválido');
    const statuses = await list(`deployments/${deployment.id}/statuses`);
    const dates = statuses.filter(s => s.state === 'success').map(s => Date.parse(s.created_at));
    const at = Math.min(...dates);
    if (at < end) deployments.push({ id: deployment.id, sha: deployment.sha, at });
  }
  return deployments.sort((a, b) => a.at - b.at || a.id - b.id);
}

function collectChanges(deployments, start) {
  const changes = [];
  const previous = new Set();
  for (const deployment of deployments) {
    if (deployment.at >= start && previous.size && !previous.has(deployment.sha)) {
      const log = execFileSync('git', ['log', '--format=%ct', deployment.sha,
        '--not', ...previous, '--', '.'], { encoding: 'utf8' }).trim();
      for (const timestamp of log.split(/\r?\n/).filter(Boolean)) {
        changes.push({ deploymentId: deployment.id, committed: Number(timestamp) * 1000,
          deployed: deployment.at });
      }
    }
    previous.add(deployment.sha);
  }
  return changes;
}

async function getIncidents(deployments) {
  const ids = new Set(deployments.map(d => d.id));
  const issues = await list('issues', { labels: 'dora-incident', state: 'all' });
  return issues.filter(issue => !issue.pull_request).map(issue => {
    const match = (issue.body ?? '').match(/^Deployment-ID:[ \t]*(\d+)[ \t]*\r?$/mi);
    if (!match) throw new Error(`Falta Deployment-ID en el issue #${issue.number}`);
    return { deploymentId: Number(match[1]), opened: Date.parse(issue.created_at),
      closed: issue.closed_at ? Date.parse(issue.closed_at) : null };
  }).filter(incident => ids.has(incident.deploymentId));
}

async function main() {
  if (!repo || !token) throw new Error('Configura GITHUB_REPOSITORY y GITHUB_TOKEN');
  const end = Date.now();
  const start = end - 30 * 86400000;
  const deployments = await getDeployments(end);
  const incidents = await getIncidents(deployments);
  const changes = collectChanges(deployments, start);
  const result = metrics({ deployments, incidents, changes, start, end });
  const report = markdown(result, start, end);
  mkdirSync('reports', { recursive: true });
  writeFileSync('reports/dora.md', report);
  writeFileSync('reports/dora.json', JSON.stringify({ environment, start: new Date(start),
    end: new Date(end), ...result }, null, 2) + '\n');
  if (process.env.GITHUB_STEP_SUMMARY) {
    require('node:fs').appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
