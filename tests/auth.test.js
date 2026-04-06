import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";

beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/finance_test");
    await User.deleteMany({});
});

afterAll(async () => {
    await User.deleteMany({});
    await mongoose.connection.close();
});

const testUser = {
    name: "Test Admin",
    email: "admin@example.com",
    password: "password123",
    role: "admin",
};

describe("POST /api/auth/register", () => {
    it("should register a new user and return a token", async () => {
        const res = await request(app).post("/api/auth/register").send(testUser);
        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.password).toBeUndefined();
    });

    it("should return 409 if email already exists", async () => {
        const res = await request(app).post("/api/auth/register").send(testUser);
        expect(res.statusCode).toBe(409);
    });

    it("should return 422 for missing or invalid fields", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({ email: "not-an-email", password: "123" });
        expect(res.statusCode).toBe(422);
        expect(res.body.errors).toBeDefined();
    });
});

describe("POST /api/auth/login", () => {
    it("should login successfully and return a token", async () => {
        const res = await request(app)
            .post("/api/auth/login")
            .send({ email: testUser.email, password: testUser.password });
        expect(res.statusCode).toBe(200);
        expect(res.body.token).toBeDefined();
    });

    it("should return 401 for wrong password", async () => {
        const res = await request(app)
            .post("/api/auth/login")
            .send({ email: testUser.email, password: "wrongpassword" });
        expect(res.statusCode).toBe(401);
    });
});

describe("GET /api/auth/me", () => {
    let token;

    beforeAll(async () => {
        const res = await request(app)
            .post("/api/auth/login")
            .send({ email: testUser.email, password: testUser.password });
        token = res.body.token;
    });

    it("should return the current user with a valid token", async () => {
        const res = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${token}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.user.email).toBe(testUser.email);
    });

    it("should return 401 with no token", async () => {
        const res = await request(app).get("/api/auth/me");
        expect(res.statusCode).toBe(401);
    });

    it("should return 401 with a malformed token", async () => {
        const res = await request(app)
            .get("/api/auth/me")
            .set("Authorization", "Bearer invalidtoken");
        expect(res.statusCode).toBe(401);
    });
});