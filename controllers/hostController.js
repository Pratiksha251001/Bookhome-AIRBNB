const Home = require("../models/home");
const Booking = require("../models/Booking");
const fs = require("fs");

exports.getAddHome = (req, res, next) => {
  res.render("host/edit-home", {
    pageTitle: "Add Home to Bookhome",
    currentPage: "addHome",
    editing: false,
    isLoggedIn: req.isLoggedIn,
    user: req.session.user,
  });
};

exports.getEditHome = (req, res, next) => {
  const homeId = req.params.homeId;
  const editing = req.query.editing === "true";

  Home.findById(homeId).then((home) => {
    if (!home) {
      console.log("Home not found for editing.");
      return res.redirect("/host/host-home-list");
    }

    // Security check: only host of the home can edit
    if (home.host && home.host.toString() !== req.session.user._id.toString()) {
      return res.redirect("/host/host-home-list");
    }

    console.log(homeId, editing, home);
    res.render("host/edit-home", {
      home: home,
      pageTitle: "Edit your Home",
      currentPage: "host-homes",
      editing: editing,
      isLoggedIn: req.isLoggedIn,
      user: req.session.user,
    });
  });
};

exports.getHostHomes = (req, res, next) => {
  // Show homes owned by this host OR homes that have no host assigned yet (for backward compatibility)
  Home.find({
    $or: [{ host: req.session.user._id }, { host: { $exists: false } }],
  }).then((registeredHomes) => {
    res.render("host/host-home-list", {
      registeredHomes: registeredHomes,
      pageTitle: "Host Homes List",
      currentPage: "host-homes",
      isLoggedIn: req.isLoggedIn,
      user: req.session.user,
    });
  });
};

exports.postAddHome = (req, res, next) => {
  const { houseName, price, location, rating, description } = req.body;
  console.log(houseName, price, location, rating, description);
  console.log(req.file);

  if (!req.file) {
    return res.status(422).send("No image provided");
  }

  const photo = req.file.path;

  const home = new Home({
    houseName,
    price,
    location,
    rating,
    photo,
    description,
    host: req.session.user._id,
  });
  home.save().then(() => {
    console.log("Home Saved successfully");
  });

  res.redirect("/host/host-home-list");
};

exports.getHostBookings = async (req, res, next) => {
  try {
    const hostId = req.session.user._id;
    console.log("Fetching bookings for host ID:", hostId);

    // Query directly by the host field in the Booking model
    const bookings = await Booking.find({ host: hostId })
      .populate('home')
      .populate('user')
      .sort({ createdAt: -1 });
    
    console.log("Found bookings count for host:", bookings.length);

    // If no bookings found by host field, try finding via home ownership as a backup
    let finalBookings = bookings;
    if (bookings.length === 0) {
      console.log("No direct bookings found, checking via home ownership...");
      const allBookings = await Booking.find().populate('home').populate('user');
      finalBookings = allBookings.filter(b => 
        b.home && b.home.host && b.home.host.toString() === hostId.toString()
      );
      console.log("Found via ownership backup:", finalBookings.length);
    }

    res.render("host/host-bookings", {
      bookings: finalBookings,
      pageTitle: "Host Bookings",
      currentPage: "host-bookings",
      isLoggedIn: req.isLoggedIn, 
      user: req.session.user,
    });
  } catch (err) {
    console.error("Error fetching host bookings:", err);
    res.redirect("/");
  }
};

exports.postEditHome = (req, res, next) => {
  const { id, houseName, price, location, rating, description } = req.body;
  Home.findById(id)
    .then((home) => {
      if (!home) {
        return res.redirect("/host/host-home-list");
      }

      // If home has a host, only that host can edit. If no host, allow editing but assign current host.
      if (home.host) {
        if (home.host.toString() !== req.session.user._id.toString()) {
          return res.redirect("/host/host-home-list");
        }
      } else {
        home.host = req.session.user._id;
      }

      home.houseName = houseName;
      home.price = price;
      home.location = location;
      home.rating = rating;
      home.description = description;

      if (req.file) {
        fs.unlink(home.photo, (err) => {
          if (err) {
            console.log("Error while deleting file ", err);
          }
        });
        home.photo = req.file.path;
      }

      home
        .save()
        .then((result) => {
          console.log("Home updated ", result);
        })
        .catch((err) => {
          console.log("Error while updating ", err);
        });
      res.redirect("/host/host-home-list");
    })
    .catch((err) => {
      console.log("Error while finding home ", err);
    });
};

exports.postDeleteHome = (req, res, next) => {
  const homeId = req.params.homeId;
  console.log("Came to delete ", homeId);
  Home.findById(homeId)
    .then((home) => {
      if (!home) {
        return res.redirect("/host/host-home-list");
      }
      
      // If home has a host, only that host can delete. If no host, allow deleting for now.
      if (home.host) {
        if (home.host.toString() !== req.session.user._id.toString()) {
          return res.redirect("/host/host-home-list");
        }
      }

      return Home.findByIdAndDelete(homeId);
    })
    .then(() => {
      res.redirect("/host/host-home-list");
    })
    .catch((error) => {
      console.log("Error while deleting ", error);
    });
};
