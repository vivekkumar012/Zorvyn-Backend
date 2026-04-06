import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Transaction from "../src/models/Transaction.js";

let adminToken;
let analystToken;
let viewerToken;
let createdTransactionId;

const registerAndLogin = async (userData) => {
    await request(app).post("/api/auth/register").send(userData);
    const res = await request(app)
        .post("/api/auth/login")
        .send({ email: userData.email, password: userData.password });
    return res.body.token;
};

beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/finance_test");
    await User.deleteMany({});
    await Transaction.deleteMany({});

    adminToken = await registerAndLogin({ name: "Admin", email: "admin@t.com", password: "pass123", role: "admin" });
    analystToken = await registerAndLogin({ name: "Analyst", email: "analyst@t.com", password: "pass123", role: "analyst" });
    viewerToken = await registerAndLogin({ name: "Viewer", email: "viewer@t.com", password: "pass123", role: "viewer" });
});

afterAll(async () => {
    await User.deleteMany({});
    await Transaction.deleteMany({});
    await mongoose.connection.close();
});

describe("POST /api/transactions", () => {
    const payload = { amount: 5000, type: "income", category: "salary", date: "2024-06-15", notes: "June salary" };

    it("should allow admin to create a transaction", async () => {
        const res = await request(app)
            .post("/api/transactions")
            .set("Authorization", `Bearer ${adminToken}`)
            .send(payload);
        expect(res.statusCode).toBe(201);
        expect(res.body.transaction.amount).toBe(5000);
        createdTransactionId = res.body.transaction._id;
    });

    it("should allow analyst to create a transaction", async () => {
        const res = await request(app)
            .post("/api/transactions")
            .set("Authorization", `Bearer ${analystToken}`)
            .send({ amount: 200, type: "expense", category: "food" });
        expect(res.statusCode).toBe(201);
    });

    it("should deny viewer from creating a transaction", async () => {
        const res = await request(app)
            .post("/api/transactions")
            .set("Authorization", `Bearer ${viewerToken}`)
            .send(payload);
        expect(res.statusCode).toBe(403);
    });

    it("should return 422 for invalid data", async () => {
        const res = await request(app)
            .post("/api/transactions")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ amount: -100, type: "invalid" });
        expect(res.statusCode).toBe(422);
    });
});

describe("GET /api/transactions", () => {
    it("should return paginated transactions for any authenticated role", async () => {
        const res = await request(app)
            .get("/api/transactions?page=1&limit=5")
            .set("Authorization", `Bearer ${viewerToken}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.data).toBeDefined();
        expect(res.body.pagination).toBeDefined();
        expect(res.body.pagination.page).toBe(1);
        expect(res.body.pagination.limit).toBe(5);
    });

    it("should support filtering by type and category", async () => {
        const res = await request(app)
            .get("/api/transactions?type=income&category=salary")
            .set("Authorization", `Bearer ${viewerToken}`);
        expect(res.statusCode).toBe(200);
        res.body.data.forEach((t) => {
            expect(t.type).toBe("income");
            expect(t.category).toBe("salary");
        });
    });

    it("should support keyword search", async () => {
        const res = await request(app)
            .get("/api/transactions?search=salary")
            .set("Authorization", `Bearer ${viewerToken}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.data.length).toBeGreaterThan(0);
    });

    it("should return 401 with no token", async () => {
        const res = await request(app).get("/api/transactions");
        expect(res.statusCode).toBe(401);
    });
});

describe("PUT /api/transactions/:id", () => {
    it("should allow analyst to update a transaction", async () => {
        const res = await request(app)
            .put(`/api/transactions/${createdTransactionId}`)
            .set("Authorization", `Bearer ${analystToken}`)
            .send({ amount: 6000, type: "income", category: "salary" });
        expect(res.statusCode).toBe(200);
        expect(res.body.transaction.amount).toBe(6000);
    });

    it("should deny viewer from updating a transaction", async () => {
        const res = await request(app)
            .put(`/api/transactions/${createdTransactionId}`)
            .set("Authorization", `Bearer ${viewerToken}`)
            .send({ amount: 100, type: "expense", category: "food" });
        expect(res.statusCode).toBe(403);
    });
});

describe("DELETE /api/transactions/:id", () => {
    it("should deny analyst from deleting a transaction", async () => {
        const res = await request(app)
            .delete(`/api/transactions/${createdTransactionId}`)
            .set("Authorization", `Bearer ${analystToken}`);
        expect(res.statusCode).toBe(403);
    });

    it("should allow admin to soft-delete a transaction", async () => {
        const res = await request(app)
            .delete(`/api/transactions/${createdTransactionId}`)
            .set("Authorization", `Bearer ${adminToken}`);
        expect(res.statusCode).toBe(200);
    });

    it("should not find the deleted transaction in listings", async () => {
        const res = await request(app)
            .get(`/api/transactions/${createdTransactionId}`)
            .set("Authorization", `Bearer ${viewerToken}`);
        expect(res.statusCode).toBe(404);
    });
});