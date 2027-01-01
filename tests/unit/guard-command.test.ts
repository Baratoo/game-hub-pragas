// @vitest-environment node
import { spawnSync } from "node:child_process";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { evaluate } from "../../.claude/hooks/guard-rules.mjs";

// Os comandos abaixo são apenas TEXTO analisado pelo hook. Nenhum é executado.
const decide = (command: string, tool = "Bash") => evaluate(tool, { command }).decision;

describe("proteção de comandos", () => {
  it.each([
    "git status --short && git diff",
    "git fetch origin",
    "git fetch --all --prune",
    "git -C ../outra-pasta log --oneline",
    "git branch -a",
    "git branch --show-current",
    "git stash list",
    "git remote -v",
    "git add src/app/page.tsx",
    "git diff --check 2>&1 | head",
    "gh pr view 12",
    "gh pr list --state open",
    "gh api repos/dono/projeto",
    "pnpm lint",
    "pnpm test",
    "pnpm run build",
    "pnpm exec tsc --noEmit",
    "git commit -m 'feat: x'",
    "git push",
    "git push -u origin feature/GH-001-x",
    "git push origin main:feature/GH-001-x",
    "git pull --ff-only",
    "git merge origin/main",
    "git switch main",
    "git switch -c feature/GH-001-x",
    "git stash push -u",
    "git stash pop",
    "pnpm lint && git commit -m x",
    "gh pr create --fill",
    "gh pr create --draft --title x",
    "gh pr merge 3 --squash",
    "gh pr checks 3 --watch",
    "gh run watch 1 --exit-status",
    "pnpm exec playwright test",
    "pnpm test:e2e",
    "pnpm format",
    "pnpm preview",
    "mv a.ts b.ts",
    "set -e",
    "export CI=1",
    "env CI=1 pnpm test",
    "printenv PATH",
    "pnpm exec wrangler dev --port 8787",
    "pnpm exec wrangler deploy --dry-run",
    "pnpm exec wrangler d1 migrations apply DB --local",
    "pnpm exec wrangler d1 execute DB --local --command 'select 1'",
    "pnpm wrangler types",
    "dotnet test collector",
    "dotnet build collector -c Release",
    "pnpm exec shadcn info",
    "pnpm exec shadcn docs button",
    "pnpm exec shadcn add button --dry-run",
    "pnpm exec shadcn add button --diff button.tsx",
    'grep -r "git push" docs',
    "echo 'rm -rf /'",
    "cat .env.example",
    "ls -la .env.local",
    "cat > nota.md <<'FIM'\ngit push origin main\nrm arquivo\nFIM\ngit status",
    "# git push\nls",
  ])("libera: %s", (command) => {
    expect(decide(command)).toBe("allow");
  });

  it.each([
    "git -c user.name=x commit -m y",
    "/usr/bin/git rebase main",
    "git pull --rebase",
    "git pull --force",
    "git merge -X theirs origin/main",
    "git merge -Xours origin/main",
    "git merge -s ours origin/main",
    "git merge --abort",
    "git commit --amend",
    "git commit --no-verify -m x",
    "git commit -nm x",
    "git switch -C feature/x",
    "git switch --discard-changes main",
    "git stash drop",
    "git stash clear",
    "git push origin --delete antiga",
    "git push origin :antiga",
    "git push --all",
    "git push --no-verify",
    "gh pr merge 3 --squash --delete-branch",
    "gh pr merge 3 -sd",
    "gh pr create -R outro/projeto",
    "gh pr close 3",
    "pnpm exec shadcn add button",
    "pnpm exec -- shadcn add button",
    "pnpm shadcn add button",
    "pnpm exec shadcn init --preset nova",
    "pnpm exec shadcn apply nova",
    "pnpm exec shadcn migrate radix",
    "pnpm exec shadcn registry add @x",
    "pnpm exec shadcn mcp init",
    "bash -c 'pnpm exec shadcn add button'",
    "git rebase main",
    "git branch nova",
    "git branch -D antiga",
    "git tag v1",
    "git restore .",
    "git reset HEAD~1",
    "git remote add origin url",
    "git fetch origin main:main",
    "git -c alias.x=push x",
    "echo $(git rebase main)",
    'echo "$(git rebase main)"',
    "echo `git rebase main`",
    'powershell -Command "git rebase main"',
    "cmd /c git rebase main",
    "eval 'git rebase main'",
    "FOO=1 git rebase main",
    "bash <<'FIM'\ngit rebase main\nFIM",
    "cat <<FIM && git rebase main\ntexto\nFIM",
    "gh repo create x --public",
    "gh api repos/a/b -X DELETE",
    "gh api repos/a/b -f name=x",
    "pnpm add zod",
    "pnpm install",
    "pnpm --filter web add zod",
    "npm i",
    "pnpm dlx vercel",
    "pnpm wrangler deploy",
    "pnpm exec wrangler deploy",
    "pnpm exec wrangler dev --remote",
    "pnpm exec wrangler d1 migrations apply DB --remote",
    "pnpm exec wrangler d1 execute DB --command 'delete from users'",
    "pnpm exec wrangler d1 execute DB --local --remote --command 'select 1'",
    "pnpm exec wrangler d1 delete DB",
    "pnpm exec wrangler secret put X",
    "pnpm exec wrangler login",
    "dotnet add collector package X",
    "dotnet package add X",
    "dotnet tool install -g x",
    "rm -rf .next",
    "find . -name '*.log' -delete",
    "find . -name '*.log' -exec rm {} ;",
    "ls | xargs rm",
    "nvm use 24",
    "claude plugin install x",
    "cp .env.example .env.local",
    "git restore --staged a.ts",
    "pnpm exec playwright install chromium",
    "pnpm playwright install",
    "pnpm run deploy",
    "pnpm run --silent deploy:prod",
    "pnpm -r run db:migrate",
    "pnpm deploy:prod",
    "npm run release",
    "mv -f a.ts b.ts",
    "mv --force a.ts b.ts",
  ])("pergunta antes: %s", (command) => {
    expect(decide(command)).toBe("ask");
  });

  it.each([
    "git -C . push origin main",
    "bash -c 'git push origin main'",
    "git push origin HEAD:main",
    "git push origin feature/x:refs/heads/main",
    "git push origin :main",
    "gh pr merge 3 --admin",
    "git push --force",
    "git push -f origin main",
    "git push -uf origin main",
    "git push --force-with-lease",
    "git push origin +main",
    "git -C . push --force",
    "git reset --hard origin/main",
    "git clean -fdx",
    "git status && git reset --hard",
    "bash -c 'git push --force'",
    "cat .env",
    "cat ./config/.env.local",
    "grep KEY .env*",
    "git add .env.local",
    "cat .dev.vars",
    "node x.js < .env",
    "claude --dangerously-skip-permissions",
    "git checkout main",
    "git checkout -b nova",
    "git checkout -- a.ts",
    "git -C . checkout main",
    "git status && git checkout .",
    "npx shadcn@latest add card",
    "npx playwright test",
    "pnpx vercel",
    "bunx x",
    "printenv",
    "printenv STEAM_API_KEY",
    "env",
    "env -0",
    "env | grep STEAM",
    "sudo env",
    "set",
    "export -p",
    "declare -x",
    "cmd /c set",
    "bash -c printenv",
  ])("bloqueia: %s", (command) => {
    expect(decide(command)).toBe("deny");
  });

  it.each([
    ["Get-ChildItem | Select-Object Name", "allow"],
    ["Write-Output 'git push'", "allow"],
    ["Remove-Item -Recurse .next", "ask"],
    ["& 'C:\\Program Files\\Git\\cmd\\git.exe' rebase main", "ask"],
    ["git status; git commit -m 'x'", "allow"],
    ["[IO.File]::Delete('x')", "ask"],
    ["Get-Content .env", "deny"],
    ["Get-ChildItem env:", "deny"],
    ["gci Env:\\* | Select-Object Name", "deny"],
    ["(Get-ChildItem -Path env:).Name", "deny"],
    ["Get-Item env:STEAM*", "deny"],
    ["Get-Content env:STEAM_API_KEY", "deny"],
    ["[Environment]::GetEnvironmentVariables()", "deny"],
    ["Test-Path env:STEAM_API_KEY", "allow"],
    ["$env:Path='x'; git status", "allow"],
    ["Get-ChildItem src", "allow"],
    ["Move-Item a.ts b.ts", "allow"],
    ["Move-Item a.ts b.ts -Force", "ask"],
    ["mv a.ts b.ts -Fo", "ask"],
    ["cmd /c move /y a b", "ask"],
    ["npx.cmd playwright test", "deny"],
    ["git checkout main", "deny"],
    ["git push --force", "deny"],
    ["git commit -m @'\ntexto\n'@; git push -f", "deny"],
  ])("PowerShell: %s → %s", (command, expected) => {
    expect(decide(command, "PowerShell")).toBe(expected);
  });

  it("pergunta antes de ferramentas MCP que podem alterar dados", () => {
    expect(evaluate("mcp__github__list_issues", {}).decision).toBe("allow");
    expect(evaluate("mcp__github__create_pull_request", {}).decision).toBe("ask");
    expect(evaluate("mcp__supabase__execute_sql", {}).decision).toBe("ask");
    expect(evaluate("mcp__supabase__apply_migration", {}).decision).toBe("ask");
  });

  it("libera só a ferramenta interna de planejamento, pelo nome completo", () => {
    expect(evaluate("mcp__ccd_turn__update_plan", {}).decision).toBe("allow");
    for (const other of [
      "mcp__claude-in-chrome__update_plan",
      "mcp__outro__update_plan",
      "mcp__ccd_turn__update_plan_all",
      "mcp__ccd_turn__delete_plan",
      "MCP__ccd_turn__update_plan",
    ]) {
      expect(evaluate(other, {}).decision, other).not.toBe("allow");
    }
  });
});

