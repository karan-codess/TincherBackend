import mongoose from "mongoose";
const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orderId: {
      type: String,
      required: true,
    },
    paymentId: {
      type: String,
    },
    status: {
      type: String,
      required: true,
    },

    currency: {
      type: String,
      required: true,
      default: "INR",
    },

    amount: {
      type: Number,
      required: true,
    },

    receipt: {
      type: String,
      required: true,
    },
    notes: {
      fName: {
        type: String,
      },
      lName: {
        type: String,
      },
      membershipType: {
        type: String,
      },
    },

    // notes: {
    //   type: Map,
    //   of: String,
    //   default: {},
    // },
  },
  { timestamps: true },
);

export const Payment = mongoose.model("Payment", paymentSchema);
