// Hook PreToolUse: lê a chamada pela entrada padrão e responde perguntar, bloquear ou nada.
// Em caso de erro, bloqueia (veja também "onFailure" em .claude/settings.json).
import { readFileSync } from "node:fs";

import { evaluate } from "./guard-rules.mjs";

let result;
try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  result = evaluate(input.tool_name, input.tool_input);
} catch (error) {
  result = { decision: "deny", reason: `O hook de proteção falhou: ${error.message}` };
}

if (result.decision !== "allow") {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: result.decision,
        permissionDecisionReason: result.reason,
      },
    }),
  );
}
