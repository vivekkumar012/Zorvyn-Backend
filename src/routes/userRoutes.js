import { Router } from "express";
import { body } from "express-validator";
import { getAllUsers, getUserById, updateUser, deleteUser } from "../controllers/userController.js";
import { protect, authorize } from "../middleware/auth.js";
import validate from "../middleware/validate.js";

const router = Router();

const updateRules = [
    body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
    body("role").optional().isIn(["viewer", "analyst", "admin"]).withMessage("Invalid role"),
    body("isActive").optional().isBoolean().withMessage("isActive must be a boolean"),
];

router.use(protect, authorize("admin"));

router.get("/", getAllUsers);
router.get("/:id", getUserById);
router.put("/:id", updateRules, validate, updateUser);
router.delete("/:id", deleteUser);

export default router;