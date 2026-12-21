
// backend/config/db.ts
import mongoose from "mongoose";
import colors from "colors";

const connectDb = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI as string);

        console.log(
            colors.cyan.bold(`Mongodb connected successfully to: ${conn.connection.host}:${conn.connection.port}`)
        );
        console.log(
            colors.green(`Database name: ${conn.connection.name}`)
        );

        // Optional extra context — handy in dev
        console.log(
            colors.gray(`Connection state: ${conn.connection.readyState} (1 = connected)`)
        );
        console.log(
            colors.gray(`Models registered: ${Object.keys(conn.connection.models).length}`)
        );
    } catch (error) {
        console.error(colors.red.bold(`MongoDB connection error: ${(error as Error).message}`));
        // Fail fast — let the app crash rather than run without a DB
        process.exit(1);
    }
};

export default connectDb;