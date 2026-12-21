import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as core from "../src/core.js";

/** Every module the entry loads at runtime, following value imports only. */
function importsOf(file: string, seen = new Set<string>()): Set<string> {
    const source = readFileSync(file, "utf8");
    for (const [, target] of source.matchAll(/^(?:import|export)\s+(?!type\b)[^;]*?from\s+"([^"]+)"/gm)) {
        if (!target.startsWith(".")) {
            seen.add(target);
            continue;
        }
        const base = resolve(dirname(file), target.replace(/\.js$/, ""));
        const found = [`${base}.tsx`, `${base}.ts`].find(candidate => {
            try {
                readFileSync(candidate);
                return true;
            } catch {
                return false;
            }
        });
        if (found !== undefined && !seen.has(found)) {
            seen.add(found);
            importsOf(found, seen);
        }
    }
    return seen;
}

describe("core entry", () => {
    it("exports the editor and the plain renderers", () => {
        expect(core.DataEditorCore).toBeDefined();
        expect(core.textCellRenderer.kind).toBe(core.GridCellKind.Text);
    });

    it("does not load the markdown or carousel packages", () => {
        const loaded = importsOf(resolve(process.cwd(), "src/core.ts"));
        expect(loaded.size).toBeGreaterThan(20);
        expect(loaded.has("marked")).toBe(false);
        expect(loaded.has("react-responsive-carousel")).toBe(false);
    });
});
