import { Problem, checkSite, checkWorks, readWork, writeWork, type Site, type Work } from './content';

const FOLDER = 'src/content/works';
const SITE = 'src/site.json';

export class Repo {
  constructor(private env: Env, private token: string) {}

  private async call(path: string, body?: BodyInit, method = body ? 'POST' : 'GET') {
    const answer = await fetch(`${this.env.GITHUB_API}${path}`, {
      method, body,
      headers: { Authorization: `Bearer ${this.token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'site-dashboard', 'Content-Type': 'application/json' },
    });
    if (answer.ok) return answer;
    console.error('GitHub said', answer.status, path.split('?')[0], (await answer.text()).slice(0, 300));
    throw new Problem(answer.status === 401 ? 'The publishing key has run out' : 'Publishing is not answering. Try again', 502);
  }
  private at = (rest: string) => `/repos/${this.env.GITHUB_REPO}/${rest}`;

  async read() {
    const [owner, name] = this.env.GITHUB_REPO.split('/');
    const branch = this.env.GITHUB_BRANCH;
    const query = `query($owner:String!,$name:String!,$ref:String!,$works:String!,$site:String!){repository(owner:$owner,name:$name){
      ref(qualifiedName:$ref){target{oid ... on Commit{tree{oid}}}}
      works:object(expression:$works){... on Tree{entries{name oid object{... on Blob{text}}}}}
      site:object(expression:$site){... on Blob{text}}}}`;
    const answer = await this.call('/graphql', JSON.stringify({ query, variables: { owner, name, ref: `refs/heads/${branch}`, works: `${branch}:${FOLDER}`, site: `${branch}:${SITE}` } }));
    const { data } = await answer.json<{ data?: { repository?: { ref: { target: { oid: string; tree: { oid: string } } }; works: { entries: { name: string; oid: string; object: { text: string | null } }[] }; site: { text: string } } } }>();
    const repo = data?.repository;
    if (!repo?.ref || !repo.site) throw new Problem('Publishing is not answering. Try again', 502);
    const entries = repo.works?.entries ?? [];
    const works = entries.filter((e) => e.name.endsWith('.md')).map((e) => {
      const id = e.name.slice(0, -3);
      return readWork(id, e.object.text ?? '', entries.find((i) => i.name === `${id}.jpg`)?.oid ?? '');
    });
    return { base: repo.ref.target.oid, tree: repo.ref.target.tree.oid, works, site: JSON.parse(repo.site.text) as Site };
  }

  async upload(body: ReadableStream | null) {
    if (!body) throw new Problem('No photo arrived');
    const answer = await this.call(this.at('git/blobs'), body);
    return (await answer.json<{ sha: string }>()).sha;
  }

  async image(oid: string) {
    const answer = await fetch(`${this.env.GITHUB_API}${this.at(`git/blobs/${oid}`)}`, { headers: { Authorization: `Bearer ${this.token}`, Accept: 'application/vnd.github.raw+json', 'User-Agent': 'site-dashboard' } });
    if (!answer.ok) return new Response('Not found', { status: 404 });
    return new Response(answer.body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  }

  async publish(raw: { base: string; works: Work[]; site: Site }) {
    const now = await this.read();
    if (now.base !== raw.base) throw new Problem('The site changed somewhere else. Reload first', 409);
    const site = checkSite(raw.site, now.site);
    const works = checkWorks(raw.works, site, now.works);
    const tree: { path: string; mode: '100644'; type: 'blob'; content?: string; sha?: string | null }[] = [];
    const put = (path: string, change: { content: string } | { sha: string | null }) => tree.push({ path, mode: '100644', type: 'blob', ...change });

    for (const work of works) {
      const before = now.works.find((w) => w.id === work.id);
      const file = writeWork(work);
      if (!before || writeWork(before) !== file) put(`${FOLDER}/${work.id}.md`, { content: file });
      if (work.fresh) put(`${FOLDER}/${work.id}.jpg`, { sha: work.image });
    }
    for (const old of now.works) if (!works.some((w) => w.id === old.id)) {
      put(`${FOLDER}/${old.id}.md`, { sha: null });
      if (old.image) put(`${FOLDER}/${old.id}.jpg`, { sha: null });
    }
    const page = `${JSON.stringify({ ...now.site, ...site }, null, 2)}\n`;
    if (page !== `${JSON.stringify(now.site, null, 2)}\n`) put(SITE, { content: page });
    if (!tree.length) return { base: now.base };

    const made = await (await this.call(this.at('git/trees'), JSON.stringify({ base_tree: now.tree, tree }))).json<{ sha: string }>();
    const commit = await (await this.call(this.at('git/commits'), JSON.stringify({ message: 'Update the site from the dashboard', tree: made.sha, parents: [now.base] }))).json<{ sha: string }>();
    await this.call(this.at(`git/refs/heads/${this.env.GITHUB_BRANCH}`), JSON.stringify({ sha: commit.sha, force: false }), 'PATCH');
    return { base: commit.sha };
  }

  async progress(sha: string) {
    const answer = await this.call(this.at(`actions/runs?per_page=1&head_sha=${sha}`));
    const { workflow_runs: [run] } = await answer.json<{ workflow_runs: { status: string; conclusion: string | null }[] }>();
    return !run || run.status !== 'completed' ? 'building' : run.conclusion === 'success' ? 'live' : 'failed';
  }
}
