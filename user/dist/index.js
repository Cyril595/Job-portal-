import dotenv from "dotenv";
import express from "express";
import userRoutes from './routes/user.js';
dotenv.config();
const app = express();
app.use(express.json());
app.use("/api/user", userRoutes);
app.listen(process.env.PORT, () => {
    console.log(`user service listening on port ${process.env.PORT}`);
});
