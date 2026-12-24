# Releasing

1. Commits on `main` follow [Conventional Commits](https://www.conventionalcommits.org): a `fix` raises the patch, a `feat` the
   minor, a breaking change the major. After CI passed on `main`, Release Please opens or updates the pull request
   "chore: release X.Y.Z" with the version in `package.json` and `.release-please-manifest.json` and the new section of
   `CHANGELOG.md`. `chore`, `test` and `style` commits alone open none.
2. A maintainer merges it. Release Please drafts the release, creates the annotated tag `vX.Y.Z` once CI passed on that commit, and
   starts `release.yml` on the tag.
3. `release.yml` asks for a green CI run of that commit on `main`, builds the image for linux/amd64, runs and scans it, pushes the
   checked layers by digest, signs them, and only then sets the version tag and publishes the release page with the digest.

To retry a release that failed: `gh workflow run release.yml --ref vX.Y.Z`. A version that is published is never built again, and a
tag is never moved.

Released sections of the changelog are not edited by hand. Those up to 1.0.1 were written before Release Please.

## Settings of the repository

- Actions > General: "Allow GitHub Actions to create and approve pull requests". Without it Release Please cannot open its pull
  request.
- The ruleset for the tags `v*` forbids update, deletion and force push, and not creation: the workflow creates the tag.
