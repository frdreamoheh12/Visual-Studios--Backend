/**
 * Usage:
 *   npx ts-node src/scripts/createAdmin.ts <username> <email> <password>
 *
 * Creates a new admin user, or promotes an existing user with that email
 * to the admin role if one already exists.
 */
import { connectDatabase } from "../config/db";
import { User } from "../models/User";
import mongoose from "mongoose";

async function main() {
  const [username, email, password] = process.argv.slice(2);

  if (!username || !email || !password) {
    console.error("Usage: ts-node src/scripts/createAdmin.ts <username> <email> <password>");
    process.exit(1);
  }

  await connectDatabase();

  let user = await User.findOne({ email });

  if (user) {
    user.role = "admin";
    await user.save();
    console.log(`[seed] Promoted existing user "${user.username}" (${user.email}) to admin.`);
  } else {
    user = await User.create({
      username,
      email,
      password,
      role: "admin",
      emailVerified: true,
    });
    console.log(`[seed] Created admin user "${user.username}" (${user.email}).`);
  }

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((error) => {
  console.error("[seed] Failed to create admin:", error);
  process.exit(1);
});
