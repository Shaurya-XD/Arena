import "dotenv/config";
import app from "./app.js";

const PORT = process.env.PORT || 4000;

app.listen(PORT, "127.0.0.1", () => {
    console.log(`Arena API running on port ${PORT}`);
    console.log(`http://localhost:${PORT}`);
});