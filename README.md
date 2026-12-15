# CodeKitab Online Compiler

Free online compiler at **https://run.codekitab.com** for Python, C, C++, Java, JavaScript and SQL. It shows CodeKitab books that match the language being used. This is a separate project from AdCompass: its own repo and its own Coolify project.

## How it works

| Service | What it does | Limits |
|---|---|---|
| `web` | Node server (no runtime deps): pages, `POST /api/run`, rate limits, queue, books | 0.25 CPU, 256 MB |
| `piston` | [Piston](https://github.com/engineer-man/piston) sandbox that compiles and runs code. **No public port.** | 1 CPU, 2 GB, 512 processes |
| `python-libs` | One-time helper: installs scikit-learn, matplotlib and seaborn into Piston's Python (numpy, pandas and scipy ship with it), plus `piston/ckplot.py` (charts) and `piston/sitecustomize.py`. Then it sleeps. | 0.5 CPU, 768 MB |

- **Each run:** 3 s run time (Python: 10 s), 10 s compile time, 256 MB memory (Python and Java: 512 MB), 64 processes, 512 KB output, no network.
- **Python charts:** `plt.show()`, or any figure left open when the program ends, is printed as a PNG between `\x1e` markers and shown as an image on the page. numpy and BLAS run single-threaded.
- **Languages:** Python, C, C++, Java, JavaScript, SQL, TypeScript and Bash.
- **Per visitor:** 10 runs a minute and 300 a day. At most 3 runs at once and 20 waiting; beyond that, visitors get a friendly "busy" message.
- **Books:** read from `https://www.codekitab.com/products.json` and refreshed every hour. They're matched to each language by the words in `languages.js` (`bookWords`). Links carry `utm_source=run.codekitab.com&utm_medium=compiler&utm_campaign=<language>`.
- **Runtimes:** installed automatically into the `piston-packages` volume on first start, which takes a few minutes. `GET /healthz` reports `ready: true` when they're done.
- **Pages:** `/python`, `/c`, `/cpp`, `/java`, `/javascript`, `/sql`, plus `sitemap.xml` and `robots.txt`.

## Change things

- Starter programs, FAQ text, versions and book keywords: `languages.js`
- Editor and front end: `src/app.js`, bundled to `public/js/` by `npm run build` (the Docker build does this)
- Look and feel: `public/styles.css`, `public/index.html`
- Limits: environment variables in `docker-compose.yml`

## Run locally

```bash
docker compose -p codekitab-compiler -f docker-compose.yml -f docker-compose.local.yml up -d --build
```

Then open http://localhost:3080.

## Deploy (Coolify)

- **Coolify project:** "CodeKitab Compiler", with a Docker Compose resource from this repo (branch `main`, file `docker-compose.yml`)
- **Domain:** `https://run.codekitab.com` on the **web** service, port 3000
- **DNS:** a Namecheap A record `run` pointing to `148.230.67.71`
- **To deploy:** push to `main`, then click Redeploy in Coolify
- **To roll back:** in Coolify, open Deployments, then redeploy the previous one. The runtimes volume is kept.
- **Optional bot check:** set `TURNSTILE_SITEKEY` and `TURNSTILE_SECRET` (Cloudflare Turnstile) in Coolify and redeploy.

## Security note

Piston needs a privileged container to sandbox code. It shares the VPS with other production apps, so its CPU and RAM are capped and it has no public port. If traffic grows, move this project to its own VPS: add the new server in Coolify and redeploy there.
