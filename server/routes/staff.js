import { Router } from "express";
import { Flight, Booking } from "../models.js";
import { authRequired, roleRequired } from "../middleware.js";
import { flightSummary } from "./flights.js";
import { weatherFor } from "../utils.js";

const router = Router();

console.log("✅ Staff routes loaded");

/* ------------------------------- Weather ------------------------------- */

router.get("/weather/:city", (req, res) => {
  res.json({
    weather: weatherFor(req.params.city),
  });
});

/* ---------------------------- Today's Flights ---------------------------- */

router.get(
  "/staff/today",
  authRequired,
  roleRequired("staff", "admin"),
  async (req, res) => {
    try {
      const start = new Date();
      start.setHours(0, 0, 0, 0);

      const end = new Date();
      end.setHours(23, 59, 59, 999);

      const flights = await Flight.find({
        departure: {
          $gte: start,
          $lte: end,
        },
      }).sort("departure");

      res.json({
        flights: flights.map((f) => flightSummary(f)),
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({
        error: err.message,
      });
    }
  }
);

/* ------------------------- Flights By Date ------------------------- */

router.get(
  "/staff/flights",
  authRequired,
  roleRequired("staff", "admin"),
  async (req, res) => {
    try {
      const { date } = req.query;

      let query = {};

      if (date) {
        const start = new Date(`${date}T00:00:00`);
        const end = new Date(`${date}T23:59:59.999`);

        query.departure = {
          $gte: start,
          $lte: end,
        };
      } else {
        query.departure = {
          $gte: new Date(),
        };
      }

      const flights = await Flight.find(query).sort({
        departure: 1,
      });

      console.log(
        "Flights found:",
        flights.map((f) => f.flightNumber)
      );

      res.json({
        flights: flights.map((f) => flightSummary(f)),
      });
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: err.message,
      });
    }
  }
);

/* --------------------------- Flight Manifest --------------------------- */

router.get(
  "/staff/flight/:id/manifest",
  authRequired,
  roleRequired("staff", "admin"),
  async (req, res) => {
    try {
      const flight = await Flight.findById(req.params.id);

      if (!flight) {
        return res.status(404).json({
          error: "Flight not found",
        });
      }

      const bookings = await Booking.find({
        flight: flight._id,
        status: "confirmed",
      }).populate("user", "name email");

      const passengers = [];

      for (const booking of bookings) {
        for (const p of booking.passengers) {
          passengers.push({
            pnr: booking.pnr,
            name: `${p.firstName} ${p.lastName}`,
            seat: p.seat,
            seatClass: p.seatClass,
            passport: p.passport,
            checkedIn: p.checkedIn,
            boarded: p.boarded,
            verified: p.verified,
            boardingGroup: p.boardingGroup,
            bookedBy: booking.user?.name || "-",
          });
        }
      }

      passengers.sort((a, b) => a.seat.localeCompare(b.seat));

      res.json({
        flight: flightSummary(flight),
        passengers,
      });
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: err.message,
      });
    }
  }
);

/* --------------------------- Verify Passenger --------------------------- */

router.post(
  "/staff/verify",
  authRequired,
  roleRequired("staff", "admin"),
  async (req, res) => {
    try {
      const { pnr, seat } = req.body;

      const booking = await Booking.findOne({
        pnr: String(pnr).toUpperCase(),
        status: "confirmed",
      });

      if (!booking) {
        return res.status(404).json({
          error: "Booking not found",
        });
      }

      const passenger = booking.passengers.find((p) => p.seat === seat);

      if (!passenger) {
        return res.status(404).json({
          error: "Passenger not found",
        });
      }

      passenger.verified = true;

      await booking.save();

      res.json({
        ok: true,
        passenger: {
          name: `${passenger.firstName} ${passenger.lastName}`,
          seat: passenger.seat,
          verified: true,
        },
      });
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: err.message,
      });
    }
  }
);

/* ----------------------------- Board Passenger ----------------------------- */

router.post(
  "/staff/board",
  authRequired,
  roleRequired("staff", "admin"),
  async (req, res) => {
    try {
      const { pnr, seat } = req.body;

      const booking = await Booking.findOne({
        pnr: String(pnr).toUpperCase(),
        status: "confirmed",
      });

      if (!booking) {
        return res.status(404).json({
          error: "Booking not found",
        });
      }

      const passenger = booking.passengers.find((p) => p.seat === seat);

      if (!passenger) {
        return res.status(404).json({
          error: "Passenger not found",
        });
      }

      if (!passenger.checkedIn) {
        return res.status(400).json({
          error: "Passenger has not checked in",
        });
      }

      passenger.boarded = true;

      await booking.save();

      res.json({
        ok: true,
      });
    } catch (err) {
      console.error(err);

      res.status(500).json({
        error: err.message,
      });
    }
  }
);

export default router;