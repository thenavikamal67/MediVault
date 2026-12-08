require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const db = require("./database/database");
const authRoutes = require("./routes/authRoutes");
const recordsRoutes = require("./routes/recordsRoutes");
const prescriptionRoutes = require("./routes/prescriptionRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const permissionRoutes = require("./routes/permissionRoutes");
const activityRoutes = require("./routes/activityRoutes");

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Test API
app.get("/api/test", (req, res) => {
    res.json({
        message: "MediVault Backend is running successfully!"
    });
});

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/records", recordsRoutes);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/permissions", permissionRoutes);
app.use("/api/activity", activityRoutes);

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log("================================");
    console.log("MEDIVAULT UPDATED SERVER STARTED");
    console.log("PORT:", PORT);
    console.log("================================");
});