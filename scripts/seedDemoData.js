const { randomBytes } = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Home = require("../models/home");
const User = require("../models/user");

const DB_PATH = process.env.DB_PATH || "mongodb://localhost:27017/airbnb";
const DEMO_GUEST_EMAIL = "bookhome.demo.guest@example.test";
const DEMO_HOST_EMAIL = "bookhome.demo.host@example.test";

const dateFromToday = (days) => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};

const ensureDemoUser = async ({ firstName, lastName, email, userType }) => {
  let user = await User.findOne({ email });
  if (user) {
    if (user.userType !== userType) {
      throw new Error(`The demo email ${email} is already assigned as a ${user.userType}.`);
    }

    return { user, password: null };
  }

  const password = randomBytes(18).toString("base64url");
  const hashedPassword = await bcrypt.hash(password, 12);
  user = await User.create({
    firstName,
    lastName,
    email,
    password: hashedPassword,
    userType,
  });

  return { user, password };
};

const main = async () => {
  await mongoose.connect(DB_PATH);

  const { user: host, password: hostPassword } = await ensureDemoUser({
    firstName: "Bookhome",
    lastName: "Host",
    email: DEMO_HOST_EMAIL,
    userType: "host",
  });
  const { user: guest, password: guestPassword } = await ensureDemoUser({
    firstName: "Bookhome",
    lastName: "Guest",
    email: DEMO_GUEST_EMAIL,
    userType: "guest",
  });

  const homeDetails = [
    {
      houseName: "Demo Coastal Retreat",
      price: 4500,
      location: "Goa, India",
      rating: 4.9,
      photo: "/images/house5.png",
      description: "A bright coastal home for a relaxing beach getaway.",
    },
    {
      houseName: "Demo Garden House",
      price: 3800,
      location: "Pune, India",
      rating: 4.8,
      photo: "/images/house6.png",
      description: "A peaceful garden home with room to unwind.",
    },
    {
      houseName: "Demo Mountain Cabin",
      price: 5200,
      location: "Manali, India",
      rating: 5,
      photo: "/images/house7.png",
      description: "A cosy cabin with mountain views and fresh air.",
    },
  ];

  const homes = [];
  for (const details of homeDetails) {
    const home = await Home.findOneAndUpdate(
      { houseName: details.houseName, host: host._id },
      { $set: { ...details, host: host._id } },
      { upsert: true, new: true, runValidators: true },
    );
    homes.push(home);
  }

  await User.updateOne(
    { _id: guest._id },
    { $addToSet: { favourites: { $each: homes.map((home) => home._id) } } },
  );

  const demoBookings = [
    { home: homes[0], startInDays: 7, nights: 3, paymentMethod: "online" },
    { home: homes[1], startInDays: 21, nights: 2, paymentMethod: "offline" },
  ];

  for (const demoBooking of demoBookings) {
    const startDate = dateFromToday(demoBooking.startInDays);
    const endDate = dateFromToday(demoBooking.startInDays + demoBooking.nights);

    await Booking.findOneAndUpdate(
      { home: demoBooking.home._id, user: guest._id },
      {
        $set: {
          host: host._id,
          startDate,
          endDate,
          paymentMethod: demoBooking.paymentMethod,
          totalPrice: demoBooking.nights * demoBooking.home.price,
        },
      },
      { upsert: true, new: true, runValidators: true },
    );
  }

  console.log("Demo data is ready: 3 homes, 2 bookings, and guest favourites.");
  if (hostPassword || guestPassword) {
    console.log("Save these generated demo login details; passwords are shown only when the accounts are first created:");
    if (hostPassword) {
      console.log(`Host: ${DEMO_HOST_EMAIL} / ${hostPassword}`);
    }
    if (guestPassword) {
      console.log(`Guest: ${DEMO_GUEST_EMAIL} / ${guestPassword}`);
    }
  } else {
    console.log("Demo accounts already exist; their passwords were not changed.");
  }
};

main()
  .catch((error) => {
    console.error("Could not seed Bookhome demo data:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
