import { Router } from "express";
import Groq from "groq-sdk";

import { Flight, Booking, Airport } from "../models.js";
import { verifyToken } from "../utils.js";
import { flightSummary } from "./flights.js";

const router = Router();

const MODEL = "llama-3.3-70b-versatile";
const MAX_HISTORY = 20;

let groq = null;

function client() {
    console.log("process.env.GROQ_API_KEY =", process.env.GROQ_API_KEY);

    if (!process.env.GROQ_API_KEY) {
        console.log("❌ Key not found");
        return null;
    }

    console.log("✅ Key found");

    if (!groq) {
        groq = new Groq({
            apiKey: process.env.GROQ_API_KEY,
        });
    }

    return groq;
}

function softAuth(req, res, next) {
    const header = req.headers.authorization || "";

    const token = header.startsWith("Bearer ")
        ? header.slice(7)
        : null;

    req.authUser = token
        ? verifyToken(token)
        : null;

    next();
}
const SYSTEM_PROMPT = `
You are the AeroReserve AI Travel Assistant.

Today's date is ${new Date().toISOString().slice(0, 10)}.

You help travellers:
- Search flights
- Check their bookings
- Explain baggage policy
- Explain refund policy
- Explain check-in policy

IMPORTANT:
- Never invent flight numbers, prices, gates or schedules.
- Whenever flight or booking information is needed, ALWAYS call the appropriate function.
- Keep replies short, friendly and conversational.

Policies:

Baggage:
Economy: 20kg checked + 7kg cabin
Business: 30kg checked + 10kg cabin
First: 40kg checked + 10kg cabin

Check-in:
Opens 48 hours before departure.
Closes 90 minutes before departure.

Refund:
Cancelled flights receive a full refund.
Otherwise refund depends on fare rules.

⭐ When answering policy questions, always provide complete information in one response.
For check-in questions, always mention BOTH:
- Check-in opens 48 hours before departure.
- Check-in closes 90 minutes before departure.
`;
const TOOLS = [
  {
    type: "function",
    function: {
      name: "search_flights",
      description: "Search flights between two airports on a date.",
      parameters: {
        type: "object",
        properties: {
          from: {
            type: "string",
            description: "Origin airport IATA code"
          },
          to: {
            type: "string",
            description: "Destination airport IATA code"
          },
          date: {
            type: "string",
            description: "Departure date YYYY-MM-DD"
          }
        },
        required: ["from", "to", "date"]
      }
    }
  },

  {
    type: "function",
    function: {
      name: "list_airports",
      description: "Return all AeroReserve airports.",
      parameters: {
        type: "object",
        properties: {}
      }
    }
  },

  {
    type: "function",
    function: {
      name: "get_my_bookings",
      description: "Return logged-in user's bookings.",
      parameters: {
        type: "object",
        properties: {}
      }
    }
  }
];
/* ---------------------------- Tool Runner ---------------------------- */

async function runTool(name, input, authUser) {

    switch (name) {

        case "search_flights": {

            const from = String(input.from || "").toUpperCase();
            const to = String(input.to || "").toUpperCase();
            const date = input.date;

            if (!from || !to || !date) {
                return {
                    error: "from, to and date are required."
                };
            }

            const start = new Date(`${date}T00:00:00`);
            const end = new Date(`${date}T23:59:59.999`);

            if (Number.isNaN(start.getTime())) {
                return {
                    error: "Invalid date."
                };
            }

            const flights = await Flight.find({
                from,
                to,
                departure: {
                    $gte: start,
                    $lte: end
                },
                status: {
                    $ne: "cancelled"
                }
            })
            .sort("departure")
            .limit(8);

            return {
                flights: flights.map(f => flightSummary(f))
            };
        }

        case "list_airports": {

            const airports = await Airport.find()
                .sort("city")
                .select("code city name country -_id")
                .lean();

            return {
                airports
            };
        }

        case "get_my_bookings": {

            if (!authUser) {
                return {
                    error: "User is not logged in."
                };
            }

            const bookings = await Booking.find({
                user: authUser.id
            })
            .populate("flight")
            .sort("-createdAt")
            .limit(10);

            return {
                bookings: bookings.map(b => ({
                    pnr: b.pnr,
                    status: b.status,
                    paymentStatus: b.paymentStatus,
                    cabinClass: b.cabinClass,
                    totalAmount: b.totalAmount,
                    currency: b.currency,
                    checkedIn: b.checkedIn,

                    flight: b.flight && {
                        flightNumber: b.flight.flightNumber,
                        from: b.flight.from,
                        to: b.flight.to,
                        departure: b.flight.departure,
                        status: b.flight.status,
                        gate: b.flight.gate,
                        delayMin: b.flight.delayMin
                    }
                }))
            };
        }

        default:
            return {
                error: `Unknown tool: ${name}`
            };
    }
}

/* ---------------------------- Chat Route ---------------------------- */

router.post("/chat", softAuth, async (req, res) => {

    const ai = client();

    if (!ai) {
        return res.status(500).json({
            error: "GROQ_API_KEY is missing."
        });
    }

    const { messages } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({
            error: "messages array is required."
        });
    }

    try {

        const history = messages
            .slice(-MAX_HISTORY)
            .map(m => ({
                role: m.role,
                content: m.content
            }));

        const firstResponse =
            await ai.chat.completions.create({

                model: MODEL,

                messages: [
                    {
                        role: "system",
                        content: SYSTEM_PROMPT
                    },
                    ...history
                ],

                tools: TOOLS,

                tool_choice: "auto"

            });

        const assistant =
            firstResponse.choices[0].message;

        // No function call
        if (!assistant.tool_calls) {

            return res.json({
                reply: assistant.content
            });

        }

        const toolMessages = [];

        for (const toolCall of assistant.tool_calls) {

            const functionName =
                toolCall.function.name;

            const args =
                JSON.parse(toolCall.function.arguments);

            const result =
                await runTool(
                    functionName,
                    args,
                    req.authUser
                );

            toolMessages.push({

                role: "tool",

                tool_call_id: toolCall.id,

                content: JSON.stringify(result)

            });

        }
                

        const secondResponse =
            await ai.chat.completions.create({

                model: MODEL,

                messages: [

                    {
                        role: "system",
                        content: SYSTEM_PROMPT
                    },

                    ...history,

                    assistant,

                    ...toolMessages

                ]

            });

        return res.json({

            reply:
                secondResponse.choices[0].message.content ||
                "I couldn't generate a response."

        });

    } catch (err) {

        console.error("========== GROQ ERROR ==========");
        console.error(err);
        console.error("================================");

        return res.status(500).json({

            error: err.message || "Internal Server Error"

        });

    }

});

export default router;