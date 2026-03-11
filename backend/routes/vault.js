const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const db = require("../config/database");

const JWT_SECRET = process.env.JWT_SECRET;

/*
================================
JWT Authentication Middleware
================================
*/
function authenticateToken(req, res, next) {

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Authentication token missing"
    });
  }

  const token = authHeader.split(" ")[1];

  try {

    const decoded = jwt.verify(token, JWT_SECRET);

    req.user = decoded;

    next();

  } catch (error) {

    return res.status(403).json({
      error: "Invalid or expired token"
    });

  }
}

/*
================================
GET USER VAULT
================================
*/
router.get("/", authenticateToken, async (req, res) => {

  try {

    const userId = req.user.userId;

    const result = await db.query(
      "SELECT encrypted_data FROM vaults WHERE user_id = $1",
      [userId]
    );

    if (result.rows.length === 0) {

      return res.json({
        encryptedData: ""
      });

    }

    res.json({
      encryptedData: result.rows[0].encrypted_data || ""
    });

  } catch (error) {

    console.error("Vault fetch error:", error);

    res.status(500).json({
      error: "Failed to fetch vault"
    });

  }

});

/*
================================
SAVE USER VAULT
================================
*/
router.post("/", authenticateToken, async (req, res) => {

  try {

    const userId = req.user.userId;
    const { encryptedData } = req.body;

    if (!encryptedData) {

      return res.status(400).json({
        error: "Encrypted vault data required"
      });

    }

    // UPSERT vault
    await db.query(
      `
      INSERT INTO vaults (user_id, encrypted_data, last_modified)
      VALUES ($1, $2, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET
        encrypted_data = EXCLUDED.encrypted_data,
        last_modified = NOW()
      `,
      [userId, encryptedData]
    );

    res.json({
      message: "Vault saved successfully"
    });

  } catch (error) {

    console.error("Vault save error:", error);

    res.status(500).json({
      error: "Failed to save vault"
    });

  }

});

module.exports = router;