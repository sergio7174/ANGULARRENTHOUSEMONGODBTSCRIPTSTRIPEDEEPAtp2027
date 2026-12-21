"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// backend/config/db.ts
const mongoose_1 = __importDefault(require("mongoose"));
const colors_1 = __importDefault(require("colors"));
const connectDb = async () => {
    try {
        const conn = await mongoose_1.default.connect(process.env.MONGO_URI);
        console.log(colors_1.default.cyan.bold(`Mongodb connected successfully to: ${conn.connection.host}:${conn.connection.port}`));
        console.log(colors_1.default.green(`Database name: ${conn.connection.name}`));
        // Optional extra context — handy in dev
        console.log(colors_1.default.gray(`Connection state: ${conn.connection.readyState} (1 = connected)`));
        console.log(colors_1.default.gray(`Models registered: ${Object.keys(conn.connection.models).length}`));
    }
    catch (error) {
        console.error(colors_1.default.red.bold(`MongoDB connection error: ${error.message}`));
        // Fail fast — let the app crash rather than run without a DB
        process.exit(1);
    }
};
exports.default = connectDb;
