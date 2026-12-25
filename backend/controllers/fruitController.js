
import { db } from "../config/firebaseAdmin.js";

// GET all fruits
export const getFruits = async (req, res) => {
  try {
    const snapshot = await db.collection("fruits").get();

    const fruits = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    res.status(200).json({
      success: true,
      fruits,
    });
  } catch (error) {
    console.error("Get Fruits Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch fruits",
    });
  }
};

// ADD new fruit
export const addFruit = async (req, res) => {
  try {
    const {
      name,
      category,
      description,
      imageUrl,
      price,
      mrp,
      unit,
      available,
      seasonal,
    } = req.body;

    if (!name || !category || price == null || mrp == null || !unit) {
      return res.status(400).json({
        success: false,
        message: "Name, category, price, MRP and unit are required",
      });
    }

    const fruitData = {
      name,
      category,
      description: description || "",
      imageUrl: imageUrl || "",
      price: Number(price),
      mrp: Number(mrp),
      unit,
      available: available ?? true,
      seasonal: seasonal ?? false,
    };

    const docRef = await db.collection("fruits").add(fruitData);

    res.status(201).json({
      success: true,
      message: "Fruit added successfully",
      fruit: {
        id: docRef.id,
        ...fruitData,
      },
    });
  } catch (error) {
    console.error("Add Fruit Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to add fruit",
    });
  }
};

// UPDATE fruit
export const updateFruit = async (req, res) => {
  try {
    const { id } = req.params;

    await db.collection("fruits").doc(id).update(req.body);

    res.status(200).json({
      success: true,
      message: "Fruit updated successfully",
    });
  } catch (error) {
    console.error("Update Fruit Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update fruit",
    });
  }
};

// DELETE single fruit
export const deleteFruit = async (req, res) => {
  try {
    const { id } = req.params;

    await db.collection("fruits").doc(id).delete();

    res.status(200).json({
      success: true,
      message: "Fruit deleted successfully",
    });
  } catch (error) {
    console.error("Delete Fruit Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete fruit",
    });
  }
};

// DELETE ALL FRUITS
export const deleteAllFruits = async (req, res) => {
  try {
    const fruitsCollection = db.collection("fruits");

    let deletedCount = 0;

    while (true) {
      const snapshot = await fruitsCollection.limit(400).get();

      if (snapshot.empty) {
        break;
      }

      const batch = db.batch();

      snapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();

      deletedCount += snapshot.size;
    }

    res.status(200).json({
      success: true,
      message: "All fruits deleted successfully",
      deletedCount,
    });
  } catch (error) {
    console.error("Delete All Fruits Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete all fruits",
    });
  }
};

// TOGGLE availability
export const toggleFruitAvailability = async (req, res) => {
  try {
    const { id } = req.params;
    const { available } = req.body;

    await db.collection("fruits").doc(id).update({
      available: Boolean(available),
    });

    res.status(200).json({
      success: true,
      message: "Fruit availability updated",
    });
  } catch (error) {
    console.error("Toggle Availability Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update availability",
    });
  }
};
