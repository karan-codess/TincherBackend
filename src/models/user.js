import mongoose from "mongoose";
import validator from "validator";

const userSchema = mongoose.Schema(
  {
    fName: {
      type: String,
      required: true,
      minLength: 2,
      maxLength: 20,
    },
    lName: {
      type: String,
      required: true,
      minLength: 2,
      maxLength: 20,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowerCase: true,
      validate(value) {
        if (!validator.isEmail(value)) {
          throw new Error("email is not on format :" + value);
        }
      },
    },
    password: {
      type: String,
      required: true,
      minLength: 8,
      validate(value) {
        if (!validator.isStrongPassword(value)) {
          throw new Error("password is not strong :" + value);
        }
      },
    },
    age: {
      type: Number,
      min: 18,
      // required: true,
    },
    gender: {
      type: String,
      validate(value) {
        if (!["male", "female", "others"].includes(value)) {
          throw new Error("gender is not defined");
        }
      },
      // required: true,
    },
    photoUrl: {
      type: String,
      default:
        "https://static.vecteezy.com/system/resources/thumbnails/069/293/709/small_2x/simple-avatar-design-concept-for-profile-icon-person-silhouette-on-isolated-transparent-ambience-png.png",
      validate(value) {
        if (!validator.isURL(value)) {
          throw new Error("url is not on format :" + value);
        }
      },
    },
    about: {
      type: String,
      default: "this is default by devloper",
    },
    skills: {
      type: [String],
      default: [],
    },
    openToConnect: {
      type: Boolean,
      default: true,
    },
    github: {
      type: String,
      default: "",
    },

    linkedin: {
      type: String,
      default: "",
    },

    portfolio: {
      type: String,
      default: "",
    },
    lookingFor: {
      type: [String],
      // enum: [
      //   "Project Partner",
      //   "Hackathon Teammate",
      //   "Mentor",
      //   "Learning Together",
      //   "Open Source Collaboration",
      // ],
      default: [],
    },
    role: {
      type: String,
      // enum: [
      //   "Frontend Developer",
      //   "Backend Developer",
      //   "Full Stack Developer",
      //   "Software Engineer",
      //   "UI/UX Designer",
      //   "Other",
      // ],
      default: "",
    },
    experience: {
      type: String,
      enum: [
        "Fresher",
        "Less than 1 year",
        "1-2 years",
        "2-5 years",
        "5+ years",
      ],
      default: "Fresher",
    },

    location: {
      city: {
        type: String,
        default: "",
      },
      country: {
        type: String,
        default: "India",
      },
    },
    forgetPasswordOTP: {
      type: String,
      default: undefined,
    },
    forgetPasswordOTPExpires: {
      type: Date,
      default: undefined,
    },
    membership: {
      plan: {
        type: String,
        enum: ["silver", "gold", "platinum"],
        default: null,
      },
      startedAt: {
        type: Date,
        default: null,
      },
      expiresAt: {
        type: Date,
        default: null,
      },
    },
  },
  { timestamps: true },
);

export const User = mongoose.model("User", userSchema);
