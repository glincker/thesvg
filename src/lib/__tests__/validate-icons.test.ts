import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const VALIDATOR_ARGS = ["--import", "tsx", "scripts/validate-icons.ts"];
const VALID_SVG = "public/icons/github/default.svg";
const MISSING_SVG = "public/icons/github/missing-validation-fixture.svg";

describe("icon quality gate", () => {
  it("fails when an explicitly requested SVG is missing", () => {
    const result = spawnSync(process.execPath, [...VALIDATOR_ARGS, VALID_SVG, MISSING_SVG], { encoding: "utf8" });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`${MISSING_SVG}: [read-error]`);
  });

  it("reports an unreadable SVG as a problem in JSON mode", () => {
    const result = spawnSync(process.execPath, [...VALIDATOR_ARGS, "--json", MISSING_SVG], { encoding: "utf8" });

    expect(result.status).toBe(1);
    expect(JSON.parse(result.stdout)).toEqual([
      expect.objectContaining({ file: MISSING_SVG, rule: "read-error" }),
    ]);
  });
});
