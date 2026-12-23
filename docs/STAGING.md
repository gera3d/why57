# Staging

A copy of the site for trying ideas. Nothing on it changes why57.com.

- **Staging:** https://why57-staging.pages.dev shows the `staging` branch.
- **One idea at a time:** every `idea/...` or `claude/...` branch also gets its own address, `https://<branch-with-dashes>.why57-staging.pages.dev`. Cloudflare shortens long names, so copy the address from the Cloudflare Pages project.
- **Live:** https://why57.com shows `main`, published by GitHub Pages. Staging does not touch it, its domain or its DNS.

## Try an idea, then make it live

1. Start a branch from `main` and make the change.
2. Push it. Its own address updates in about a minute.
3. To show it at the main staging address, merge the branch into `staging` and push.
4. When Gera approves it, open a pull request from the idea's branch into `main`. Merging that is what makes it live.

Never merge `staging` into `main`: it can hold ideas that were not approved. To start staging over, reset it to `main`.

## What is different on staging

`scripts/staging/build.mjs` copies the site into `_staging/` and changes only this:

| Risk | What staging does |
| --- | --- |
| Test visits in Google Analytics | The Google tag is refused by the browser. The Staging button lists the events and goals that would have been recorded. |
| Test forms reaching the inbox or signup list | Forms get a made-up "accepted" answer. Nothing is sent to the intake service. |
| Search engines listing it | Every response and page says `noindex`. |
| Wandering onto the live site | Links to why57.com stay on staging. Links to the calendar and ROI calculator ask first, because those are the real ones. |
| Claiming the live domain | `CNAME` is left out. |

The dashboard, proposals and internal folders are left out too. The address has no password, so don't put anything private on it.

Staging does not test the form service itself. Its real answers and emails can only be checked on the live site.

## Settings

Cloudflare Pages project `why57-staging`, connected to this repository. Build command `node scripts/staging/build.mjs`, output folder `_staging`. The free plan allows 500 builds a month.

When the form service's address or the goals change, update `INTAKE_HOST` and `GOALS` in `scripts/staging/guard.js`.
