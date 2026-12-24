# viafrei-status

The page of [status.viafrei.de](https://status.viafrei.de/): one static page with the address of ViaFrei's MCP server and how to connect it. It has no script, no form and no function of its own, and it shows no live state.

| File | Served as |
|---|---|
| `site/index.html` | `/` |
| `site/robots.txt` | `/robots.txt` |
| `site/sitemap.xml` | `/sitemap.xml` |

Every other path is a 404, except `/healthz`, which is for the platform that runs the image.

## The image

nginx with these three files and `nginx.conf`. It listens on 8080 and runs as uid 101. Run it with a read-only root file system and a tmpfs at `/tmp`. Request limits, the certificate and the request log belong to the edge in front of it.

```sh
docker build -t viafrei-status:dev .
bash scripts/image-smoke.sh viafrei-status:dev
```

The published image is `ghcr.io/mavrovde/viafrei-status`, signed by the release workflow.

## What belongs here

The three files, what they may contain, their web server and the tests. The page was copied from the help page of [viafrei-mcp](https://github.com/mavrovde/viafrei-mcp); a change there that readers need is carried over here by hand.

## Change it

1. Edit `site/` and run `npm test` (Node 22 or newer, nothing to install).
2. Raise the version in `package.json` and add a block to `CHANGELOG.md`.
3. Open a pull request. After the review, merge it and push the tag `vX.Y.Z`: the release workflow tests, builds, signs and publishes the image.

## Security

See [SECURITY.md](SECURITY.md).

## Licence

Apache-2.0, see [LICENSE](LICENSE).
