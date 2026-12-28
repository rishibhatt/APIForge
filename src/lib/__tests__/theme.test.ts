import assert from "node:assert/strict";
import { test } from "node:test";
import { readTheme, saveTheme, themeScope } from "../theme";

test("the workspace and Roast start dark, the other pages light", () => {
  const start = (path: string, open = false) => readTheme(themeScope(path, open));
  assert.equal(start("/"), "light");
  assert.equal(start("/", true), "dark");
  for (const path of ["/roast-my-api", "/roast/abc", "/analysis/1", "/auto-fix/1"]) assert.equal(start(path), "dark", path);
  // An open workspace does not follow the visitor to a guide.
  assert.equal(start("/guides/roasting", true), "light");
});

test("a choice stays on its own side", () => {
  saveTheme("app", "light");
  assert.equal(readTheme("app"), "light");
  assert.equal(readTheme("site"), "light");
  saveTheme("site", "dark");
  assert.equal(readTheme("app"), "light");
  assert.equal(readTheme("site"), "dark");
  // The home page is always light, whatever the guides use.
  assert.equal(readTheme(themeScope("/", false)), "light");
});
