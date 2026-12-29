import "dotenv/config";
import express from "express";
import authentication from "./middle/authe.js";
import connectDB from "./config/database.js";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.js";
import profileRouter from "./routes/profile.js";
import requestRouter from "./routes/request.js";
import userRouter from "./routes/user.js";
import cors from "cors"
import "./utils/cronjob.js"
import paymentRouter from "./routes/payment.js";
import http from "http"
import initialize from "./utils/socket.js";
import msgRouter from "./routes/msg.js";



const app = express();
app.use(cors({
  origin:"http://localhost:5173",
  credentials:true
}))
app.use(express.json());
app.use(cookieParser())

app.use("/auth",authRouter)
app.use("/profile",profileRouter)
app.use("/request",requestRouter)
app.use("/user",userRouter)
app.use("/payment",paymentRouter)
app.use("/msg",msgRouter)

app.use("/", (req, res) => {
  res.send("ddddddddds");
});


const server=http.createServer(app)

initialize(server);


const start = async () => {
  try {
    await connectDB();
    console.log("db connected successfully");
    server.listen(process.env.PORT, () => {
      console.log("server starts at 3000");
    });
  } catch (err) {
    console.log("Database connection failed", err);
  }
};

start();
