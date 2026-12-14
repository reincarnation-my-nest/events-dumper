import * as fs from "fs";
import * as path from "path";
import { DtsParser } from "./parser/dts-parser";
import { CodeGenerator } from "./generator/code-generator";

const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const DTS_PATH = path.join(PROJECT_ROOT, "node_modules", "@minecraft", "server", "index.d.ts");
const OUTPUT_PATH = path.join(PROJECT_ROOT, "src", "modular-system", "events", "generated-events.ts");

function runDumper(): void {
    if (!fs.existsSync(DTS_PATH)) {
        console.error(`[EventsDumper] Error: file not found at ${DTS_PATH}`);
        process.exit(1);
    }

    const dtsContent = fs.readFileSync(DTS_PATH, "utf-8");

    const parser = new DtsParser();
    const dumpResult = parser.parse(dtsContent);

    const generatedCode = CodeGenerator.generate(dumpResult);

    const outputDir = path.dirname(OUTPUT_PATH);
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    fs.writeFileSync(OUTPUT_PATH, generatedCode, "utf-8");

    console.log(`[EventsDumper] Done! Wrappers: ${dumpResult.eventClasses.length}, Events: ${dumpResult.registryEntries.length}`);
    console.log(`[EventsDumper] Saved to: ${OUTPUT_PATH}`);
}

runDumper();
