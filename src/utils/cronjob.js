import cron from "node-cron";
import { Connection } from "../models/connectionRequest.js";
import { endOfDay, startOfDay, subDays } from "date-fns";
import { sendEmail } from "./sendEmail.js";
import { User } from "../models/user.js";

cron.schedule("0 8 * * *", async () => {
  try {
    const yesterday = subDays(new Date(), 1);
    const yesterStart = startOfDay(yesterday);
    const yesterEnd = endOfDay(yesterday);

    // const yesterday = new Date();
    // yesterday.setDate(yesterday.getDate() - 1);
    // const yesterStart = new Date(yesterday);
    // yesterStart.setHours(0, 0, 0, 0);
    // const yesterEnd = new Date(yesterday);
    // yesterEnd.setHours(23, 59, 59, 999);

    const pendingRequest = await Connection.find({
      status: "interested",
      createdAt: {
        $gte: yesterStart,
        $lte: yesterEnd,
      },
    }).populate("fromUserId toUserId");
    // console.log(pendingRequest)

    // const toEmail = [...new Set(pendingRequest.map((i) => i.toUserId.email))];
    const userRequests = {};
    pendingRequest.forEach((i) => {
      const email = i.toUserId.email;
      if (!userRequests[email]) {
        userRequests[email] = [];
      }
      userRequests[email].push(i.fromUserId);
    });
    // console.log(userRequests)
    for (const email in userRequests) {
      const users = userRequests[email];
      const name = users.map((i) => `<li>${i.fName} ${i.lName}</li>`).join("");

      const res=await sendEmail({
        to: email,
        subject: "Pending Requests on Tincher",
        text: "You have pending connection requests.",
        html: `
      <h2>You have pending requests!</h2>
      <ul>${name}</ul>
      <a href="https://your-frontend-url.com/requests"
         style="
             display: inline-block;
             background-color: #1d4ed8;
             color: white;
             padding: 12px 20px;
             text-decoration: none;
             border-radius: 6px;
           ">
           Login to Tincher
      </a>`,
      });
    //   console.log(res)
    }

    // for (const email of toEmail) {
    //   const res = await sendEmail({
    //     to: email,
    //     subject: "Pending Request on Tincher",
    //     text: `There are so many pending request.Please login to Tincher.com and accept or reject the requests.`,
    //     html: `<h2>So many pending request!..</h2><p>There are some pending connection requests waiting for your response.</p>
    //     <a
    //       href="https://your-frontend-url.com/requests"
    //       style="
    //         display: inline-block;
    //         background-color: #1d4ed8;
    //         color: white;
    //         padding: 12px 20px;
    //         text-decoration: none;
    //         border-radius: 6px;
    //       "
    //     >
    //       Login to Tincher
    //     </a>`,
    //   });
    //   //   console.log(res)
    // }
  } catch (error) {
    console.log("Cron Error:", error);
  }
});



cron.schedule("*/10 * * * *",async()=>{
  try {
    const result=await User.updateMany({
      forgetPasswordOTPExpires:{
        $lte:new Date()
      }
    },{
          $unset: {
            forgetPasswordOTP: 1,
            forgetPasswordOTPExpires: 1,
          },
        })
  } catch (error) {
    console.error("OTP Cleanup Error:", error);
  }
})
