// Regras do hook de proteção. Sem dependências: só recebe texto e devolve uma decisão.
// Documentação e limitações: docs/SKILLS.md (seção "Hooks e permissões").

const RANK = { allow: 0, ask: 1, deny: 2 };
const allow = { decision: "allow", reason: "" };
const ask = (reason) => ({ decision: "ask", reason });
const deny = (reason) => ({ decision: "deny", reason });
const strongest = (results) =>
  results.reduce((a, b) => (RANK[b.decision] > RANK[a.decision] ? b : a), allow);

const SHELLS = new Set(["bash", "sh", "zsh", "dash", "powershell", "pwsh", "cmd"]);
const WRAPPERS = new Set([
  "sudo",
  "env",
  "command",
  "exec",
  "nohup",
  "time",
  "xargs",
  "winpty",
  "builtin",
  "timeout",
  "nice",
  "start-process",
  "start",
  "saps",
  "then",
  "do",
  "else",
  "if",
  "while",
  "!",
]);
const DELETE_COMMANDS = new Set([
  "rm",
  "rmdir",
  "unlink",
  "shred",
  "del",
  "erase",
  "rd",
  "ri",
  "remove-item",
  "clear-content",
  "clc",
]);
const MOVE_COMMANDS = new Set(["mv", "move", "move-item", "mi"]);
const ITEM_READERS = new Set([
  "get-childitem",
  "gci",
  "ls",
  "dir",
  "get-item",
  "gi",
  "get-content",
  "gc",
  "cat",
  "type",
]);
const SECRET_NAME = /key|token|secret|passw|senha|credential/i;
// Nomes de script do package.json que publicam ou mexem no banco.
const SENSITIVE_SCRIPT = /(^|[:_-])(deploy|publish|release|rollback|migrate|migrations?)($|[:_-])/i;
const INSTALLERS = new Set(["corepack", "winget", "choco", "scoop"]);
const PACKAGE_MANAGERS = new Set(["pnpm", "pn", "npm", "yarn", "bun"]);
const PACKAGE_RUNNERS = new Set(["npx", "pnpx", "pnx", "bunx"]);
const PACKAGE_CHANGES = new Set([
  "install",
  "i",
  "ci",
  "add",
  "remove",
  "rm",
  "uninstall",
  "un",
  "update",
  "up",
  "upgrade",
  "dlx",
  "x",
  "create",
  "init",
  "publish",
  "link",
  "ln",
  "unlink",
  "import",
  "patch",
  "patch-commit",
  "patch-remove",
  "rebuild",
  "approve-builds",
  "self-update",
  "env",
  "runtime",
  "deploy",
  "login",
  "logout",
  "dedupe",
  "prune",
  "store",
  "cache",
  "set",
  "version",
]);
// Consultas do shadcn. Os demais subcomandos alteram arquivos ou instalam dependências.
const SHADCN_READ = new Set([
  "",
  "docs",
  "view",
  "search",
  "list",
  "info",
  "preset",
  "diff",
  "help",
]);
const GIT_READ = new Set([
  "status",
  "diff",
  "log",
  "show",
  "ls-files",
  "ls-remote",
  "ls-tree",
  "rev-parse",
  "rev-list",
  "blame",
  "describe",
  "shortlog",
  "grep",
  "cat-file",
  "check-ignore",
  "check-attr",
  "merge-base",
  "merge-tree",
  "name-rev",
  "for-each-ref",
  "show-ref",
  "help",
  "version",
  "count-objects",
  "range-diff",
  "cherry",
  "diff-tree",
  "diff-index",
  "diff-files",
  "add",
]);
const GIT_READ_SUBCOMMANDS = {
  remote: ["", "-v", "--verbose", "show", "get-url"],
  worktree: ["list"],
  reflog: ["", "show"],
  config: ["--get", "--get-all", "--list", "-l", "get", "list"],
  notes: ["", "list", "show"],
  submodule: ["", "status"],
};
const GIT_FLOW = new Set(["push", "commit", "merge", "pull", "switch", "stash"]);
const GIT_LIST_FLAGS =
  /^(-a|-r|-v|-vv|-l|-n\d*|--all|--remotes|--list|--verbose|--show-current|--merged|--no-merged|--contains|--sort=.*|--format=.*)$/;
const GIT_VALUE_OPTIONS = new Set([
  "-C",
  "-c",
  "--git-dir",
  "--work-tree",
  "--namespace",
  "--exec-path",
]);

