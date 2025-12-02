require("dotenv").config()
const { compile } = require("ejs")
const jswebtoken = require("jsonwebtoken")
const bcrypt = require("bcrypt")
const CookieParser = require("cookie-parser")
const express = require("express")
const multer = require("multer")
const SanitizeHTML = require("sanitize-html")
const db = require("better-sqlite3")("BackendTgs.db")
db.pragma("journal_mode = WAL")
const app = express()

//DB Setup Start Here
db.pragma("foreign_keys = ON")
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
    
    db.prepare(`
        CREATE TABLE IF NOT EXISTS Posts(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            Title TEXT NOT NULL,
            Content TEXT NOT NULL,
            Category TEXT NOT NULL,
            PostDate TEXT NOT NULL,
            Poster STRING NOT NULL,
            FOREIGN KEY (Poster) REFERENCES Users(Username)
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
// Multer configuration for file uploads
const upload = multer({ storage: multer.memoryStorage() })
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

    // If user is logged in and flagged as admin in the JWT, send to admin dashboard.
    if (req.user && String(req.user.isadmin || '').toUpperCase() === 'YES') {
        return res.redirect("dashboard/overview");
    } else if (req.user) {
        // Logged-in non-admin users go to the public homepage (or adjust as you prefer).
        return res.redirect("/homepage");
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
    // Fetch up to 10 most recent posts per category
    const categories = ['kabar', 'artikel', 'media', 'lainnya']
    const postsByCategory = {}
    const GetPostsByCategory = db.prepare("SELECT * FROM Posts WHERE Category = ? ORDER BY PostDate DESC LIMIT 10")
    for (const cat of categories) {
        postsByCategory[cat] = GetPostsByCategory.all(cat)
    }

    res.render("kabar", { postsByCategory })
})
app.get("/donasi", (req, res) => {
    res.render("donasi")
})

// userprofile route will be defined after `isLoggedIn` middleware is declared

app.get("/dashboard/overview", (req, res) => {
    res.render("dashboard/overview")
})

// User profile route will be declared after middleware definitions

const isLoggedIn = (req, res, next) => {
    if (req.user) {
        return next()
    }
    return res.redirect("/login")
}

const isAdmin = (req, res, next) => {
    // Accept 'YES' case-insensitively and tolerate boolean/undefined values.
    if (req.user && String(req.user.isadmin || '').toUpperCase() === 'YES') {
        return next()
    }
    return res.redirect("/login")
}

// Short admin dashboard landing path for legacy redirects (protected).
// Login redirects to `/admindashboard`, so keep this route and point it
// to the existing dashboard overview page (or render it here if desired).
app.get('/admindashboard', isAdmin, (req, res) => {
    // Keep the canonical admin view under /dashboard/overview
    return res.redirect('/dashboard/overview');
});

app.get("/dashboard/tambah-data", isAdmin, (req, res) => {
    res.render("dashboard/tambah-data")
})

app.post("/dashboard/tambah-data", isAdmin, upload.single('photo'), (req, res) => {
    const errors = []
    const { nama, "tanggal-lahir": tanggalLahir, kategori, nik, status_ortu, nama_orangtua, jenis_kelamin, kelas, sekolah, jabatan, no_hp, alamat } = req.body
    const photoBuffer = req.file ? req.file.buffer : null

    if (!nama || !nama.trim()) {
        errors.push("Nama lengkap wajib diisi.")
    }

    if (!tanggalLahir) {
        errors.push("Tanggal lahir wajib diisi.")
    }

    if (!kategori || (kategori !== 'anak' && kategori !== 'pengasuh')) {
        errors.push("Kategori tidak valid.")
    }

    if (errors.length) {
        return res.render("dashboard/tambah-data", { errors })
    }

    try {
        if (kategori === 'anak') {
            // Map form status values to DB values
            const statusMap = {
                'lengkap': null,
                'yatim': 'YATIM',
                'piatu': 'PIATU',
                'yapit': 'YATIM_PIATU'
            }
            const parentStatusValue = statusMap[status_ortu] || null
            
            // Map gender values (L/P for database)
            const genderMap = {
                'laki-laki': 'L',
                'perempuan': 'P'
            }
            const genderValue = genderMap[jenis_kelamin] || null

            const InsertAnakStatement = db.prepare(`
                INSERT INTO BiodataAnak (Name, Gender, Birthdate, School, Grade, ParentStatus, Address, Phone, PHOTO)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `)
            InsertAnakStatement.run(
                nama.trim(),
                genderValue,
                tanggalLahir,
                sekolah || null,
                kelas || null,
                parentStatusValue,
                alamat || null,
                no_hp ? parseInt(no_hp) : null,
                photoBuffer
            )
        } else if (kategori === 'pengasuh') {
            // Map gender values (L/P for database)
            const genderMap = {
                'laki-laki': 'L',
                'perempuan': 'P'
            }
            const genderValue = genderMap[jenis_kelamin] || null

            const InsertPengasuhStatement = db.prepare(`
                INSERT INTO BiodataPengasuh (Name, Gender, Birthdate, Position, Phone, Address, PHOTO)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `)
            InsertPengasuhStatement.run(
                nama.trim(),
                genderValue,
                tanggalLahir,
                jabatan || null,
                no_hp ? parseInt(no_hp) : null,
                alamat || null,
                photoBuffer
            )
        }

        res.redirect("/keluargaKami")
    } catch (err) {
        console.error("Database error:", err)
        errors.push("Terjadi kesalahan saat menyimpan data.")
        res.render("dashboard/tambah-data", { errors })
    }
})

// User profile route (requires login). Click or navigate to /userprofile to view.
app.get('/userprofile', isLoggedIn, (req, res) => {
    res.render('userprofile');
});

// Admin profile under /dashboard (convention used by dashboard links)
// This keeps the dashboard subtree consistent and avoids 404s when users
// expect the profile page to be present at /dashboard/profile.
app.get('/dashboard/profile', isAdmin, (req, res) => {
    res.render('profile');
});

app.get("/dashboard/tambah-berita", isAdmin, (req, res) => {
    res.render("dashboard/tambah-berita")
})

app.get("/Kabar/:id", (req, res) => {
    const LookUpPostStatement = db.prepare("SELECT * FROM Posts WHERE ID = ?")
    const Post = LookUpPostStatement.get(req.params.id)

    if (!Post) {
        return res.redirect("/kabar")
    }

    res.render("single-kabar", {Post})
})

function postValidation(req) {
    const errors = []

    if (typeof req.body.judul !== "string" || !req.body.judul.trim()) {
        errors.push("Judul wajib diisi.")
    }

    if (typeof req.body.isi !== "string" || !req.body.isi.trim()) {
        errors.push("Isi berita wajib diisi.")
    }

    //Sanitize HTML
    req.body.judul = SanitizeHTML(req.body.judul.trim(), {
        allowedTags: [],
        allowedAttributes: {}
    })

    req.body.isi = SanitizeHTML(req.body.isi.trim(), {
        allowedTags: ['b', 'i', 'em', 'strong', 'a', 'p', 'ul', 'ol', 'li', 'br'],
        allowedAttributes: {}
    })

    return errors
}



app.post("/dashboard/tambah-berita", isAdmin, (req, res) => {
    const errors = postValidation(req)

    if (errors.length) {
        return res.render("dashboard/tambah-berita", {errors})
    }

    //Save to DB
    const InsertPostStatement = db.prepare("INSERT INTO Posts (Title, Content, Category, Thumbnail, PostDate, Poster) VALUES (?, ?, ?, ?, ?, ?)")
    // Set PostDate automatically (ISO 8601). Ignore any client-supplied tanggal.
    const postDate = new Date().toISOString();


    const result = InsertPostStatement.run(
        req.body.judul,
        req.body.isi,
        req.body.kategori,
        req.body.Thumbnail,
        postDate,
        req.user.username
    )

    const LookUpPostStatement = db.prepare("SELECT * FROM Posts WHERE ROWID = ?")
    const NewPost = LookUpPostStatement.get(result.lastInsertRowid)
    res.redirect(`/Kabar/${NewPost.ID}`) //Redirect to the newly created post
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
    const Fetch10Anak = db.prepare("SELECT * FROM BiodataAnak ORDER BY ID DESC LIMIT 10")
    const Fetch10Pengasuh = db.prepare("SELECT * FROM BiodataPengasuh ORDER BY ID DESC LIMIT 10")
    const AnakList = Fetch10Anak.all()
    const PengasuhList = Fetch10Pengasuh.all()
    res.render("keluargaKami", { AnakList, PengasuhList })
})

app.get("/photo/anak/:id", (req, res) => {
    const GetPhotoStatement = db.prepare("SELECT PHOTO FROM BiodataAnak WHERE ID = ?")
    const result = GetPhotoStatement.get(req.params.id)
    
    if (!result || !result.PHOTO) {
        return res.status(404).send("Photo not found")
    }
    
    res.setHeader('Content-Type', 'image/jpeg')
    res.send(result.PHOTO)
})

app.get("/photo/pengasuh/:id", (req, res) => {
    const GetPhotoStatement = db.prepare("SELECT PHOTO FROM BiodataPengasuh WHERE ID = ?")
    const result = GetPhotoStatement.get(req.params.id)
    
    if (!result || !result.PHOTO) {
        return res.status(404).send("Photo not found")
    }
    
    res.setHeader('Content-Type', 'image/jpeg')
    res.send(result.PHOTO)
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

    //Cookies: use the real DB column names for payload and only set secure cookies in production
    const TokenValue = jswebtoken.sign({
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
        userid: userChecked.ID,
        username: userChecked.Username,
        isadmin: String(userChecked.IsAdmin || 'NO').toUpperCase()
    }, process.env.JWTOKENSECRET)

    res.cookie("SimpleCookie", TokenValue, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: "strict",
        //Calc In Milisecond
        maxAge: 1000 * 60 * 60 * 24 //One Day 
    })

    // Redirect to canonical dashboard overview route
    res.redirect("/dashboard/overview")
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
    //Cookies: ensure payload uses DB columns and only set secure flag in production
    const TokenValue = jswebtoken.sign({
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
        userid: SimpleCookie.ID,
        username: SimpleCookie.Username,
        isadmin: String(SimpleCookie.IsAdmin || 'NO').toUpperCase()
    }, process.env.JWTOKENSECRET)

    res.cookie("SimpleCookie", TokenValue, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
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