describe("recusa com alternativa", () => {
  // Quem recebe a recusa precisa saber por onde seguir, sem esperar alguém responder.
  it.each([
    ["git checkout main", "git switch"],
    ["npx playwright test", "pnpm exec"],
    ["printenv", "pelo nome"],
  ])("%s indica %s", (command, hint) => {
    expect(evaluate("Bash", { command }).reason).toContain(hint);
  });
});

describe("processo do hook", () => {
  const run = (input: string) => {
    const file = path.resolve(".claude/hooks/guard-command.mjs");
    const result = spawnSync(process.execPath, [file], { input, encoding: "utf8" });
    return result.stdout ? JSON.parse(result.stdout).hookSpecificOutput.permissionDecision : "";
  };

  it("não interfere em comandos seguros", () => {
    expect(run(JSON.stringify({ tool_name: "Bash", tool_input: { command: "git status" } }))).toBe(
      "",
    );
  });

  it("responde no formato esperado pelo Claude Code", () => {
    expect(
      run(JSON.stringify({ tool_name: "Bash", tool_input: { command: "git rebase main" } })),
    ).toBe("ask");
  });

  it("bloqueia quando a entrada é inválida", () => {
    expect(run("isto não é JSON")).toBe("deny");
    expect(run(JSON.stringify({ tool_name: "Bash", tool_input: {} }))).toBe("deny");
  });
});
