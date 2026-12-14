export interface EventField {
    name: string;
    type: string;
    isOptional: boolean;
    isReadonly: boolean;
}

export interface ParsedClass {
    name: string;
    parentName?: string;
    fields: EventField[];
}

export interface EventRegistryEntry {
    eventName: string;
    eventClassName: string;
    source: "world" | "system";
    timing: "before" | "after";
}

export interface DumpResult {
    eventClasses: ParsedClass[];
    registryEntries: EventRegistryEntry[];
}
