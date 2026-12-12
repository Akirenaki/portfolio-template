export function getGitHubPagesBase(repository) {
  if (!repository) return "";

  const [owner, name, extra] = repository.split("/");
  if (!owner || !name || extra !== undefined) {
    throw new Error(`Invalid GITHUB_REPOSITORY value: ${repository}`);
  }

  return name.toLowerCase() === `${owner.toLowerCase()}.github.io`
    ? ""
    : `/${name}`;
}
