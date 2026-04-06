import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Transaction from "../src/models/Transaction.js";

let viewerToken;
let adminToken;

beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/finance_test");
    await User.deleteMany({});
    await Transaction.deleteMany({});

    const register = async (data) => {
        await request(app).post("/api/auth/register").send(data);
        const res = await request(app)
            .post("/api/auth/login")
            .send({ email: data.email, password: data.password });
        return res.body.token;
    };

    adminToken = await register({ name: "Admin", email: "admin@d.com", password: "pass123", role: "admin" });
    viewerToken = await register({ name: "Viewer", email: "viewer@d.com", password: "pass123", role: "viewer" });

    await request(app)
        .post("/api/transactions")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ amount: 10000, type: "income", category: "salary", date: "2024-03-01" });

    await request(app)
        .post("/api/transactions")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ amount: 2000, type: "expense", category: "rent", date: "2024-03-05" });

    await request(app)
        .post("/api/transactions")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ amount: 500, type: "expense", category: "food", date: "2024-03-10" });
});

afterAll(async () => {
    await User.deleteMany({});
    await Transaction.deleteMany({});
    await mongoose.connection.close();
});

describe("GET /api/dashboard/summary", () => {
    it("should return total income, expenses and net balance", async () => {
        const res = await request(app)
            .get("/api/dashboard/summary")
            .set("Authorization", `Bearer ${viewerToken}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.summary.totalIncome).toBe(10000);
        expect(res.body.summary.totalExpenses).toBe(2500);
        expect(res.body.summary.netBalance).toBe(7500);
    });
});

describe("GET /api/dashboard/categories", () => {
    it("should return category breakdown grouped by type", async () => {
        const res = await request(app)
            .get("/api/dashboard/categories")
            .set("Authorization", `Bearer ${viewerToken}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body.breakdown)).toBe(true);
    });

    it("should filter by type when query param is passed", async () => {
        const res = await request(app)
            .get("/api/dashboard/categories?type=expense")
            .set("Authorization", `Bearer ${viewerToken}`);
        expect(res.statusCode).toBe(200);
        res.body.breakdown.forEach((group) => {
            expect(group._id).toBe("expense");
        });
    });
});

describe("GET /api/dashboard/trends/monthly", () => {
    it("should return 12 months of trend data", async () => {
        const res = await request(app)
            .get("/api/dashboard/trends/monthly?year=2024")
            .set("Authorization", `Bearer ${viewerToken}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.trends).toHaveLength(12);
        expect(res.body.year).toBe(2024);
    });
});

describe("GET /api/dashboard/recent", () => {
    it("should return recent transactions", async () => {
        const res = await request(app)
            .get("/api/dashboard/recent?limit=5")
            .set("Authorization", `Bearer ${viewerToken}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body.transactions)).toBe(true);
        expect(res.body.transactions.length).toBeLessThanOrEqual(5);
    });
});

describe("GET /api/dashboard/trends/weekly", () => {
    it("should return weekly trend data", async () => {
        const res = await request(app)
            .get("/api/dashboard/trends/weekly?weeks=4")
            .set("Authorization", `Bearer ${viewerToken}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body.trends)).toBe(true);
    });
});