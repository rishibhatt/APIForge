import assert from "node:assert/strict";
import test from "node:test";
import { generateFixes } from "../fixEngine";

const fix = (method: string, path: string) => generateFixes([{ method, path }])[0]!.fixed;

test("a path that already ends in a parameter keeps it and gains no second id", () => {
  assert.equal(fix("PUT", "/user/{username}"), "/users/{username}");
  assert.equal(fix("DELETE", "/user/{username}"), "/users/{username}");
  assert.equal(fix("GET", "/pet/{petId}"), "/pets/{petId}");
});

test("a collection update still gains an id", () => {
  assert.equal(fix("PUT", "/pet"), "/pets/{id}");
});
