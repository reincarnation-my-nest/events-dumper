#!/usr/bin/env node
import * as fs from "fs";
import * as path from "path";
import { DtsParser } from "./parser/dts-parser";
import { CodeGenerator } from "./generator/code-generator";

function resolveProjectRoot(): string {
    let currentDir = process.cwd();

    while (true) {
        if (fs.existsSync(path.join(currentDir, "node_modules", "@minecraft", "server"))) {
            return currentDir;
        }
        const parentDir = path.dirname(currentDir);
        if (parentDir === currentDir) {
            break;
        }
        currentDir = parentDir;
    }

    return process.cwd();
}

function getServerApiVersion(projectRoot: string): string {
    const pkgPath = path.join(projectRoot, "node_modules", "@minecraft", "server", "package.json");
    if (!fs.existsSync(pkgPath)) return "unknown";

    try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
        return pkg.version ?? "unknown";
    } catch {
        return "unknown";
    }
}

function runDumper(): void {
    const projectRoot = resolveProjectRoot();
    const dtsPath = path.join(projectRoot, "node_modules", "@minecraft", "server", "index.d.ts");

    const customOutArg = process.argv[2];
    const outputPath = customOutArg
        ? path.resolve(process.cwd(), customOutArg)
        : path.join(projectRoot, "src", "modular-system", "events", "generated-events.ts");

    if (!fs.existsSync(dtsPath)) {
        console.error(`[EventsDumper] Error: @minecraft/server definitions not found at ${dtsPath}`);
        process.exit(1);
    }

    const apiVersion = getServerApiVersion(projectRoot);
    const dtsContent = fs.readFileSync(dtsPath, "utf-8");

    const parser = new DtsParser();
    const dumpResult = parser.parse(dtsContent);

    const generatedCode = CodeGenerator.generate(dumpResult, apiVersion);

    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    fs.writeFileSync(outputPath, generatedCode, "utf-8");

    console.log(`[EventsDumper] Target API: @minecraft/server@${apiVersion}`);
    console.log(`[EventsDumper] Generated ${dumpResult.eventClasses.length} wrapper classes and ${new Set(dumpResult.registryEntries.map(e => e.eventName)).size} unique events.`);
    console.log(`[EventsDumper] Saved to: ${outputPath}`);
}

runDumper();
