import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

import { writeIcon } from "../../src/utils/writer.js";

type Props = Record<string, string | number>;
type IconComponent = (props: Props) => { tag: string; props: Props };

async function generatedComponent(t: TestContext, svg: string, slug: string, variant?: string) {
  const dir = await mkdtemp(join(tmpdir(), "thesvg-jsx-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { filePath } = await writeIcon(svg, { dir, format: "jsx", slug, variant });
  const source = await readFile(filePath, "utf8");
  const { outputText, diagnostics } = ts.transpileModule(source, {
    fileName: filePath,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, jsxFactory: "h" },
    reportDiagnostics: true,
  });
  assert.deepEqual(diagnostics?.map((diagnostic) => diagnostic.messageText), []);

  const exports: Record<string, IconComponent> = {};
  runInNewContext(outputText, { exports, h: (tag: string, props: Props) => ({ tag, props }) });
  return exports;
}

test("JSX exports a valid, usable React component for a numeric brand slug", async (t) => {
  const component = await generatedComponent(t, '<svg viewBox="0 0 24 24"/>', "01dotai");
  assert.equal(component.default({}).tag, "svg");
});

test("JSX passes custom props to the SVG and keeps existing named exports", async (t) => {
  const component = await generatedComponent(t, '<svg viewBox="0 0 24 24" width="24" aria-label="A > B"/>', "github", "wordmarkDark");
  assert.equal(component.default, component.GithubWordmarkDarkIcon);
  const { tag, props } = component.default({ width: 48, className: "logo", "aria-hidden": "true" });
  assert.equal(tag, "svg");
  assert.equal(props.viewBox, "0 0 24 24");
  assert.equal(props["aria-label"], "A > B");
  assert.equal(props.width, 48);
  assert.equal(props.className, "logo");
  assert.equal(props["aria-hidden"], "true");
});

test("JSX passes props to the root of a normal svg and keeps its children", async (t) => {
  const component = await generatedComponent(t, '<svg viewBox="0 0 24 24"><path d="M0 0h2v2H0Z"/></svg>', "github");
  const { tag, props } = component.default({ className: "logo" });
  assert.equal(tag, "svg");
  assert.equal(props.className, "logo");
  assert.equal(props.viewBox, "0 0 24 24");
});
