import mongoose from "mongoose";
import { env } from "./env";

export async function connectDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);

  try {
    await mongoose.connect(env.databaseUrl);
    console.log(`[db] Connected to MongoDB -> ${maskConnectionString(env.databaseUrl)}`);
  } catch (error) {
    console.error("[db] Failed to connect to MongoDB:", error);
    process.exit(1);
  }

  mongoose.connection.on("disconnected", () => {
    console.warn("[db] MongoDB disconnected");
  });
}

function maskConnectionString(uri: string): string {
  // Avoid printing credentials if present in the URI.
  return uri.replace(/\/\/([^:]+):([^@]+)@/, "//$1:****@");
}
