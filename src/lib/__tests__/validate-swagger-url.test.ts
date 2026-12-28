import assert from "node:assert/strict";
import { test } from "node:test";
import { getSpecUrlValidationError, withScheme } from "../validate-swagger-url";

test("a bare domain becomes an https link; everything else is left to validation", () => {
  assert.equal(withScheme(" petstore.swagger.io "), "https://petstore.swagger.io");
  assert.equal(withScheme("api.example.com:8443/openapi.json"), "https://api.example.com:8443/openapi.json");
  assert.equal(withScheme("http://a.dev/spec"), "http://a.dev/spec");
  for (const bad of ["", "petstore", "file:///etc/passwd", "my api.json"]) {
    assert.equal(withScheme(bad), bad);
    assert.ok(getSpecUrlValidationError(withScheme(bad)), bad);
  }
});