/** Separa um texto em comandos e cada comando em palavras, respeitando aspas. */
export function parse(source, powershell = false) {
  const commands = [];
  const nested = [];
  let words = [];
  let word = "";
  let started = false;
  let complete = true;
  const pushWord = () => {
    if (started) words.push(word);
    word = "";
    started = false;
  };
  const pushCommand = () => {
    pushWord();
    if (words.length) commands.push(words);
    words = [];
  };
  // Lê $( ... ) contando parênteses e guarda o conteúdo como comando próprio.
  const readSubshell = (start) => {
    let depth = 1;
    let end = start;
    while (end < source.length && depth > 0) {
      if (source[end] === "(") depth += 1;
      if (source[end] === ")") depth -= 1;
      end += 1;
    }
    if (depth > 0) complete = false;
    nested.push(source.slice(start, depth > 0 ? end : end - 1));
    return end - 1;
  };

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    const next = source[i + 1];

    if (powershell && char === "@" && (next === "'" || next === '"')) {
      const end = source.indexOf(`\n${next}@`, i);
      if (end === -1) complete = false;
      word += source.slice(i + 2, end === -1 ? undefined : end);
      started = true;
      i = end === -1 ? source.length : end + 2;
    } else if (char === "'") {
      const end = source.indexOf("'", i + 1);
      if (end === -1) complete = false;
      word += source.slice(i + 1, end === -1 ? undefined : end);
      started = true;
      i = end === -1 ? source.length : end;
    } else if (char === '"') {
      started = true;
      i += 1;
      while (i < source.length && source[i] !== '"') {
        if (source[i] === "$" && source[i + 1] === "(") {
          i = readSubshell(i + 2);
        } else if (!powershell && source[i] === "`") {
          const end = source.indexOf("`", i + 1);
          if (end === -1) complete = false;
          nested.push(source.slice(i + 1, end === -1 ? undefined : end));
          i = end === -1 ? source.length : end;
        } else if (source[i] === (powershell ? "`" : "\\") && i + 1 < source.length) {
          i += 1;
          word += source[i];
        } else {
          word += source[i];
        }
        i += 1;
      }
      if (i >= source.length) complete = false;
    } else if (char === "$" && next === "(") {
      i = readSubshell(i + 2);
      started = true;
    } else if (!powershell && char === "`") {
      const end = source.indexOf("`", i + 1);
      if (end === -1) complete = false;
      nested.push(source.slice(i + 1, end === -1 ? undefined : end));
      i = end === -1 ? source.length : end;
      started = true;
    } else if (char === (powershell ? "`" : "\\")) {
      i += 1;
      if (source[i] === "\r") i += 1;
      if (source[i] !== "\n" && source[i] !== undefined) {
        word += source[i];
        started = true;
      }
    } else if (char === "#" && !started) {
      while (i + 1 < source.length && source[i + 1] !== "\n") i += 1;
    } else if (!powershell && source.startsWith("<<", i) && source[i + 2] !== "<") {
      const match = /^<<-?\s*(['"]?)([\w.-]+)\1/.exec(source.slice(i));
      if (!match) continue;
      const lineEnd = source.indexOf("\n", i);
      const rest = lineEnd === -1 ? "" : source.slice(lineEnd + 1);
      const close = new RegExp(`^\\t*${match[2].replace(/[.]/g, "\\.")}\\r?$`, "m").exec(rest);
      const body = close ? rest.slice(0, close.index) : rest;
      if (!close) complete = false;
      const program = programName(unwrap([...words, ...(started ? [word] : [])])[0] ?? "");
      // O corpo só é analisado quando vai ser executado por um shell.
      if (SHELLS.has(program)) nested.push(body);
      const sameLine = source.slice(i + match[0].length, lineEnd === -1 ? undefined : lineEnd);
      const after = close ? rest.slice(close.index + close[0].length) : "";
      const tail = parse(`${sameLine}\n${after}`, powershell);
      pushCommand();
      commands.push(...tail.commands);
      nested.push(...tail.nested);
      return { commands, nested, complete: complete && tail.complete };
    } else if (char === "&" && (source[i - 1] === ">" || next === ">")) {
      word += char; // redirecionamentos como 2>&1 e &>
    } else if (/[;|&\n(){}]/.test(char)) {
      pushCommand();
    } else if (/\s/.test(char)) {
      pushWord();
    } else {
      word += char;
      started = true;
    }
  }
  pushCommand();
  return { commands, nested, complete };
}

/** "C:\\Program Files\\Git\\git.exe" vira "git". */
function programName(value) {
  return (value.split(/[\\/]/).pop() ?? "").toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, "");
}

