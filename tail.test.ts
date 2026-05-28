import { $ } from "bun";
import { expect, test, describe, beforeAll, afterAll } from "bun:test";
import { writeFileSync, unlinkSync } from "node:fs";
import { decode } from "../src/pap";

const TEST_FILE = "tail/test_tail_file.txt";
const TEST_CONTENT = Array.from({ length: 25 }, (_, i) => `line ${i + 1}`).join("\n");

describe("tail tool", () => {
  beforeAll(() => {
    writeFileSync(TEST_FILE, TEST_CONTENT + "\n");
  });

  afterAll(() => {
    try {
      unlinkSync(TEST_FILE);
    } catch (e) {}
  });

  test("should print last 10 lines by default", async () => {
    const { stdout } = await $`bun tail/tail.ts ${TEST_FILE}`.quiet();
    const lines = stdout.toString().trim().split("\n");
    expect(lines.length).toBe(10);
    expect(lines[0]).toBe("line 16");
    expect(lines[9]).toBe("line 25");
  });

  test("should handle -n flag", async () => {
    const { stdout } = await $`bun tail/tail.ts -n 5 ${TEST_FILE}`.quiet();
    const lines = stdout.toString().trim().split("\n");
    expect(lines.length).toBe(5);
    expect(lines[0]).toBe("line 21");
  });

  test("should upgrade to MarkZero with -L flag", async () => {
    const { stdout } = await $`bun tail/tail.ts -L -n 3 ${TEST_FILE}`.quiet();
    const results = decode(stdout.toString().trim())[0];
    expect(results.length).toBe(3);
    expect(results[0].line).toBe("23");
    expect(results[2].text).toBe("line 25");
  });

  test("tail tool > help payload structure", async () => {
    const { stdout } = await $`bun tail/tail.ts -h`.quiet();
    const blocks = decode(stdout.toString().trim());
    expect(blocks.length).toBe(5);
    const helpMap = blocks[4];
    expect(helpMap.usage).toEqual(blocks[3]);
  });
});
