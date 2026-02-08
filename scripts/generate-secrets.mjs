import crypto from "node:crypto";

const nextAuthSecret = crypto.randomBytes(32).toString("hex");
const appEncryptionKey = crypto.randomBytes(32).toString("hex");

console.log("NEXTAUTH_SECRET=" + nextAuthSecret);
console.log("APP_ENCRYPTION_KEY=" + appEncryptionKey);
