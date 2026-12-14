const PRIMITIVE_TYPES = new Set([
    "string",
    "number",
    "boolean",
    "any",
    "void",
    "unknown",
    "never",
    "null",
    "undefined",
    "object",
    "bigint",
    "symbol"
]);

export class TypeResolver {
    public static resolveType(rawType: string): string {
        const cleaned = rawType.replace(/\s+/g, " ").trim();

        return cleaned.replace(/\b([A-Za-z_]\w*)\b/g, (match, identifier, offset, fullStr) => {
            if (PRIMITIVE_TYPES.has(identifier)) {
                return match;
            }

            if (offset >= 3 && fullStr.slice(offset - 3, offset) === "mc.") {
                return match;
            }

            if (offset > 0 && fullStr[offset - 1] === ".") {
                return match;
            }

            if (/^[A-Z]/.test(identifier)) {
                return `mc.${identifier}`;
            }

            return match;
        });
    }
}
