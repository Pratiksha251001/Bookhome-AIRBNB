// External Module
const express = require("express");
const storeRouter = express.Router();

// Local Module
const storeController = require("../controllers/storeController");

storeRouter.get("/", storeController.getIndex);
storeRouter.get("/homes", storeController.getHomes);
storeRouter.get("/bookings", storeController.getBookings);
storeRouter.get("/favourites", storeController.getFavouriteList);
storeRouter.get("/payment", storeController.getPaymentPage);

storeRouter.get("/homes/:homeId", storeController.getHomeDetails);
storeRouter.post("/book-home", storeController.postBookHome);
storeRouter.post("/payment/complete", storeController.postCompleteDemoPayment);
storeRouter.post("/payment/cancel", storeController.postCancelDemoPayment);
storeRouter.post("/bookings/cancel/:bookingId", storeController.postCancelBooking);
storeRouter.post("/favourites", storeController.postAddToFavourite);
storeRouter.post("/favourites/delete/:homeId", storeController.postRemoveFromFavourite);

module.exports = storeRouter;
