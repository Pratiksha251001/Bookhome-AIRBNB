const Home = require("../models/home");
const User = require("../models/user");
const Booking = require("../models/Booking");
const mongoose = require("mongoose");
const {
  INDIAN_LOCATION_PATTERN,
  isIndianLocation,
} = require("../utils/locationUtil");

const parseBookingDates = (startDate, endDate) => {
  const isDateInput = (value) =>
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime()) &&
    new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;

  if (!isDateInput(startDate) || !isDateInput(endDate)) {
    return null;
  }

  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);
  if (end <= start) {
    return null;
  }

  return { start, end };
};

const getBookingDetails = async ({ homeId, startDate, endDate }) => {
  const dates = parseBookingDates(startDate, endDate);
  if (!mongoose.isValidObjectId(homeId) || !dates) {
    return null;
  }

  const home = await Home.findById(homeId);
  if (!home || !isIndianLocation(home.location)) {
    return null;
  }

  const nights = (dates.end - dates.start) / (1000 * 60 * 60 * 24);
  return {
    home,
    ...dates,
    totalPrice: nights * home.price,
  };
};

const saveBooking = async ({
  home,
  start,
  end,
  totalPrice,
  userId,
  paymentMethod,
  paymentStatus,
}) => {
  const booking = new Booking({
    home: home._id,
    user: userId,
    host: home.host,
    startDate: start,
    endDate: end,
    paymentMethod,
    paymentStatus,
    totalPrice,
  });
  await booking.save();
};

exports.getIndex = async (req, res, next) => {
  try {
    const registeredHomes = await Home.find({
      location: INDIAN_LOCATION_PATTERN,
    });
    let bookedHomeIds = [];

    if (
      req.isLoggedIn &&
      req.session.user &&
      req.session.user.userType === "guest"
    ) {
      const bookings = await Booking.find({ user: req.session.user._id });
      bookedHomeIds = bookings.map((b) => b.home.toString());
    }

    res.render("store/index", {
      registeredHomes: registeredHomes,
      bookedHomeIds: bookedHomeIds,
      pageTitle: "Bookhome",
      currentPage: "index",
      isLoggedIn: req.isLoggedIn,
      user: req.session.user,
    });
  } catch (err) {
    console.error(err);
    res.redirect("/");
  }
};

exports.getHomes = async (req, res, next) => {
  try {
    const searchLocation =
      typeof req.query.location === "string"
        ? req.query.location.trim().slice(0, 100)
        : "";
    const homeFilter = {
      $and: [
        { location: INDIAN_LOCATION_PATTERN },
        ...(searchLocation
          ? [
              {
                location: {
                  $regex: searchLocation.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                  $options: "i",
                },
              },
            ]
          : []),
      ],
    };
    const registeredHomes = await Home.find(homeFilter);
    let bookedHomeIds = [];

    if (
      req.isLoggedIn &&
      req.session.user &&
      req.session.user.userType === "guest"
    ) {
      const bookings = await Booking.find({ user: req.session.user._id });
      bookedHomeIds = bookings.map((b) => b.home.toString());
    }

    res.render("store/home-list", {
      registeredHomes: registeredHomes,
      bookedHomeIds: bookedHomeIds,
      pageTitle: "Homes List",
      currentPage: "Home",
      searchLocation,
      isLoggedIn: req.isLoggedIn,
      user: req.session.user,
    });
  } catch (err) {
    console.error(err);
    res.redirect("/");
  }
};

exports.getBookings = async (req, res, next) => {
  try {
    const userId = req.session.user._id;
    console.log("Fetching bookings for user:", userId);

    const bookings = await Booking.find({ user: userId })
      .populate("home")
      .sort({ createdAt: -1 });

    console.log("Found bookings count:", bookings.length);

    // Filter out bookings where the home was deleted
    const validBookings = bookings.filter(
      (booking) => booking.home && isIndianLocation(booking.home.location),
    );

    res.render("store/bookings", {
      bookings: validBookings,
      pageTitle: "My Bookings",
      currentPage: "bookings",
      isLoggedIn: req.isLoggedIn,
      user: req.session.user,
    });
  } catch (err) {
    console.error("Error fetching bookings:", err);
    res.redirect("/");
  }
};

exports.postCancelBooking = async (req, res, next) => {
  const bookingId = req.params.bookingId;
  const userId = req.session.user._id;

  try {
    // Ensure the booking belongs to the user trying to cancel it
    await Booking.findOneAndDelete({ _id: bookingId, user: userId });
    res.redirect("/bookings");
  } catch (err) {
    console.error("Error canceling booking:", err);
    res.redirect("/bookings");
  }
};

