export interface EventField {
    name: string;
    type: string;
    isOptional: boolean;
    isReadonly: boolean;
}

export interface ParsedClass {
    name: string;
    parentName?: string;
    isExported: boolean;
    fields: EventField[];
}

export interface EventRegistryEntry {
    eventName: string;
    eventClassName: string;
    source: "world";
    timing: "before" | "after";
}

export interface DumpResult {
    eventClasses: ParsedClass[];
    registryEntries: EventRegistryEntry[];
}