/** Remove variáveis de ambiente e programas que só repassam o comando. */
function unwrap(words) {
  let rest = [...words];
  for (;;) {
    if (/^\w+=/.test(rest[0] ?? "")) {
      rest = rest.slice(1);
    } else if (rest.length > 1 && WRAPPERS.has(programName(rest[0]))) {
      rest = rest.slice(1);
      while (rest.length > 1 && /^(-|\d+[smh]?$)/.test(rest[0])) rest = rest.slice(1);
    } else {
      return rest;
    }
  }
}

function hasShortFlag(args, letter) {
  return args.some((arg) => new RegExp(`^-[a-zA-Z]*${letter}[a-zA-Z]*$`).test(arg));
}

/** Fluxo automático (D-015): libera o uso normal e para nas variações que podem perder trabalho. */
function checkGitFlow(sub, rest) {
  const has = (pattern) => rest.some((arg) => pattern.test(arg));

  if (sub === "push") {
    if (has(/^--(force|mirror)/) || has(/^\+/) || hasShortFlag(rest, "f")) {
      return deny("Force push é proibido: pode apagar o trabalho do outro colaborador.");
    }
    if (has(/^([^-].*:|:)?(refs\/heads\/)?main$/)) {
      return deny("A main só recebe mudanças por Pull Request com o CI verde.");
    }
    return has(/^(--delete|--all|--branches|--tags|--prune|--no-verify|:.+)$/) ||
      hasShortFlag(rest, "d")
      ? ask("Este push exclui ou envia mais do que a branch de trabalho: confirme.")
      : allow;
  }
  if (sub === "commit") {
    return has(/^--(amend|no-verify)$/) || hasShortFlag(rest, "n")
      ? ask("Reescrever um commit ou pular verificações exige autorização.")
      : allow;
  }
  if (sub === "merge" || sub === "pull") {
    const risky =
      has(/^(-X|-s$|--strategy|--abort$|--quit$|--no-verify$|--rebase|--force$)/) ||
      (sub === "pull" && (hasShortFlag(rest, "r") || hasShortFlag(rest, "f") || has(/:[^/]/)));
    return risky
      ? ask("Esta opção pode descartar um dos lados ou reescrever commits: confirme.")
      : allow;
  }
  if (sub === "switch") {
    return has(/^--(force|force-create|discard-changes|orphan)/) ||
      hasShortFlag(rest, "f") ||
      hasShortFlag(rest, "C")
      ? ask("Esta troca de branch pode descartar alterações: confirme.")
      : allow;
  }
  // stash
  return ["", "push", "pop", "apply", "list", "show"].includes(rest[0] ?? "") ||
    rest[0]?.startsWith("-")
    ? allow
    : ask("Descartar alterações guardadas exige autorização.");
}

function checkGit(args) {
  let index = 0;
  let overridesConfig = false;
  while (index < args.length && args[index].startsWith("-")) {
    if (args[index] === "-c" && /^alias\./i.test(args[index + 1] ?? "")) {
      return ask("Comando Git com apelido temporário: confirme o que será executado.");
    }
    if (args[index] === "-c") overridesConfig = true;
    index += GIT_VALUE_OPTIONS.has(args[index]) ? 2 : 1;
  }
  const sub = (args[index] ?? "").toLowerCase();
  const rest = args.slice(index + 1);

  if (GIT_FLOW.has(sub)) {
    const result = checkGitFlow(sub, rest);
    return overridesConfig
      ? strongest([result, ask("Este comando muda a configuração do Git: confirme.")])
      : result;
  }
  if (sub === "reset" && rest.includes("--hard")) {
    return deny("git reset --hard é proibido: descarta alterações sem recuperação.");
  }
  if (sub === "clean" && (rest.includes("--force") || hasShortFlag(rest, "f"))) {
    return deny("git clean -f é proibido: apaga arquivos que não estão no Git.");
  }
  if (sub === "checkout") {
    return deny(
      "Use git switch <branch>, ou git switch -c <nova>. Para descartar mudanças de um arquivo, git restore, que pede autorização.",
    );
  }
  if (sub === "fetch") {
    return rest.some((arg) => arg.includes(":") && !arg.includes("//")) || hasShortFlag(rest, "f")
      ? ask("Este fetch altera branches locais: confirme.")
      : allow;
  }
  if (sub === "" || GIT_READ.has(sub)) return allow;
  if (sub === "branch" || sub === "tag") {
    return rest.every((arg) => GIT_LIST_FLAGS.test(arg))
      ? allow
      : ask(`Criar, renomear ou excluir ${sub} exige autorização.`);
  }
  if (GIT_READ_SUBCOMMANDS[sub]?.includes(rest[0] ?? "")) return allow;
  return ask(`git ${sub} exige autorização (docs/WORKFLOW.md).`);
}

