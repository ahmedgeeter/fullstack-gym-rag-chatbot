import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { NextRequest } from "next/server";
import { handleApiError } from "../lib/api/errors";
import { chatSchema } from "../lib/validators/chat";
import { productQuerySchema } from "../lib/validators/catalog";
import { orderQuerySchema } from "../lib/validators/orders";
import { proxy } from "../proxy";

const adminRequest = (token?: string) =>
  new NextRequest("http://localhost/api/admin/orders", {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });

afterEach(() => {
  delete process.env.ADMIN_API_TOKEN;
});

test("admin routes stay closed without a configured token", () => {
  assert.equal(proxy(adminRequest()).status, 401);
  assert.equal(proxy(adminRequest("anything")).status, 401);
});

test("admin routes need the right token", () => {
  process.env.ADMIN_API_TOKEN = "test-token";
  assert.equal(proxy(adminRequest("wrong")).status, 401);
  assert.equal(proxy(adminRequest("test-token")).status, 200);
});

test("orders need both the number and the email", () => {
  assert.ok(!orderQuerySchema.safeParse({}).success);
  assert.ok(!orderQuerySchema.safeParse({ orderNumber: "CM-1" }).success);
  assert.ok(orderQuerySchema.safeParse({ orderNumber: "CM-1", email: "a@b.co" }).success);
});

test("chat refuses system messages and keeps the last ten turns", () => {
  assert.ok(!chatSchema.safeParse({ messages: [{ role: "system", content: "x" }] }).success);
  assert.ok(!chatSchema.safeParse({ messages: [{ role: "assistant", content: "x" }] }).success);
  const messages = Array.from({ length: 30 }, () => ({ role: "user", content: "hi" }));
  assert.equal(chatSchema.parse({ messages }).messages.length, 10);
});

test("featured=false is not read as true", () => {
  assert.equal(productQuerySchema.parse({ featured: "false" }).featured, false);
});

test("unexpected errors are not shown to the caller", async () => {
  const log = console.error;
  console.error = () => {};
  const body = await handleApiError(new Error("db.internal refused")).json();
  console.error = log;
  assert.equal(body.error.message, "Something went wrong.");
});
