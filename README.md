<div align="center">
  <img src="./assets/banner.png" alt="astro" width="480" />
</div>

# @astro-mc/events-dumper

TypeScript AST event wrapper and enum generator for **Minecraft Bedrock Script API** (`@minecraft/server`).

---

- [Usage](#usage)
- [Output](#output)

## Usage

Run directly inside your behavior pack directory where `@minecraft/server` is installed:

```bash
npx @astro-mc/events-dumper
```

By default, the output is written to `./src/modular-system/events/generated-events.ts`. You can pass a custom output path as an argument:

```bash
npx @astro-mc/events-dumper ./src/events/generated.ts
```

Or add it as a script in your `package.json`:

```json
{
  "scripts": {
    "dump:events": "mc-events-dumper ./src/events/generated.ts"
  }
}
```

## Output

Generates `MCEvents` enum and typed wrapper classes with resolved inheritance (`BlockEvent`, `EntityEvent`, `ItemEvent`, etc.):

```typescript
export class CustomPlayerBreakBlockBeforeEvent {
    constructor(public readonly original: mc.PlayerBreakBlockBeforeEvent) {}

    public getBlock(): mc.Block {
        return this.original.block;
    }

    public getPlayer(): mc.Player {
        return this.original.player;
    }

    public getCancel(): boolean {
        return this.original.cancel;
    }

    public setCancel(value: boolean): void {
        this.original.cancel = value;
    }
}
```