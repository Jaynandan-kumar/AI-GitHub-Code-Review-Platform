import dotenv from "dotenv";
dotenv.config();

import app from "./app";

const PORT = process.env.PORT || 5000;

app.get("/", (_, res) => {
    res.json({
        success: true,
        message: "Backend Running 🚀"
    });
});

app.listen(PORT, () => {
    console.log(`Server running on ${PORT}`);
});
