import * as ts from "typescript";
import { DumpResult, EventField, EventRegistryEntry, ParsedClass } from "../types/dumper.types";
import { TypeResolver } from "./type-resolver";

const REGISTRY_CLASSES: Record<string, { source: "world" | "system"; timing: "before" | "after" }> = {
    WorldBeforeEvents: { source: "world", timing: "before" },
    WorldAfterEvents: { source: "world", timing: "after" },
    SystemBeforeEvents: { source: "system", timing: "before" },
    SystemAfterEvents: { source: "system", timing: "after" }
};

export class DtsParser {
    private classMap: Map<string, ParsedClass> = new Map();
    private registryEntries: EventRegistryEntry[] = [];

    public parse(dtsContent: string): DumpResult {
        this.classMap.clear();
        this.registryEntries = [];

        const sourceFile = ts.createSourceFile(
            "minecraft-server.d.ts",
            dtsContent,
            ts.ScriptTarget.Latest,
            true
        );

        sourceFile.forEachChild((node) => {
            if (!ts.isClassDeclaration(node) || !node.name) return;

            const className = node.name.text;
            const registryMeta = REGISTRY_CLASSES[className];

            if (registryMeta) {
                this.extractRegistryEntries(node, sourceFile, registryMeta.source, registryMeta.timing);
                return;
            }

            const parentName = this.extractParentClassName(node, sourceFile);
            const fields = this.extractClassFields(node, sourceFile);

            this.classMap.set(className, {
                name: className,
                parentName,
                fields
            });
        });

        const resolvedEventClasses = this.buildResolvedEventClasses();

        return {
            eventClasses: resolvedEventClasses,
            registryEntries: this.registryEntries
        };
    }

    private extractParentClassName(node: ts.ClassDeclaration, sf: ts.SourceFile): string | undefined {
        if (!node.heritageClauses) return undefined;

        for (const clause of node.heritageClauses) {
            if (clause.token === ts.SyntaxKind.ExtendsKeyword && clause.types.length > 0) {
                return clause.types[0].expression.getText(sf);
            }
        }

        return undefined;
    }

    private extractClassFields(node: ts.ClassDeclaration, sf: ts.SourceFile): EventField[] {
        const fields: EventField[] = [];

        for (const member of node.members) {
            if (!ts.isPropertyDeclaration(member) || !member.name || !member.type) continue;

            const name = member.name.getText(sf);
            const rawType = member.type.getText(sf);
            const isOptional = Boolean(member.questionToken);
            const isReadonly = Boolean(
                member.modifiers?.some((mod) => mod.kind === ts.SyntaxKind.ReadonlyKeyword)
            );

            fields.push({
                name,
                type: TypeResolver.resolveType(rawType),
                isOptional,
                isReadonly
            });
        }

        return fields;
    }

    private extractRegistryEntries(
        node: ts.ClassDeclaration,
        sf: ts.SourceFile,
        source: "world" | "system",
        timing: "before" | "after"
    ): void {
        for (const member of node.members) {
            if (!ts.isPropertyDeclaration(member) || !member.name || !member.type) continue;

            const eventName = member.name.getText(sf);
            const rawType = member.type.getText(sf);
            const signalMatch = rawType.match(/^(\w+)Signal$/);

            if (!signalMatch) continue;

            this.registryEntries.push({
                eventName,
                eventClassName: signalMatch[1],
                source,
                timing
            });
        }
    }

    private buildResolvedEventClasses(): ParsedClass[] {
        const targetClassNames = new Set<string>(
            this.registryEntries.map((entry) => entry.eventClassName)
        );

        for (const className of this.classMap.keys()) {
            if (className.endsWith("Event") && !className.endsWith("Signal")) {
                targetClassNames.add(className);
            }
        }

        const result: ParsedClass[] = [];

        for (const className of Array.from(targetClassNames).sort()) {
            const parsed = this.classMap.get(className);
            if (!parsed) continue;

            const mergedFields = this.collectInheritedFields(className);
            result.push({
                name: parsed.name,
                parentName: parsed.parentName,
                fields: mergedFields
            });
        }

        return result;
    }

    private collectInheritedFields(className: string, seen: Set<string> = new Set()): EventField[] {
        const current = this.classMap.get(className);
        if (!current) return [];

        const parentFields = current.parentName
            ? this.collectInheritedFields(current.parentName, seen)
            : [];

        const ownFields: EventField[] = [];
        for (const field of current.fields) {
            if (seen.has(field.name)) continue;
            seen.add(field.name);
            ownFields.push(field);
        }

        return [...parentFields, ...ownFields];
    }
}
