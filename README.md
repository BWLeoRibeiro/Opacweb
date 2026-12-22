# OPAC website

Use **Bun 1.5.0** as the package manager and **Node.js 24** as the application runtime.

```sh
bun install --frozen-lockfile
bun run dev
bun run lint
bun run typecheck
bun run test
bun run build
bun run start
```

Use `bun run test` and `bun run build` to invoke the project scripts. Tests use Node's test runner; Next, ESLint and TypeScript also run with Node. `bunfig.toml` preserves isolated dependencies and lets Next handle application environment files.

Commit `bun.lock`, `package.json`, `bunfig.toml`, and both files in `patches/` together. Only `@tailwindcss/oxide`, `esbuild`, and `sharp` may run dependency lifecycle scripts; `unrs-resolver` and Bun's other default trusted packages remain excluded. Do not use `bun pm trust --all`.

Three parent-scoped overrides (`@oclif/core>minimatch` `11.0.21`, `@vercel/frameworks>js-yaml` `3.15.3`, and `@vercel/frameworks>smol-toml` `1.9.1`) and two local patches (`patches/braces@3.0.3.patch` and `patches/sprintf-js@1.0.3.patch`) remain active. The prior `@sanity/runtime-cli>adm-zip` and `typeid-js>uuid` overrides were removed once upstream Sanity 7 releases resolved them natively. The original GitHub advisories for `braces` and `sprintf-js` were withdrawn upstream rather than fixed, so both local patches and their consumer regressions remain in place with `bun run test`. `bun audit` passes with zero advisories and no audit suppression. See [security verification](plans/016-security-and-drawer-verification.md) and [Bun migration verification](plans/017-bun-migration-verification.md).

Bun 1.4.4+ (including Bun 1.5.0) fixed the upstream installer `.env` preloading bug ([oven-sh/bun#31450](https://github.com/oven-sh/bun/issues/31450) / [oven-sh/bun#12011](https://github.com/oven-sh/bun/issues/12011)), so `bunfig.toml`'s `env = false` is honored during both `bun install` and `bun run`. Older Bun 1.4.3 installations still preload `.env` during `bun install`. The explicit lifecycle allowlist remains in force regardless; do not rely solely on environment opt-out for secret isolation from trusted install scripts.

## Vercel

`vercel.json` selects `bun --version && bun install --frozen-lockfile` and `bun run build`. Vercel uses its installed Bun directly and prints the version in the build log; the installer must support the committed lockfile format. The frozen install preserves dependency resolutions. `engines.node` selects Node 24; Bun is not enabled as a Functions runtime. Vercel supports [Bun package management](https://vercel.com/docs/package-managers) and [Node 24](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).

Keep the Next.js framework preset, normal environment variables, and Node runtime. Remove obsolete pnpm install/build overrides from any external CI configuration. The direct `bun --version && bun install --frozen-lockfile` installer is verified on Vercel Production (`main`) and Preview deployments.

## CI & Dependency Automation

- `.github/workflows/ci.yml` runs `bun install --frozen-lockfile`, `bun audit`, strict TypeScript checks, ESLint (`--max-warnings 0`), `bun run test`, the public-asset inventory check, and `bun run build` on Node 24 + Bun 1.5.0 for pushes, PRs, and a weekly Monday security schedule.
- `.github/dependabot.yml` opens weekly grouped update PRs for `bun` (`bun.lock`) and `github-actions`, paired with GitHub Dependabot vulnerability alerts and automated security updates.
