import "dotenv/config";
import pg from "pg";

// To create and reuse a pool of connections
const { Pool } = pg;

const pool = new Pool({
    max: 10, // max connections 
    idleTimeoutMillis: 30000, // Close unused connections after 30 seconds
    connectionTimeoutMillis: 5000 // Wait up to 5 seconds to acquire a connection
});

// event-driven funciton executed when an error event occures
pool.on("error", (error) => {
    console.error("Unexpected database pool error:", error.message);
});

export default pool;