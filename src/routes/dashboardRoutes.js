import { Router } from "express";
import {
    getSummary,
    getCategoryBreakdown,
    getMonthlyTrends,
    getWeeklyTrends,
    getRecentActivity,
} from "../controllers/dashboardController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.use(protect, authorize("viewer", "analyst", "admin"));

router.get("/summary", getSummary);
router.get("/categories", getCategoryBreakdown);
router.get("/trends/monthly", getMonthlyTrends);
router.get("/trends/weekly", getWeeklyTrends);
router.get("/recent", getRecentActivity);

export default router;