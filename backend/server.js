
const express = require("express");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const SECRET = "secret123";

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "root123",
    database: "task_manager"
});

db.connect(err => {
    if (err) throw err;
    console.log("MySQL Connected");
});

function auth(req, res, next) {
    const token = req.headers.authorization;
    if (!token) return res.status(401).json({ msg: "No token" });
    jwt.verify(token, SECRET, (err, decoded) => {
        if (err) return res.status(403).json({ msg: "Invalid token" });
        req.userId = decoded.id;
        next();
    });
}

app.post("/register", (req, res) => {
    const { name, email, password } = req.body;
    const hash = bcrypt.hashSync(password, 8);
    db.query("INSERT INTO users VALUES (NULL,?,?,?)",
        [name, email, hash],
        err => err ? res.json(err) : res.json({ msg: "Registered" })
    );
});

app.post("/login", (req, res) => {
    const { email, password } = req.body;
    db.query("SELECT * FROM users WHERE email=?",
        [email],
        (err, result) => {
            if (!result.length) return res.json({ msg: "User not found" });
            if (!bcrypt.compareSync(password, result[0].password))
                return res.json({ msg: "Wrong password" });
            const token = jwt.sign({ id: result[0].id }, SECRET, { expiresIn: "1h" });
            res.json({ token });
        });
});

app.get("/profile", auth, (req, res) => {
    db.query("SELECT id,name,email FROM users WHERE id=?",
        [req.userId],
        (err, result) => res.json(result[0])
    );
});

app.listen(5000, () => console.log("Server running on 5000"));
