import { verifyToken } from "./utils.js";
import { User } from "./models.js";

export async function authRequired(req, res, next) {

  console.log("========== AUTH ==========");
  console.log("Authorization Header:", req.headers.authorization);

  const header = req.headers.authorization || "";

  const token = header.startsWith("Bearer ")
    ? header.slice(7)
    : null;

  console.log("Token:", token);

  const payload = token ? verifyToken(token) : null;

  console.log("Payload:", payload);

  if (!payload) {
    console.log("❌ Invalid or missing token");
    return res.status(401).json({
      error: "Authentication required"
    });
  }

  const user = await User.findById(payload.id);

  console.log("User:", user?.email);
  console.log("Role:", user?.role);

  if (!user) {
    return res.status(401).json({
      error: "Account not found"
    });
  }

  req.user = user;

  console.log("✅ Authentication passed");
  console.log("==========================");

  next();
}

export function roleRequired(...roles) {
  return (req, res, next) => {

    console.log("Required roles:", roles);
    console.log("Current role:", req.user?.role);

    if (!req.user) {
      return res.status(401).json({
        error: "Authentication required"
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: "Insufficient permissions"
      });
    }

    next();
  };
}
export function publicUser(u) {
  return {
    id: u._id,
    name: u.name,
    email: u.email,
    role: u.role,
    phone: u.phone || '',
    verified: u.verified,
    loyaltyPoints: u.loyaltyPoints,
    tier: u.tier(),
    walletBalance: u.walletBalance,
    savedPassengers: u.savedPassengers,
    favoriteDestinations: u.favoriteDestinations,
    createdAt: u.createdAt,
  };
}
