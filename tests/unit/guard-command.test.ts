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
    "git commit -m 'feat: x'",
    "git push",
    "git -C . push origin main",
    "git -c user.name=x commit -m y",
    "/usr/bin/git push",
    "git pull --rebase",
    "git merge main",
    "git rebase main",
    "git switch -c feature/GH-001-x",
    "git checkout main",
    "git branch nova",
    "git branch -D antiga",
    "git tag v1",
    "git stash",
    "git restore .",
    "git reset HEAD~1",
    "git remote add origin url",
    "git fetch origin main:main",
    "git -c alias.x=push x",
    "git status; git push",
    "pnpm lint && git commit -m x",
    "echo $(git push)",
    'echo "$(git push)"',
    "echo `git push`",
    "bash -c 'git push origin main'",
    'powershell -Command "git push"',
    "cmd /c git push",
    "eval 'git push'",
    "FOO=1 git push",
    "bash <<'FIM'\ngit push\nFIM",
    "cat <<FIM && git push\ntexto\nFIM",
    "gh repo create x --public",
    "gh pr create --fill",
    "gh pr merge 3",
    "gh api repos/a/b -X DELETE",
    "gh api repos/a/b -f name=x",
    "pnpm add zod",
    "pnpm install",
    "pnpm --filter web add zod",
    "npm i",
    "npx shadcn@latest add card",
    "pnpm dlx vercel",
    "pnpm vercel deploy",
    "vercel --prod",
    "supabase db push",
    "rm -rf .next",
    "find . -name '*.log' -delete",
    "find . -name '*.log' -exec rm {} ;",
    "ls | xargs rm",
    "nvm use 24",
    "claude plugin install x",
    "cp .env.example .env.local",
  ])("pergunta antes: %s", (command) => {
    expect(decide(command)).toBe("ask");
  });

  it.each([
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
    "node x.js < .env",
    "claude --dangerously-skip-permissions",
  ])("bloqueia: %s", (command) => {
    expect(decide(command)).toBe("deny");
  });

  it.each([
    ["Get-ChildItem | Select-Object Name", "allow"],
    ["Write-Output 'git push'", "allow"],
    ["Remove-Item -Recurse .next", "ask"],
    ["& 'C:\\Program Files\\Git\\cmd\\git.exe' push", "ask"],
    ["git status; git commit -m 'x'", "ask"],
    ["[IO.File]::Delete('x')", "ask"],
    ["Get-Content .env", "deny"],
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
    expect(run(JSON.stringify({ tool_name: "Bash", tool_input: { command: "git push" } }))).toBe(
      "ask",
    );
  });

  it("bloqueia quando a entrada é inválida", () => {
    expect(run("isto não é JSON")).toBe("deny");
    expect(run(JSON.stringify({ tool_name: "Bash", tool_input: {} }))).toBe("deny");
  });
});
