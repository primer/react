---
applyTo: 'script/**'
---

# Root scripts

- Write Node.js scripts and helpers as ESM `.ts` files. Use `import` and `export`, and include the `.ts` extension in relative imports of TypeScript files.
- The root `package.json` sets `"type": "module"`. Keep scripts covered by the root TypeScript project and fix type errors rather than disabling checks.
- Run CLI entry points with `node script/<name>.ts`. Use TypeScript syntax that Node can erase without a build step.
- Write colocated `*.test.ts` files with Vitest. The root `scripts` project runs them in Node as part of `npm test`. Run just those tests with `npm test -- --run --project scripts`.
- Keep shell and Ruby helpers in their native formats.
- These rules apply only to the root `script/` folder. Scripts bundled with skills in `.agents/skills` keep their own format, and their tests run with Vitest in the root `skills` project (see the [skill conventions](../../.agents/skills/skill/SKILL.md#write)). When a root script is renamed, update references to it in docs, including skill docs, but do not edit scripts in `.agents/skills`.