function checkGh(args) {
  const [area = "", action = ""] = args.filter((arg) => !arg.startsWith("-"));
  if (area === "" || ["search", "status", "help", "version"].includes(area)) return allow;
  if (area === "api") {
    const method = args.findIndex((arg) => arg === "-X" || arg === "--method");
    const writes =
      args.some((arg) => /^(-f|-F|--field|--raw-field|--input)/.test(arg)) ||
      args.some((arg) => /^(-X|--method=)(?!GET$).+/i.test(arg)) ||
      (method !== -1 && !/^get$/i.test(args[method + 1] ?? "")) ||
      args.includes("graphql");
    return writes ? ask("Escrita pela API do GitHub exige autorização.") : allow;
  }
  if (["view", "list", "status", "diff", "checks", "watch"].includes(action)) return allow;
  if (area === "pr" && ["create", "edit", "ready", "merge"].includes(action)) {
    if (args.some((arg) => /^--admin/.test(arg))) {
      return deny("Merge com --admin ignora a proteção da main.");
    }
    if (args.some((arg) => /^(-R|--repo)/.test(arg))) {
      return ask("Alterar outro repositório exige autorização.");
    }
    return action === "merge" && (args.includes("--delete-branch") || hasShortFlag(args, "d"))
      ? ask("Excluir a branch exige autorização.")
      : allow;
  }
  return ask(`gh ${area} ${action} exige autorização explícita.`);
}

function checkShadcn(args) {
  const [sub = "", action = ""] = args.filter((arg) => !arg.startsWith("-"));
  const preview = sub === "add" && args.some((arg) => /^--(dry-run|diff|view)(=|$)/.test(arg));
  if (preview || SHADCN_READ.has(sub) || (sub === "registry" && action === "validate")) {
    return allow;
  }
  return ask("Este comando do shadcn altera arquivos ou instala dependências: exige autorização.");
}

function checkPackages(program, args, powershell) {
  let index = 0;
  while (index < args.length && args[index].startsWith("-")) {
    index += ["-C", "--dir", "--filter", "-F", "--prefix"].includes(args[index]) ? 2 : 1;
  }
  const sub = args[index] ?? "";
  const rest = args.slice(index + 1);
  if (PACKAGE_CHANGES.has(sub) || (sub === "" && program === "yarn")) {
    return ask("Instalar, atualizar ou executar pacotes exige autorização.");
  }
  const script = ["run", "run-script"].includes(sub)
    ? (rest.find((arg) => !arg.startsWith("-")) ?? "")
    : sub;
  if (SENSITIVE_SCRIPT.test(script)) {
    return ask("Este script publica ou altera o banco: exige autorização.");
  }
  if (sub === "exec") {
    return program === "npm"
      ? ask("npm exec pode baixar pacotes: exige autorização.")
      : checkWords(
          rest.filter((arg, i) => !(i === 0 && arg === "--")),
          powershell,
        );
  }
  if (sub === "audit" && rest.some((arg) => /fix/.test(arg)))
    return ask("Corrigir dependências exige autorização.");
  if (sub === "config" && !["get", "list", "ls"].includes(rest[0]))
    return ask("Alterar configuração exige autorização.");
  if (["run", "test", "start", "t"].includes(sub)) return allow;
  // "pnpm vercel" executa o programa vercel instalado no projeto.
  return checkWords(args.slice(index), powershell);
}