exports.postBookHome = async (req, res, next) => {
  const { homeId, startDate, endDate, paymentMethod } = req.body;
  const userId = req.session.user._id;

  // Only guest users can book
  if (req.session.user.userType !== "guest") {
    return res.redirect("/homes/" + homeId);
  }

  if (!["online", "offline"].includes(paymentMethod)) {
    return res.redirect("/homes/" + homeId);
  }

  try {
    const details = await getBookingDetails({ homeId, startDate, endDate });
    if (!details) {
      return res.redirect("/homes/" + homeId);
    }

    if (paymentMethod === "online") {
      req.session.pendingBooking = { homeId, startDate, endDate };
      return res.redirect("/payment");
    }

    await saveBooking({
      ...details,
      userId,
      paymentMethod,
      paymentStatus: "pay_on_arrival",
    });
    res.redirect("/bookings");
  } catch (err) {
    console.error("Error starting booking:", err);
    res.redirect("/homes/" + homeId);
  }
};

exports.getPaymentPage = async (req, res, next) => {
  if (!req.isLoggedIn || !req.session.user) {
    return res.redirect("/login");
  }
  if (req.session.user.userType !== "guest") {
    return res.redirect("/homes");
  }

  const pendingBooking = req.session.pendingBooking;
  if (!pendingBooking) {
    return res.redirect("/homes");
  }

  try {
    const details = await getBookingDetails(pendingBooking);
    if (!details) {
      delete req.session.pendingBooking;
      return res.redirect("/homes");
    }

    res.render("store/payment", {
      ...details,
      startDate: pendingBooking.startDate,
      endDate: pendingBooking.endDate,
      pageTitle: "Demo Checkout",
      currentPage: "payment",
      isLoggedIn: req.isLoggedIn,
      user: req.session.user,
    });
  } catch (err) {
    console.error("Error loading demo checkout:", err);
    next(err);
  }
};

exports.postCompleteDemoPayment = async (req, res, next) => {
  if (!req.isLoggedIn || !req.session.user) {
    return res.redirect("/login");
  }
  if (req.session.user.userType !== "guest") {
    return res.redirect("/homes");
  }

  const pendingBooking = req.session.pendingBooking;
  if (!pendingBooking) {
    return res.redirect("/homes");
  }

  try {
    const details = await getBookingDetails(pendingBooking);
    if (!details) {
      delete req.session.pendingBooking;
      return res.redirect("/homes");
    }

    await saveBooking({
      ...details,
      userId: req.session.user._id,
      paymentMethod: "online",
      paymentStatus: "demo_completed",
    });
    delete req.session.pendingBooking;
    res.redirect("/bookings");
  } catch (err) {
    console.error("Error completing demo checkout:", err);
    next(err);
  }
};

exports.postCancelDemoPayment = (req, res) => {
  const homeId = req.session.pendingBooking?.homeId;
  delete req.session.pendingBooking;
  res.redirect(homeId ? `/homes/${homeId}` : "/homes");
};

exports.getFavouriteList = async (req, res, next) => {
  const userId = req.session.user._id;
  const user = await User.findById(userId).populate("favourites");
  res.render("store/favourite-list", {
    favouriteHomes: user.favourites.filter(
      (home) => home && isIndianLocation(home.location),
    ),
    pageTitle: "My Favourites",
    currentPage: "favourites",
    isLoggedIn: req.isLoggedIn,
    user: req.session.user,
  });
};

exports.postAddToFavourite = async (req, res, next) => {
  const homeId = req.body.id;
  const userId = req.session.user._id;
  const user = await User.findById(userId);
  if (!user.favourites.includes(homeId)) {
    user.favourites.push(homeId);
    await user.save();
  }
  res.redirect("/favourites");
};

exports.postRemoveFromFavourite = async (req, res, next) => {
  const homeId = req.params.homeId;
  const userId = req.session.user._id;
  const user = await User.findById(userId);
  if (user.favourites.includes(homeId)) {
    user.favourites = user.favourites.filter((fav) => fav != homeId);
    await user.save();
  }
  res.redirect("/favourites");
};

exports.getHomeDetails = async (req, res, next) => {
  const homeId = req.params.homeId;
  try {
    const home = await Home.findById(homeId);
    if (!home || !isIndianLocation(home.location)) {
      console.log("Home not found in India");
      return res.redirect("/homes");
    }

    let isBooked = false;
    if (
      req.isLoggedIn &&
      req.session.user &&
      req.session.user.userType === "guest"
    ) {
      const booking = await Booking.findOne({
        home: homeId,
        user: req.session.user._id,
      });
      isBooked = !!booking;
    }

    res.render("store/home-detail", {
      home: home,
      pageTitle: "Home Detail",
      currentPage: "Home",
      isLoggedIn: req.isLoggedIn,
      user: req.session.user,
      isBooked: isBooked,
    });
  } catch (err) {
    console.error(err);
    res.redirect("/homes");
  }
};
