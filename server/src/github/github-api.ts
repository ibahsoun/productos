const GITHUB_API = 'https://api.github.com';

/** Thin error carrying the GitHub HTTP status so callers can map 401/403/404 to friendly messages. */
export class GithubApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'GithubApiError';
  }
}

export interface GithubRepoInfo {
  defaultBranch: string;
  private: boolean;
}

export interface GithubFile {
  /** Git blob SHA — changes iff the file content changes. */
  sha: string;
  /** Decoded file text. */
  text: string;
}

async function ghFetch(path: string, token?: string): Promise<unknown> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'productos-github-integration',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${GITHUB_API}${path}`, { headers });
  } catch {
    throw new GithubApiError(0, 'Could not reach the GitHub API — check network connectivity.');
  }
  if (!res.ok) {
    throw new GithubApiError(res.status, `GitHub API responded ${res.status} for ${path}`);
  }
  return res.json();
}

export async function fetchRepo(
  owner: string,
  repo: string,
  token?: string,
): Promise<GithubRepoInfo> {
  const data = (await ghFetch(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    token,
  )) as { default_branch?: string; private?: boolean };
  return { defaultBranch: data.default_branch ?? 'main', private: Boolean(data.private) };
}

/** Fetch a file via the contents API (≤1 MB inline — plenty for a requirements doc). */
export async function fetchFile(
  owner: string,
  repo: string,
  filePath: string,
  ref?: string | null,
  token?: string,
): Promise<GithubFile> {
  const refQuery = ref ? `?ref=${encodeURIComponent(ref)}` : '';
  const path =
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}` +
    `/contents/${filePath.split('/').map(encodeURIComponent).join('/')}${refQuery}`;
  const data = (await ghFetch(path, token)) as {
    sha?: string;
    content?: string;
    encoding?: string;
    type?: string;
  };
  if (data.type !== 'file' || !data.sha) {
    throw new GithubApiError(422, `${filePath} is not a regular file in ${owner}/${repo}`);
  }
  if (data.encoding !== 'base64' || typeof data.content !== 'string') {
    throw new GithubApiError(422, `${filePath} is too large to read inline (>1 MB)`);
  }
  return { sha: data.sha, text: Buffer.from(data.content, 'base64').toString('utf8') };
}
