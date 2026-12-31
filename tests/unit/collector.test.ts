import { expect, it } from "vitest";

import { collectorState, isAtLeast, outdated } from "@/lib/collector";

it("compara versões por número, e versão desconhecida é antiga", () => {
  expect(isAtLeast("0.10.0", "0.9.9")).toBe(true);
  expect(isAtLeast("0.3.0", "0.3.0")).toBe(true);
  expect(isAtLeast("1.0.0", "0.9.9")).toBe(true);
  expect(isAtLeast("0.2.9", "0.3.0")).toBe(false);
  expect(isAtLeast(null, "0.3.0")).toBe(false);
});

it("basta um computador em dia", () => {
  const pc = (version: string | null) => ({
    id: 1,
    name: "PC",
    createdAt: 1,
    lastSeenAt: null,
    version,
  });
  expect(collectorState([], "family")).toBe("missing");
  expect(collectorState([pc(null), pc("0.2.2")], "family")).toBe("old");
  expect(collectorState([pc(null), pc("0.4.0")], "family")).toBe("ready");
});

it("só avisa de computador em uso e atrás da versão publicada", () => {
  const now = 100 * 86400;
  const pc = (id: number, version: string | null, daysAgo: number | null) => ({
    id,
    name: "PC",
    createdAt: 1,
    lastSeenAt: daysAgo === null ? null : now - daysAgo * 86400,
    version,
  });
  const list = [
    pc(1, "0.5.0", 0),
    pc(2, "0.4.0", 1),
    pc(3, null, 40),
    pc(4, null, null),
    pc(5, "0.6.0", 0),
  ];
  expect(outdated(list, "0.5.0", now).map((device) => device.id)).toEqual([2]);
});