/** Cloudflare: o que roda só neste computador é livre; o que toca a conta pergunta. */
function checkWrangler(args) {
  const [sub = "", action = "", detail = ""] = args.filter((arg) => !arg.startsWith("-"));
  const has = (...flags) => args.some((arg) => flags.includes(arg.split("=")[0]));
  if (sub === "" || ["types", "whoami", "docs", "check"].includes(sub)) return allow;
  if (sub === "dev" && !has("--remote")) return allow;
  if (sub === "deploy" && has("--dry-run")) return allow;
  if (["secret", "deployments", "versions"].includes(sub) && action === "list") return allow;
  if (sub === "d1") {
    if (["list", "info"].includes(action)) return allow;
    const local = has("--local") && !has("--remote");
    if (local && (action === "execute" || action === "migrations")) return allow;
    if (action === "migrations" && ["list", "create"].includes(detail)) return allow;
  }
  return ask("Operações de infraestrutura e deploy exigem autorização.");
}

function checkDotnet(args) {
  const sub = args[0] ?? "";
  const words = args.filter((arg) => !arg.startsWith("-"));
  // Forma antiga (dotnet add x package y) e nova (dotnet package add y).
  const changesPackages =
    (sub === "package" && !["search", "list"].includes(words[1] ?? "")) ||
    (["add", "remove"].includes(sub) && words.includes("package"));
  return changesPackages || ["tool", "workload", "nuget", "sdk"].includes(sub)
    ? ask("Instalar ou alterar pacotes e ferramentas do .NET exige autorização.")
    : allow;
}

function checkEnvFiles(program, args) {
  const isSecret = (arg) => {
    const base =
      arg
        .replace(/^[\d<>&]+/, "")
        .split(/[\\/:=]/)
        .pop() ?? "";
    return /^\.env($|\*|\.(?!example$))/i.test(base) || /^\.dev\.vars/i.test(base);
  };
  if (!args.some(isSecret)) return allow;
  if (["ls", "dir", "get-childitem", "test", "[", "[[", "test-path"].includes(program))
    return allow;
  if (program === "git" && args.includes("check-ignore")) return allow;
  if (
    ["cp", "copy", "copy-item"].includes(program) &&
    args.some((arg) => arg.endsWith(".env.example"))
  ) {
    return ask("Criar um arquivo .env local: confirme para não sobrescrever o existente.");
  }
  return deny("Arquivos .env guardam segredos e não podem ser lidos nem versionados pelo Claude.");
}

/** Listar as variáveis do computador mostraria também as que guardam chaves. */
function checkEnvironment(program, args) {
  const lists =
    (program === "set" && args.length === 0) ||
    (["export", "declare", "typeset"].includes(program) &&
      args.every((arg) => /^-[a-z]*$/i.test(arg))) ||
    (["printenv", "env"].includes(program) && args.every((arg) => /^-|=/.test(arg)));
  const names =
    program === "printenv"
      ? args
      : ITEM_READERS.has(program)
        ? args.flatMap((arg) => /^(?:-\w+:)?env:[\\/]?(.*)$/i.exec(arg)?.[1] ?? [])
        : [];
  return lists || names.some((name) => /^$|[*?]/.test(name) || SECRET_NAME.test(name))
    ? deny(
        "As variáveis do computador podem guardar senhas. Consulte uma pelo nome, como $env:PATH, ou use Test-Path env:NOME.",
      )
    : allow;
}

