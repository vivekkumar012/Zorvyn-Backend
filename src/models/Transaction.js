import mongoose from "mongoose";

const CATEGORIES = [
    "salary", "freelance", "investment",
    "food", "transport", "utilities",
    "entertainment", "healthcare", "education",
    "shopping", "rent", "other",
];

const transactionSchema = new mongoose.Schema(
    {
        amount: {
            type: Number,
            required: [true, "Amount is required"],
            min: [0.01, "Amount must be greater than 0"],
        },
        type: {
            type: String,
            enum: ["income", "expense"],
            required: [true, "Type is required"],
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            trim: true,
            enum: CATEGORIES,
        },
        date: {
            type: Date,
            required: [true, "Date is required"],
            default: Date.now,
        },
        notes: {
            type: String,
            trim: true,
            maxlength: [500, "Notes cannot exceed 500 characters"],
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        isDeleted: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

transactionSchema.index({ type: 1, category: 1, date: -1, isDeleted: 1 });

const Transaction = mongoose.model("Transaction", transactionSchema);

export { CATEGORIES };
export default Transaction;