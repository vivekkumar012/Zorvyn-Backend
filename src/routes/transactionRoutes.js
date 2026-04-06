import { Router } from "express";
import { body } from "express-validator";
import {
    getAllTransactions,
    getTransactionById,
    createTransaction,
    updateTransaction,
    deleteTransaction,
} from "../controllers/transactionController.js";
import { protect, authorize } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { CATEGORIES } from "../models/Transaction.js";

const router = Router();

const transactionRules = [
    body("amount").isFloat({ gt: 0 }).withMessage("Amount must be a positive number"),
    body("type").isIn(["income", "expense"]).withMessage("Type must be income or expense"),
    body("category").isIn(CATEGORIES).withMessage("Invalid category"),
    body("date").optional().isISO8601().withMessage("Date must be a valid ISO 8601 date"),
    body("notes").optional().isLength({ max: 500 }).withMessage("Notes cannot exceed 500 characters"),
];

router.use(protect);

router.get("/", authorize("viewer", "analyst", "admin"), getAllTransactions);
router.get("/:id", authorize("viewer", "analyst", "admin"), getTransactionById);
router.post("/", authorize("analyst", "admin"), transactionRules, validate, createTransaction);
router.put("/:id", authorize("analyst", "admin"), transactionRules, validate, updateTransaction);
router.delete("/:id", authorize("admin"), deleteTransaction);

export default router;