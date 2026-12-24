# Security policy

Please do not report security issues in public issues or pull requests. Use GitHub's [private vulnerability reporting](https://github.com/mavrovde/viafrei-status/security/advisories/new). You get an answer within 3 working days. Only the newest release receives fixes.

In scope: the page, the web server's settings and the published image.

| Check | Runs on |
|---|---|
| Tests of what the page may contain | every pull request and every release |
| The image's test (not root, read-only, every path) and the Trivy scan | every pull request and every release |
| gitleaks over the full history | every pull request and every release |
| The pushed image: its signature, a Trivy scan of both platforms, and that it cannot be pulled without sign-in | every release |
