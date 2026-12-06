import { test } from "node:test";
import assert from "node:assert/strict";

import {
    registerSchema,
    loginSchema
} from "../src/validators/auth.validator.js";

const validUser = {
    handle: "coder01",
    email: "coder@example.com",
    password: "MyArenaPassword123"
};

test("Registration accepts valid input", () => {
    const result = registerSchema.safeParse(validUser);

    assert.equal(result.success, true);
});

test("Registration normalizes handle and email", () => {
    const result = registerSchema.parse({
        ...validUser,
        handle: "  Coder01  ",
        email: "  Coder@Example.COM  "
    });

    assert.equal(result.handle, "coder01");
    assert.equal(result.email, "coder@example.com");
});

test("Registration rejects invalid email", () => {
    const result = registerSchema.safeParse({
        ...validUser,
        email: "invalid-email"
    });

    assert.equal(result.success, false);
});

test("Registration rejects invalid handle", () => {
    const result = registerSchema.safeParse({
        ...validUser,
        handle: "coder@01"
    });

    assert.equal(result.success, false);
});

test("Registration rejects short passwords", () => {
    const result = registerSchema.safeParse({
        ...validUser,
        password: "abc"
    });

    assert.equal(result.success, false);
});

test("Registration rejects unauthorized role field", () => {
    const result = registerSchema.safeParse({
        ...validUser,
        role: "admin"
    });

    assert.equal(result.success, false);
});

test("Registration preserves password whitespace", () => {
    const password = "  MyArenaPassword123  ";

    const result = registerSchema.parse({
        ...validUser,
        password
    });

    assert.equal(result.password, password);
});

test("Login accepts valid credentials", () => {
    const result = loginSchema.safeParse({
        email: validUser.email,
        password: validUser.password
    });

    assert.equal(result.success, true);
});

test("Login rejects empty password", () => {
    const result = loginSchema.safeParse({
        email: validUser.email,
        password: ""
    });

    assert.equal(result.success, false);
});