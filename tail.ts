import { createReadStream, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { encode as encodeMacro } from "../src/pap.ts" with { type: 'macro' };
import { mergeHelp } from "../src/help.ts" with { type: 'macro' };
import { encode } from "../src/pap.ts";

const papHelp = encodeMacro(mergeHelp({
  usage: "tail [options] [file...]",
  command_desc: "Output the last part of files",
  flag: ["-n", "-L", "--ascii"],
  desc: [
    "Print the last N lines (default: 10)",
    "Include line numbers and upgrade to MarkZero",
    "Display formatted output"
  ]
}));

export function help(decoder?: (pap: string) => void) {
  if (decoder) decoder(papHelp);
  else process.stdout.write(papHelp + '\n');
}

export async function run(args: string[], decoder?: (pap: string) => void) {
  const isHumanHelp = args.includes('--h') || args.includes('--ha') || args.includes('--ah') || args.includes('-hasci') || args.includes('-hascii') || args.includes('--hasci') || args.includes('--hascii');

  if (args.includes('--help') || args.includes('-h') || isHumanHelp) {
    if (isHumanHelp && !decoder) {
      const { mark0ToAscii } = await import('../.internal/pakakas-konsep/markzero-ascii.ts');
      help(mark0ToAscii);
    } else {
      help(decoder);
    }
    return;
  }

  const flags = {
    lineNumbers: args.includes("-L"),
    ascii: args.includes('--ascii') || args.includes('--a') || isHumanHelp,
  };

  let limit = 10;
  const nIndex = args.indexOf("-n");
  if (nIndex !== -1 && args[nIndex + 1]) {
    limit = parseInt(args[nIndex + 1]);
  }

  const files = args.filter((arg, i) => {
    if (arg === "-n" || arg === "-L" || arg === "--ascii" || arg === "--a") return false;
    if (i > 0 && args[i - 1] === "-n") return false;
    if (arg.startsWith("-") && arg !== "-") return false;
    return true;
  });

  const allResults: any[] = [];
  const needsStructure = flags.lineNumbers;

  for (const path of (files.length > 0 ? files : ["-"])) {
    try {
      // For tail, we need to read the whole file or at least buffered from end.
      // Simple implementation: read all lines then slice.
      const content = (path === "-") 
        ? await Bun.stdin.text() 
        : readFileSync(path, "utf-8");
      
      const allLines = content.split(/\r?\n/);
      if (allLines.length > 0 && allLines[allLines.length - 1] === "") allLines.pop();
      
      const tailLines = allLines.slice(-limit);
      const startLine = Math.max(1, allLines.length - limit + 1);

      tailLines.forEach((line, idx) => {
        const currentLineNum = startLine + idx;
        if (needsStructure || flags.ascii || decoder) {
          allResults.push({
            ...(files.length > 1 ? { file: path } : {}),
            ...(flags.lineNumbers ? { line: currentLineNum } : {}),
            text: line.trim()
          });
        } else {
          process.stdout.write(line + "\n");
        }
      });
    } catch (e) {
      console.error(`tail: ${path}: ${(e as Error).message}`);
    }
  }

  if (allResults.length > 0) {
    const papData = encode([allResults]);
    if (flags.ascii && decoder) {
      decoder(papData);
    } else if (flags.ascii) {
      console.table(allResults);
    } else {
      process.stdout.write(papData + '\n');
    }
  }
}

if (import.meta.main) {
  run(process.argv.slice(2));
}
