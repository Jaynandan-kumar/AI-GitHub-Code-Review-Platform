import dotenv from "dotenv";
dotenv.config();

import { createServer } from "http";
import app from "./app";
import { initSocket } from "./config/socket";

const PORT = process.env.PORT || 5000;

app.get("/", (_, res) => {
  res.json({
    success: true,
    message: "Backend Running 🚀",
  });
});

// Wrap Express app with HTTP Server
const server = createServer(app);

// Initialize Socket.IO
initSocket(server);

server.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});
