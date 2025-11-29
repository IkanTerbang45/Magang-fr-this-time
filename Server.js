require("dotenv").config()
const { compile } = require("ejs")
const jswebtoken = require("jsonwebtoken")
const bcrypt = require("bcrypt")
const CookieParser = require("cookie-parser")
const express = require("express")
const SanitizeHTML = require("sanitize-html")
const db = require("better-sqlite3")("BackendTgs.db")
db.pragma("journal_mode = WAL")
const app = express()

//DB Setup Start Here
const CreateTables = db.transaction(() => {
    db.prepare(`
        CREATE TABLE IF NOT EXISTS Users(
        ID INTEGER PRIMARY KEY AUTOINCREMENT,
        Username STRING NOT NULL UNIQUE,
        Password STRING NOT NULL
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS BiodataAnak(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            Name TEXT NOT NULL,
            Gender TEXT CHECK(Gender IN ('L','P')),
            Birthdate TEXT,
            School TEXT,
            Grade TEXT,
            ParentStatus TEXT CHECK(ParentStatus IN ('YATIM','PIATU','DHUAFA', 'YATIM_PIATU')),
            Address TEXT,
            Phone INTEGER,
            PHOTO BLOB
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS BiodataPengasuh(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            Name TEXT NOT NULL,
            Gender TEXT CHECK(Gender IN ('L','P')),
            Birthdate TEXT,
            Address TEXT,
            Phone INTEGER,
            Position TEXT,
            PHOTO BLOB
        )    
    `).run();        
})

    CreateTables()
//DB Setup Ends Here
app.set("view engine", "ejs")
// Disable view caching in non-production so edits show immediately
app.set('view cache', process.env.NODE_ENV === 'production')
app.use(express.urlencoded({extended : false}))
app.use(express.json())
app.use(express.static(__dirname + '/public'));
// Do not expose your source/route files as static assets. If you need to
// serve specific assets from `Main Stuff`, mount a subpath or move them to
// `public`. Leaving this line commented prevents accidental serving of
// outdated files that shadow your routes.
// app.use(express.static("Main Stuff"))
app.use(CookieParser())

app.use(function (req, res, next){
    res.locals.errors = [];


    //Decode Cookies
    try {
    const decoded = jswebtoken.verify(req.cookies.SimpleCookie, process.env.JWTOKENSECRET)
    req.user = decoded
    } catch (err){
    req.user = false
    }  
    res.locals.user = req.user
    console.log(req.user)
    next();
});

app.get("/", (req, res) => {

    if (req.user) 
    {   
        return res.redirect("dashboard/overview");
    }
    res.redirect("/homepage");
});

app.get("/logout", (req, res) => {
    res.clearCookie("SimpleCookie")
    res.redirect("/")
})

app.get("/homepage", (req, res) => {
    res.render("homepage")
})

app.get("/about", (req, res) => {
    res.render("about")
})


app.get("/kabar", (req, res) => {
    res.render("kabar")
})
app.get("/donasi", (req, res) => {
    res.render("donasi")
})

app.get("/dashboard/overview", (req, res) => {
    res.render("dashboard/overview")
})

function isLoggedIn(req, res, next) {
    if (req.user) {
        return next();
    }
    return res.redirect("/login");
}

function isAdmin(req, res, next) {
    if (req.user && req.user.isadmin) {
        return next();
    }
}

app.get("/dashboard/tambah-berita", isAdmin, (req, res) => {
    res.render("dashboard/tambah-berita")
})

function postValidation(req) {
    const errors = []

    if (typeof req.body.judul !== "string" || !req.body.judul.trim()) {
        errors.push("Judul wajib diisi.")
    }
    if (req.body.tanggal == "" || !req.body.tanggal.trim()) {
        errors.push("Tanggal wajib diisi.")
    }
    if (typeof req.body.isi !== "string" || !req.body.isi.trim()) {
        errors.push("Isi berita wajib diisi.")
    }}


app.post("/dashboard/tambah-berita", isAdmin, (req, res) => {
    console.log(req.body)
    res.redirect("/dashboard/overview")
})




    
    
app.get("/profile", (req, res) => {
    res.render("profile")
})





