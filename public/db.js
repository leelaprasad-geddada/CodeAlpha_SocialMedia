const mysql = require("mysql2");
const db = mysql.createConnection({
    host: "localhost",
    user: "socialuser",
    password: "1234",   
    database: "minisocial"
});

db.connect((err) => {
    if (err) {
        console.error("❌ MySQL Connection Failed");
        console.error(err);
        return;
    }

    console.log("✅ MySQL Connected Successfully");
});

module.exports = db;
