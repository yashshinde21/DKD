
import express from "express";

import {
  getFruits,
  addFruit,
  updateFruit,
  deleteFruit,
  toggleFruitAvailability,
  deleteAllFruits,
} from "../controllers/fruitController.js";

import { authenticateAdmin } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.get("/", authenticateAdmin, getFruits);

router.post("/", authenticateAdmin, addFruit);

router.put("/:id", authenticateAdmin, updateFruit);

// Delete all fruits
router.delete("/delete-all", authenticateAdmin, deleteAllFruits);

// Delete single fruit
router.delete("/:id", authenticateAdmin, deleteFruit);

router.patch("/:id/availability", authenticateAdmin, toggleFruitAvailability);

export default router;