app.post('/donasi', (req, res) => {
    // Accept form submissions in either JSON or urlencoded form
    const data = req.body || {};
    const { fullname, email, amount, purpose, message } = data;
    console.log('Donation received:', { fullname, email, amount, purpose, message });

    // TODO: Save the donation to DB or process payment
    // For now, return a simple JSON response if requested, otherwise redirect back with a query string
    if (req.headers['content-type'] && req.headers['content-type'].includes('application/json')) {
        // If AJAX, return json so client can redirect
        return res.json({ success: true, message: 'Terima kasih atas donasi Anda!' });
    }
    // For normal form submit, redirect donor to WhatsApp number with prefilled text
    const whatsappNumber = '6285330745126'; // 085330745126 -> 6285330745126
    const msg = `Halo, saya ${fullname || ''} ingin berdonasi sebesar Rp ${amount || ''} untuk ${purpose || 'umum'}. ${message || ''}`;
    const waUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
    res.redirect(waUrl);
});

// NOTE: /thankyou view has been removed; donation flow now redirects donors to WhatsApp.


app.get("/keluargaKami", (req, res) => {
    res.render("keluargaKami")
})

app.get("/login", (req, res) => {
    res.render("login")
})

app.get("/register", (req, res) => {
    res.render("register")
})

app.post("/login", (req, res) => {
    let errors = []
    
    if (typeof req.body.username !== "string") req.body.username = "";
    if (typeof req.body.password !== "string") req.body.password = "";
    if (!req.body.username.trim() || !req.body.password) errors = ["Invalid Username/Password"]
    if (errors.length) { return res.render ("login", {errors})  }  

    const checkUserStatement = db.prepare("SELECT * FROM Users WHERE Username = ?")
    const userChecked = checkUserStatement.get(req.body.username.trim())

    if (!userChecked) {
        errors = ["Invalid Username/Password"]
        return res.render ("login", {errors})
    }

    const passwordCheck = bcrypt.compareSync(req.body.password, userChecked.Password)
    if (!passwordCheck) {
        errors = ["Invalid Username/Password"]
        return res.render ("login", {errors})
    }

    //Cookies
    const TokenValue = jswebtoken.sign({exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24, userid : userChecked.id, username : userChecked.username, isadmin : userChecked.IsAdmin}, process.env.JWTOKENSECRET)

    res.cookie("SimpleCookie", TokenValue, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        //Calc In Milisecond
        maxAge: 1000 * 60 * 60 * 24 //One Day 
    })

    res.redirect("/admindashboard")
    })


app.post("/register", (req, res) => {
    const errors = []
    
    if (typeof req.body.username !== "string") req.body.username = "";
    if (typeof req.body.password !== "string") req.body.password = "";

    req.body.username = req.body.username.trim()

    if (!req.body.username) errors.push ("Enter Username")
    if (req.body.username && req.body.username.length < 3) errors.push ("Min 3 Char")
    if (req.body.username && req.body.username.length > 15) errors.push ("Max 10 Char")
    if (req.body.username && !req.body.username.match(/^[a-zA-Z0-9_]+$/)) errors.push ("Letters and Numbers Only")

    if (errors.length) {
        return res.render ("signup", {errors})
    
    } else {
       
    //Save Data
    const Salt = bcrypt.genSaltSync(10)
    req.body.password = bcrypt.hashSync(req.body.password, Salt)

    const InsertStatement = db.prepare("INSERT INTO Users (Username, Password) VALUES (?, ?)")
    const result = InsertStatement.run(req.body.username, req.body.password)

    const LookUpStatement = db.prepare("SELECT * FROM Users WHERE ROWID = ?")
    const SimpleCookie = LookUpStatement.get(result.lastInsertRowid)
    //Cookies
    const TokenValue = jswebtoken.sign({exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24, userid : SimpleCookie.id, username : SimpleCookie.username}, process.env.JWTOKENSECRET)

    res.cookie("SimpleCookie", TokenValue, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        //Calc In Milisecond
        maxAge: 1000 * 60 * 60 * 24 //One Day 
    })

    res.redirect("/homepage")
    }
})  


app.listen("3000", () => {
    console.log("Server's Up and Running");
});