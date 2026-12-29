import express from "express";
import authentication from "../middle/authe.js";
const paymentRouter = express.Router();
import razorpayInstance from "../utils/razorpay.js";
import { Payment } from "../models/paymentModel.js";
import { membership } from "../utils/constants.js";
import crypto from "node:crypto";
import { validateWebhookSignature } from "razorpay/dist/utils/razorpay-utils.js";
import { User } from "../models/user.js";
import { addMonths } from "date-fns";

paymentRouter.post("/create", authentication, async (req, res) => {
  try {
    const { fName, lName, email } = req.user;
    const { type } = req.body;
    const plan = membership[type];
    if (!plan) {
      return res.status(400).json({
        message: "Invalid membership plan",
      });
    }

    const order = await razorpayInstance.orders.create({
      //   amount: membership[type] * 100,
      amount: plan.amount * 100,
      currency: "INR",
      receipt: crypto.randomUUID(),
      notes: {
        fName,
        lName,
        membershipType: type,
      },
    });

    // console.log(order);
    // console.log("Order Notes:", order.notes);
    const { id, status, amount, currency, receipt, notes } = order;
    const payment = new Payment({
      userId: req.user._id,
      orderId: id,
      status: status,
      amount: amount,
      currency: currency,
      receipt: receipt,
      notes: notes,
    });
    const savePaymentInfo = await payment.save();
    res.status(201).json({
      message: "Order created Successfully",
      data: savePaymentInfo,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

paymentRouter.post("/webhook", async (req, res) => {
  try {
    const webhookSignature = req.get("x-razorpay-signature");

    const isValid = validateWebhookSignature(
      JSON.stringify(req.body),
      webhookSignature,
      process.env.RAZORPAY_WEBHOOK_SECRET,
    );

    if (!isValid) {
      return res.status(400).json({
        message: "Webhook signature is invalid",
      });
    }
    const paymentDetails = req.body.payload.payment.entity;
    const payment = await Payment.findOne({ orderId: paymentDetails.order_id });
    if (!payment) {
      return res.status(404).json({
        message: "Payment record not found",
      });
    }
    // payment.status = paymentDetails.status;
    // await payment.save();

    if (req.body.event === "payment.captured") {
      if (payment.status === "captured") {
        return res.status(200).json({
          message: "Payment already processed",
        });
      }
      if (
        payment.amount !== paymentDetails.amount ||
        payment.currency !== paymentDetails.currency
      ) {
        return res.status(400).json({
          message: "Payment amount mismatch",
        });
      }
      const planType = payment.notes.membershipType;
      const selectedPlan = membership[planType];
      if (!selectedPlan) {
        return res.status(400).json({
          message: "Invalid membership plan",
        });
      }
      const user = await User.findById(payment.userId);
      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }
      const now = new Date();
      const currentExpiry = user.membership?.expiresAt;

      const startedAt =
        currentExpiry && currentExpiry > now ? currentExpiry : now;

      const expiresAt = addMonths(startedAt, selectedPlan.durationMonths);
      payment.status = "captured";
      payment.paymentId = paymentDetails.id;

      await payment.save();
      user.membership = {
        plan: planType,
        startedAt,
        expiresAt,
      };

      await user.save();
    } else if (req.body.event === "payment.failed") {
      if (payment.status !== "captured") {
        payment.status = "failed";
        payment.paymentId = paymentDetails.id;

        await payment.save();
      }
    }
    return res.status(200).json({
      message: "Webhook processed successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
});

paymentRouter.get("/verify",authentication,async(req,res)=>{
    try {
        const user=req.user;
        if(user.membership){
            return res.json({message:"Subscribed"})
        }
        return res.json({message:"Not Subscribed"})
    } catch (error) {
        
    }
})

export default paymentRouter;
