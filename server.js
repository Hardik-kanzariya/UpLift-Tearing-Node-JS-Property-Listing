require("dotenv").config();
const express = require("express");
const port = process.env.PORT || 9001;
const dbconnect = require("./config/dbConnection");
const app = express();
const morgan = require("morgan");
const cors = require("cors");
const routes = require("./routes/index.");
const userCron = require("./cronjobs/userCron");

// middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// routes
app.use("/api", routes);


// connect to database
app.listen(port, () => {
    console.log(`🚀 Server is running on http://localhost:${port}`);
});