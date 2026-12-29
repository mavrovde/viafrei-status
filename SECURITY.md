# Security policy

Please do not report security issues in public issues or pull requests. Use GitHub's [private vulnerability reporting](https://github.com/mavrovde/viafrei-status/security/advisories/new). You get an answer within 3 working days. Only the newest release receives fixes.

In scope: the page, the web server's settings and the published image.

| Check | Runs on |
|---|---|
| Tests of what the page may contain | every pull request and every push to `main` |
| The image's test (not root, read-only, every path) and the Trivy scan | every pull request, every push to `main`, and every release before anything is pushed |
| gitleaks over the full history | every pull request and every push to `main` |
| The pushed image is the one that was checked, and its signature is the release workflow's | every release, before the version tag |

A release starts only from a commit of `main` whose checks passed.
