import express from "express";

import {
  getFruits,
  addFruit,
  updateFruit,
  deleteFruit,
  toggleFruitAvailability,
} from "../controllers/fruitController.js";

import { verifyAdmin } from "../middleware/adminAuthMiddleware.js";

const router = express.Router();

router.get("/", verifyAdmin, getFruits);
router.post("/", verifyAdmin, addFruit);
router.put("/:id", verifyAdmin, updateFruit);
router.delete("/:id", verifyAdmin, deleteFruit);
router.patch("/:id/availability", verifyAdmin, toggleFruitAvailability);

export default router;