function checkWords(rawWords, powershell) {
  const words = unwrap(rawWords);
  if (!words.length) return allow;
  const program = programName(words[0]);
  const args = words.slice(1);
  const results = [checkEnvFiles(program, args), checkEnvironment(program, args)];
  // "env -0" e "env A=1" também listam tudo, e unwrap tira o "env" da frente.
  if (programName(rawWords[0] ?? "") === "env") {
    results.push(checkEnvironment("env", rawWords.slice(1)));
  }

  if (SHELLS.has(program)) {
    const flag = args.findIndex((arg) => /^(-[a-z]*c|-command|\/c|\/k)$/i.test(arg));
    if (flag !== -1)
      results.push(checkText(args.slice(flag + 1).join(" "), powershell || /p.*sh/.test(program)));
    if (args.some((arg) => /^-(e|ec|enc.*)$/i.test(arg)) && /^p/.test(program)) {
      results.push(ask("Comando PowerShell codificado: confirme o conteúdo."));
    }
  }
  if (["eval", "iex", "invoke-expression"].includes(program))
    results.push(checkText(args.join(" "), powershell));
  if (program === "find") {
    if (args.includes("-delete")) results.push(ask("Excluir arquivos exige autorização."));
    const exec = args.findIndex((arg) => /^-(exec|execdir|ok|okdir)$/.test(arg));
    if (exec !== -1) results.push(checkWords(args.slice(exec + 1), powershell));
  }
  if (program === "git") results.push(checkGit(args));
  if (program === "gh") results.push(checkGh(args));
  if (program === "shadcn") results.push(checkShadcn(args));
  if (PACKAGE_MANAGERS.has(program)) results.push(checkPackages(program, args, powershell));
  if (PACKAGE_RUNNERS.has(program))
    results.push(
      deny(
        "Use pnpm exec <programa>, que só roda o que já está no projeto. Se faltar, peça autorização para instalar.",
      ),
    );
  if (DELETE_COMMANDS.has(program)) results.push(ask("Excluir arquivos exige autorização."));
  if (
    MOVE_COMMANDS.has(program) &&
    (args.some((arg) => /^(-fo(r|rc|rce)?(:.*)?|--force|\/y)$/i.test(arg)) ||
      (!powershell && hasShortFlag(args, "f")))
  ) {
    results.push(ask("Mover por cima de outro arquivo pode perder trabalho: confirme."));
  }
  if (program === "playwright" && ["install", "install-deps", "uninstall"].includes(args[0])) {
    results.push(ask("Baixar ou remover navegadores dos testes exige autorização."));
  }
  if (INSTALLERS.has(program)) results.push(ask("Instalar ferramentas exige autorização."));
  if (program === "nvm" && ["install", "uninstall", "use", "on", "off"].includes(args[0])) {
    results.push(ask("Trocar a versão do Node exige autorização."));
  }
  if (
    ["cloudflared", "cf", "workerd"].includes(program) &&
    !/^(--version|-v|--help|-h)$/.test(args[0] ?? "")
  ) {
    results.push(ask("Operações de infraestrutura e deploy exigem autorização."));
  }
  if (program === "wrangler") results.push(checkWrangler(args));
  if (program === "dotnet") results.push(checkDotnet(args));
  if (program === "claude") {
    const joined = args.join(" ");
    if (/dangerously-skip-permissions|bypassPermissions/.test(joined)) {
      results.push(deny("Modos que ignoram permissões são proibidos neste projeto."));
    }
    if (["plugin", "plugins", "mcp"].includes(args[0]) && args[1] !== "list") {
      results.push(ask("Alterar plugins ou MCP exige autorização."));
    }
  }
  return strongest(results);
}

function checkText(text, powershell) {
  const { commands, nested, complete } = parse(text, powershell);
  const results = [
    ...commands.map((words) => checkWords(words, powershell)),
    ...nested.map((inner) => checkText(inner, powershell)),
  ];
  if (powershell && /::Delete\(/i.test(text))
    results.push(ask("Excluir arquivos exige autorização."));
  if (powershell && /::GetEnvironmentVariables\(/i.test(text))
    results.push(deny("As variáveis do computador podem guardar senhas."));
  if (!complete && /\b(git|gh|npx|wrangler|dotnet|rm|remove-item)\b/i.test(text)) {
    results.push(ask("Não foi possível interpretar o comando por completo: confirme."));
  }
  return strongest(results);
}

const MCP_READ =
  /^(get|list|search|read|view|fetch|find|describe|query|guide|check|whoami|resolve|download|export)(_|$)/i;

// Ferramentas internas do Claude Code liberadas pelo nome completo. Só a lista de tarefas da conversa:
// não altera arquivos nem serviços. Outras com o mesmo final, como a do navegador, continuam perguntando.
const MCP_INTERNAL = new Set(["mcp__ccd_turn__update_plan"]);

/** Decide o que fazer com uma chamada de ferramenta do Claude Code. */
export function evaluate(toolName, toolInput) {
  if (MCP_INTERNAL.has(toolName)) return allow;
  if (toolName?.startsWith("mcp__")) {
    const action = toolName.split("__").pop() ?? "";
    return MCP_READ.test(action)
      ? allow
      : ask(`A ferramenta externa "${action}" pode alterar dados: exige autorização.`);
  }
  const command = toolInput?.command;
  if (typeof command !== "string") {
    return toolName === "Monitor" ? allow : deny("O hook de proteção não conseguiu ler o comando.");
  }
  return checkText(command, toolName === "PowerShell");
}
