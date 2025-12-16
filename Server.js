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
        Password STRING NOT NULL,
        IsAdmin TEXT CHECK(IsAdmin IN ('YES','NO')) DEFAULT 'NO'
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
            Thumbnail BLOB,
            Poster STRING NOT NULL,
            FOREIGN KEY (Poster) REFERENCES Users(Username)
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS UserInfo(
            UserID INTEGER PRIMARY KEY NOT NULL,
            Fullname TEXT,
            Email TEXT,
            Phone TEXT,
            Address TEXT,
            FOREIGN KEY (UserID) REFERENCES Users(ID)
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS Donations(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            DonationContent TEXT NOT NULL,
            DonorName TEXT,
            DonorEmail TEXT,
            DonorPhone TEXT,
            Message TEXT,
            DonationDate TEXT NOT NULL,
            Category TEXT CHECK(Category IN ('Transfer', 'Langsung', 'BarangFisik', 'Lainnya')),
            BuktiDonasi BLOB
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS PostComments(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            PostID INTEGER NOT NULL,
            CommenterUsername TEXT NOT NULL,
            CommentText TEXT NOT NULL,
            CommentDate TEXT NOT NULL,
            FOREIGN KEY (PostID) REFERENCES Posts(ID),
            FOREIGN KEY (CommenterUsername) REFERENCES Users(Username)
        )
    `).run();

    db.prepare(`   
        CREATE TABLE IF NOT EXISTS AdminLogs(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            AdminUsername TEXT NOT NULL,
            Action TEXT CHECK(Action IN('Kabar', 'Donasi', 'Keluarga', 'Undefined')) NOT NULL DEFAULT 'Undefined',
            SubAction TEXT CHECK(SubAction IN('Tambah', 'Edit', 'Hapus', 'Undefined')) NOT NULL DEFAULT 'Undefined',
            ActionDate TEXT NOT NULL,
            FOREIGN KEY (AdminUsername) REFERENCES Users(Username)
        )
    `).run();

})
    

    CreateTables()
// Ensure schema additions exist for existing DB files (add columns if missing)
const ensureColumn = (table, column, definition) => {
    try {
        const cols = db.prepare(`PRAGMA table_info(${table})`).all()
        if (!cols.find(c => c.name === column)) {
            db.prepare(`ALTER TABLE ${table} ADD COLUMN ${definition}`).run()
        }
    } catch (e) {
        // ignore errors (table may not exist yet)
    }
}

ensureColumn('Users', 'IsAdmin', "IsAdmin TEXT DEFAULT 'NO'")
ensureColumn('Posts', 'Thumbnail', 'Thumbnail TEXT')
ensureColumn('Posts', 'UpdateDate', 'UpdateDate TEXT')
ensureColumn('Posts', 'Updater', 'Updater STRING')
ensureColumn('Donations', 'DonorUserID', 'DonorUserID INTEGER')
//DB Setup Ends Here
// Admin logging helper
function addAdminLog(adminUsername, action = 'Undefined', subaction = 'Undefined') {
    try {
        const allowedActions = ['Kabar', 'Donasi', 'Keluarga', 'Undefined']
        const allowedSubactions = ['Tambah', 'Edit', 'Hapus', 'Undefined']

        const safeAction = allowedActions.includes(action) ? action : 'Undefined'
        const safeSubaction = allowedSubactions.includes(subaction) ? subaction : 'Undefined'

        const InsertLog = db.prepare(`
            INSERT INTO AdminLogs (AdminUsername, Action, SubAction, ActionDate)
            VALUES (?, ?, ?, ?)
        `)
        InsertLog.run(adminUsername || 'Unknown', safeAction, safeSubaction, new Date().toISOString())
    } catch (e) {
        console.error('Failed to write AdminLog:', e)
    }
}
app.set("view engine", "ejs")
// Disable view caching in non-production so edits show immediately
app.set('view cache', process.env.NODE_ENV === 'production')
app.use(express.urlencoded({extended : false}))
app.use(express.json())
app.use(express.static(__dirname + '/public'));
app.use(express.static("public"))
// Serve assets placed in `Resources/` (kept at repo root) under the same URL path.
// This keeps existing templates that reference `Resources/...` working without moving files.
app.use('/Resources', express.static(__dirname + '/Resources'));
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

// YouTube API configuration
const YOUTUBE_API_KEY = 'AIzaSyC9HvOSitn-ZpTjSKwN0IoFWV6cRwlFcS0'
const YOUTUBE_CHANNEL_ID = 'UCruejKcDbKZfQU6Ub-mZqiw'

// Function to fetch YouTube videos
async function fetchYouTubeVideos() {
    try {
        const url = `https://www.googleapis.com/youtube/v3/search?key=${YOUTUBE_API_KEY}&channelId=${YOUTUBE_CHANNEL_ID}&part=snippet&order=date&maxResults=10&type=video`
        
        // Use built-in fetch or fallback to node-fetch
        const fetchFn = typeof globalThis !== 'undefined' && globalThis.fetch ? globalThis.fetch : require('node-fetch')
        const response = await fetchFn(url)
        
        if (!response.ok) {
            console.error('[YouTube] API request failed:', response.status, response.statusText)
            return []
        }
        
        const data = await response.json()
        
        if (data.error) {
            console.error('[YouTube] API Error:', data.error.message)
            return []
        }
        
        if (data.items && data.items.length > 0) {
            const videos = data.items.map(item => ({
                id: item.id.videoId,
                title: item.snippet.title,
                description: item.snippet.description,
                thumbnail: item.snippet.thumbnails.medium.url,
                publishedAt: item.snippet.publishedAt,
                channelTitle: item.snippet.channelTitle
            }))
            console.log(`[YouTube] Fetched ${videos.length} videos successfully`)
            return videos
        } else {
            console.log('[YouTube] No videos found in response')
            return []
        }
    } catch (error) {
        console.error('[YouTube] Error fetching videos:', error.message)
        return []
    }
}

app.get("/kabar", async (req, res) => {
    // Prevent caching to ensure fresh YouTube data
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate')
    res.set('Pragma', 'no-cache')
    res.set('Expires', '0')
    
    // Fetch up to 10 most recent posts per category
    const categories = ['kabar', 'artikel', 'lainnya']
    const postsByCategory = {}
    const GetPostsByCategory = db.prepare("SELECT * FROM Posts WHERE Category = ? ORDER BY PostDate DESC LIMIT 10")
    for (const cat of categories) {
        postsByCategory[cat] = GetPostsByCategory.all(cat)
    }
    
    // Fetch YouTube videos for media section
    const youtubeVideos = await fetchYouTubeVideos()
    postsByCategory.media = youtubeVideos

    res.render("kabar", { postsByCategory })
})
app.get("/contact-us", (req, res) => {
    res.render("contact-us")
})

// userprofile route will be defined after `isLoggedIn` middleware is declared

app.get("/dashboard/overview", (req, res) => {
    try {
        const GetDonationCount = db.prepare("SELECT COUNT(*) as count FROM Donations")
        const donationCountResult = GetDonationCount.get()
        const donationCount = donationCountResult ? donationCountResult.count : 0

        const GetPostCount = db.prepare("SELECT COUNT(*) as count FROM Posts")
        const postCountResult = GetPostCount.get()
        const postCount = postCountResult ? postCountResult.count : 0

        const GetUserCount = db.prepare("SELECT COUNT(*) as count FROM Users")
        const userCountResult = GetUserCount.get()
        const userCount = userCountResult ? userCountResult.count : 0

        const GetChildrenCount = db.prepare("SELECT COUNT(*) as count FROM BiodataAnak")
        const childrenCountResult = GetChildrenCount.get()
        const childrenCount = childrenCountResult ? childrenCountResult.count : 0

        // Fetch recent admin logs to show in the Overview -> Recent Activity
        const GetAdminLogs = db.prepare("SELECT * FROM AdminLogs ORDER BY ActionDate DESC LIMIT 10")
        const adminLogs = GetAdminLogs.all() || []

        return res.render("dashboard/overview", { donationCount, postCount, userCount, childrenCount, adminLogs })

    } catch (err) {
        console.error("Error loading dashboard overview:", err)
        return res.render("dashboard/overview", { donationCount: 0, postCount: 0, userCount: 0, childrenCount: 0, adminLogs: [] })
    }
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

app.get("/dashboard/data-donasi", isAdmin, (req, res) => {
    res.render("dashboard/data-donasi")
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

        // Log admin action: added family data (anak or pengasuh)
        try { addAdminLog(req.user && req.user.username, 'Keluarga', 'Tambah') } catch (e) { /* ignore */ }
        res.redirect("/keluargaKami")
    } catch (err) {
        console.error("Database error:", err)
        errors.push("Terjadi kesalahan saat menyimpan data.")
        res.render("dashboard/tambah-data", { errors })
    }
})

// User profile route (requires login). Click or navigate to /userprofile to view.
app.get('/userprofile', isLoggedIn, (req, res) => {
    try {
        const GetUserStatement = db.prepare("SELECT * FROM Users WHERE ID = ?")
        const User = GetUserStatement.get(req.user.userid)

        const GetUserInfo = db.prepare("SELECT * FROM UserInfo WHERE UserID = ?")
        const userInfo = GetUserInfo.get(req.user.userid) || {}

        const GetUserPostCount = db.prepare("SELECT COUNT(*) as postCount FROM Posts WHERE Poster = ?")
        const postCountResult = GetUserPostCount.get(req.user.username)
        userInfo.postCount = postCountResult ? postCountResult.postCount : 0

        // Use the email stored in UserInfo (not Users table). If DonationContent stores a
        // "Jumlah: <number>" string, extract the numeric part before casting and summing.
        const GetUserDonationTotal = db.prepare(`
            SELECT SUM(
                CASE
                    WHEN DonationContent LIKE 'Jumlah:%' THEN CAST(TRIM(SUBSTR(DonationContent, 9)) AS INTEGER)
                    WHEN DonationContent GLOB '[0-9]*' THEN CAST(DonationContent AS INTEGER)
                    ELSE 0
                END
            ) as totalDonation
            FROM Donations
            WHERE DonorEmail = ?
        `)

        const donorEmail = (userInfo && userInfo.Email) ? userInfo.Email : null
        const donationTotalResult = donorEmail ? GetUserDonationTotal.get(donorEmail) : null
        userInfo.donationTotal = donationTotalResult ? donationTotalResult.totalDonation || 0 : 0

        return res.render('userprofile', { User, userInfo })
    } catch (err) {
        console.error('Error loading profile:', err)
        return res.render('userprofile', { User: null, userInfo: {} })
    }
});

app.post('/userprofile', isLoggedIn, (req, res) => {
    const { fullname, email, phone, address, userrole } = req.body
    try {
        const Check = db.prepare("SELECT ID FROM UserInfo WHERE UserID = ?")
        const existing = Check.get(req.user.userid)

        if (existing) {
            const Update = db.prepare(`UPDATE UserInfo SET UserRole = ?, Fullname = ?, Email = ?, Phone = ?, Address = ? WHERE UserID = ?`)
            Update.run(userrole || null, fullname || null, email || null, phone || null, address || null, req.user.userid)
        } else {
            const Insert = db.prepare(`INSERT INTO UserInfo (UserID, UserRole, Fullname, Email, Phone, Address) VALUES (?, ?, ?, ?, ?, ?)`)
            Insert.run(req.user.userid, userrole || null, fullname || null, email || null, phone || null, address || null)
        }

        return res.redirect('/userprofile')
    } catch (err) {
        console.error('Error saving profile info:', err)
        return res.status(500).send('Error saving profile information')
    }
})  




app.get("/dashboard/tambah-berita", isAdmin, (req, res) => {
    res.render("dashboard/tambah-berita")
})

app.get("/Kabar/:id", (req, res) => {
    const LookUpPostStatement = db.prepare("SELECT * FROM Posts WHERE ID = ?")
    const Post = LookUpPostStatement.get(req.params.id)

    if (!Post) {
        return res.redirect("/kabar")
    }
    // Fetch comments for this post
    const GetComments = db.prepare("SELECT * FROM PostComments WHERE PostID = ? ORDER BY CommentDate ASC")
    const Comments = GetComments.all(req.params.id)

    res.render("single-kabar", { Post, Comments })
})

// Handle posting a new comment (requires login)
app.post('/Kabar/:id/comment', isLoggedIn, (req, res) => {
    try {
        const commentText = (req.body.comment || '').toString()
        if (!commentText.trim()) {
            return res.redirect(`/Kabar/${req.params.id}`)
        }

        // Sanitize comment to plain text (no tags allowed)
        const safeComment = SanitizeHTML(commentText.trim(), { allowedTags: [], allowedAttributes: {} })

        const InsertComment = db.prepare(`
            INSERT INTO PostComments (PostID, CommenterUsername, CommentText, CommentDate)
            VALUES (?, ?, ?, ?)
        `)

        InsertComment.run(req.params.id, req.user.username, safeComment, new Date().toISOString())

        // Redirect back to the post and jump to comments
        return res.redirect(`/Kabar/${req.params.id}#comments`)
    } catch (err) {
        console.error('Error saving comment:', err)
        return res.redirect(`/Kabar/${req.params.id}`)
    }
})

function postValidation(req) {
    const errors = [];

    if (typeof req.body.judul !== "string" || !req.body.judul.trim()) {
        errors.push("Judul wajib diisi.");
    }

    if (typeof req.body.isi !== "string" || !req.body.isi.trim()) {
        errors.push("Isi berita wajib diisi.");
    }

    if (errors.length) return errors;

    // sanitize title: plain text only
    req.body.judul = SanitizeHTML(req.body.judul.trim(), {
        allowedTags: [],
        allowedAttributes: {}
    });

    // sanitize content: controlled HTML
    req.body.isi = sanitizePostContent(req.body.isi.trim());

    return errors;
}

function sanitizePostContent(html) {
    return SanitizeHTML(html, {
        allowedTags: [
            'p', 'br',
            'b', 'i', 'em', 'strong', 'u',
            'span',
            'ul', 'ol', 'li',
            'img',
            'h1','h2','h3','h4'
        ],
        allowedAttributes: {
            'span': ['style'],
            'img': ['src', 'alt', 'loading', 'decoding']
        },
        allowedStyles: {
            'span': {
                'font-size': [/^\d+(px|em|rem)$/]
            }
        },
        transformTags: {
            img: (tagName, attribs) => {
                attribs = attribs || {};

                // ONLY allow images from your uploads folder
                if (!attribs.src || !attribs.src.startsWith('/uploads/posts/')) {
                    return { tagName: false };
                }

                attribs.loading = 'lazy';
                attribs.decoding = 'async';

                return { tagName: 'img', attribs: attribs };

            }
        }
    });
}



app.post("/dashboard/tambah-berita", isAdmin, upload.single('thumbnail'), (req, res) => {
    const errors = postValidation(req)

    if (errors.length) {
        return res.render("dashboard/tambah-berita", {errors})
    }

    // Save to DB (thumbnail is optional; multer stores buffer)
    const InsertPostStatement = db.prepare("INSERT INTO Posts (Title, Content, Category, Thumbnail, PostDate, Poster) VALUES (?, ?, ?, ?, ?, ?)")
    // Set PostDate automatically (ISO 8601). Ignore any client-supplied tanggal.
    const postDate = new Date().toISOString();

    const thumbnailBuffer = req.file ? req.file.buffer : null
    // Debug: log whether content contains inline data URLs (helpful if images get stripped)
    try {
        const containsDataImage = typeof req.body.isi === 'string' && req.body.isi.indexOf('data:image') !== -1
        console.log('/dashboard/tambah-berita content length:', typeof req.body.isi === 'string' ? req.body.isi.length : 0, 'contains data:image:', containsDataImage)
    } catch (e) {
        console.error('Failed to inspect post content for data:image', e)
    }

    const result = InsertPostStatement.run(
        req.body.judul,
        req.body.isi,
        req.body.kategori,
        thumbnailBuffer,
        postDate,
        req.user.username
    )

    try { addAdminLog(req.user && req.user.username, 'Kabar', 'Tambah') } catch (e) { /* ignore */ }

    // Redirect to the new post if created, otherwise to the list page.
    if (result && result.lastInsertRowid) {
        return res.redirect(`/Kabar/${result.lastInsertRowid}`)
    }
    return res.redirect('/kabar')
})


const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'public', 'uploads', 'posts');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const inlineStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads/posts');
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const name = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, name + ext);
    }
});

const uploadInline = multer({
    storage: inlineStorage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
            return cb(new Error('Only images allowed'));
        }
        cb(null, true);
    }
});

app.post(
    '/dashboard/upload-inline-image',
    isAdmin,
    uploadInline.single('image'),
    (req, res) => {
        if (!req.file) {
            return res.status(400).json({ error: 'No image uploaded' });
        }

        const fileUrl = `/uploads/posts/${req.file.filename}`;
        console.log('Image uploaded successfully:', fileUrl);
        res.json({ url: fileUrl });
    },
    (err, req, res, next) => {
        console.error('Upload error:', err);
        res.status(400).json({ error: err.message || 'Upload failed' });
    }
);







app.get("/edit-kabar/:id", isAdmin, (req, res) => {
    const LookUpPostStatement = db.prepare("SELECT * FROM Posts WHERE ID = ?")
    const Post = LookUpPostStatement.get(req.params.id)

    if (!Post) {
        return res.redirect("/kabar")
    }

    // Check if the logged-in user is the poster or is an admin
    if (Post.Poster !== req.user.username && String(req.user.isadmin || '').toUpperCase() !== 'YES') {
        return res.redirect("/kabar")
    }

    res.render("dashboard/edit-kabar", { Post })
})

app.post("/edit-kabar/:id", isAdmin, upload.single('thumbnail'), (req, res) => {
    const LookUpPostStatement = db.prepare("SELECT * FROM Posts WHERE ID = ?")
    const Post = LookUpPostStatement.get(req.params.id)

    if (!Post) {
        return res.redirect("/kabar")
    }

    // Check if the logged-in user is the poster or is an admin
    if (Post.Poster !== req.user.username && String(req.user.isadmin || '').toUpperCase() !== 'YES') {
        return res.redirect("/kabar")
    }

    const errors = postValidation(req)

    if (errors.length) {
        return res.render("dashboard/edit-kabar", { errors, Post })
    }

    try {
        const UpdatePostStatement = db.prepare("UPDATE Posts SET Title = ?, Content = ?, Category = ?, Thumbnail = ?, UpdateDate = ?, Updater = ? WHERE ID = ?")
        const updateDate = new Date().toISOString();
        // Use new thumbnail if uploaded, otherwise keep existing one
        const thumbnailBuffer = req.file ? req.file.buffer : Post.Thumbnail;
        UpdatePostStatement.run(
            req.body.judul,
            req.body.isi,
            req.body.kategori,
            thumbnailBuffer,
            updateDate,
            req.user.username,
            req.params.id
        )

        try { addAdminLog(req.user && req.user.username, 'Kabar', 'Edit') } catch (e) { /* ignore */ }
        res.redirect(`/Kabar/${req.params.id}`)
    } catch (err) {
        console.error("Database error:", err)
        errors.push("Terjadi kesalahan saat memperbarui berita.")
        res.render("dashboard/edit-kabar", { errors, Post })
    }
})


// Delete post (and its comments). Allowed for the original poster or an admin.
app.post('/delete-kabar/:id', isLoggedIn, (req, res) => {
    try {
        const LookUpPostStatement = db.prepare("SELECT * FROM Posts WHERE ID = ?")
        const Post = LookUpPostStatement.get(req.params.id)

        if (!Post) {
            return res.redirect('/kabar')
        }

        // Only allow deletion by the poster or by an admin
        if (Post.Poster !== req.user.username && String(req.user.isadmin || '').toUpperCase() !== 'YES') {
            return res.redirect('/kabar')
        }

        const DeleteComments = db.prepare("DELETE FROM PostComments WHERE PostID = ?")
        const DeletePost = db.prepare("DELETE FROM Posts WHERE ID = ?")

        // Use a transaction to ensure both deletes apply together
        const runDelete = db.transaction((id) => {
            DeleteComments.run(id)
            DeletePost.run(id)
        })

        runDelete(req.params.id)

        try { addAdminLog(req.user && req.user.username, 'Kabar', 'Hapus') } catch (e) { /* ignore */ }

        return res.redirect('/kabar')
    } catch (err) {
        console.error('Error deleting post:', err)
        return res.redirect(`/Kabar/${req.params.id}`)
    }
})






    
    




app.post('/contact-us', (req, res) => {
    // Accept form submissions in either JSON or urlencoded form
    const data = req.body || {};
    const { fullname, email, message } = data;
    console.log('Contact form received:', { fullname, email, message });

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

// Admin: handle dashboard donation data submission (save donor records)
app.post('/dashboard/data-donasi', isAdmin, upload.single('photo'), (req, res) => {
    const errors = [];
    const { name, tanggal, email, phone, kategori, jumlah, barang, notes } = req.body || {};
    const photoBuffer = req.file ? req.file.buffer : null;

    // Basic validation
    if (typeof name !== 'string' || !name.trim()) errors.push('Nama donatur wajib diisi.');
    if (!tanggal) errors.push('Tanggal donasi wajib diisi.');
    const validCategories = ['Transfer', 'Langsung', 'BarangFisik', 'Lainnya'];
    if (!kategori || !validCategories.includes(kategori)) errors.push('Kategori tidak valid.');

    if (kategori === 'Transfer' || kategori === 'Langsung') {
        const num = parseFloat(jumlah);
        if (isNaN(num) || num <= 0) errors.push('Jumlah donasi harus angka lebih besar dari 0.');
    }

    if (kategori === 'BarangFisik') {
        if (typeof barang !== 'string' || !barang.trim()) errors.push('Jenis barang donasi wajib diisi.');
    }

    if (errors.length) {
        return res.render('dashboard/data-donasi', { errors });
    }

    // Sanitize inputs
    const safeName = SanitizeHTML((name || '').trim(), { allowedTags: [], allowedAttributes: {} });
    const safeEmail = SanitizeHTML((email || '').trim(), { allowedTags: [], allowedAttributes: {} });
    const safePhone = SanitizeHTML((phone || '').trim(), { allowedTags: [], allowedAttributes: {} });
    const safeBarang = SanitizeHTML((barang || '').trim(), { allowedTags: [], allowedAttributes: {} });

    // Compose DonationContent depending on category
    let donationContent = '';
    if (kategori === 'Transfer' || kategori === 'Langsung') {
        donationContent = `Jumlah: ${jumlah}`;
    } else if (kategori === 'BarangFisik') {
        donationContent = safeBarang;
    } else {
        donationContent = (jumlah && String(jumlah).trim()) || safeBarang || '';
    }

    const message = SanitizeHTML((notes || '').trim(), { allowedTags: [], allowedAttributes: {} });

    const donationDate = tanggal || new Date().toISOString();

    try {
        const InsertDonation = db.prepare(`
            INSERT INTO Donations (DonationContent, DonorName, DonorEmail, DonorPhone, Message, DonationDate, Category, BuktiDonasi)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);

        InsertDonation.run(
            donationContent || null,
            safeName || null,
            safeEmail || null,
            safePhone || null,
            message || null,
            donationDate,
            kategori,
            photoBuffer
        );

        try { addAdminLog(req.user && req.user.username, 'Donasi', 'Tambah') } catch (e) { /* ignore */ }

        // Redirect back with a success flag
        return res.redirect('/dashboard/overview?donation=success');
    } catch (err) {
        console.error('Error saving donation:', err);
        errors.push('Terjadi kesalahan saat menyimpan data donasi.');
        return res.render('dashboard/data-donasi', { errors });
    }
});

// Get donation list (admin only)
app.get('/dashboard/list-donasi', isAdmin, (req, res) => {
    try {
        const GetAllDonations = db.prepare("SELECT * FROM Donations ORDER BY DonationDate DESC");
        const donations = GetAllDonations.all();

        // Calculate stats
        const GetTotalDonations = db.prepare("SELECT COUNT(*) as count FROM Donations");
        const totalDonations = GetTotalDonations.get().count;

        const GetTotalDonors = db.prepare("SELECT COUNT(DISTINCT DonorName) as count FROM Donations WHERE DonorName IS NOT NULL");
        const totalDonors = GetTotalDonors.get().count;

        const GetMonetaryDonations = db.prepare("SELECT COUNT(*) as count FROM Donations WHERE Category IN ('Transfer', 'Langsung')");
        const monetaryDonations = GetMonetaryDonations.get().count;

        res.render('dashboard/list-donasi', { 
            donations, 
            totalDonations, 
            totalDonors, 
            monetaryDonations 
        });
    } catch (err) {
        console.error('Error fetching donations:', err);
        return res.status(500).send('Terjadi kesalahan saat mengambil data donasi');
    }
});

// Delete donation (admin only)
app.delete('/dashboard/data-donasi/:id', isAdmin, (req, res) => {
    try {
        const { id } = req.params;
        
        // Verify donation exists
        const GetDonation = db.prepare("SELECT * FROM Donations WHERE ID = ?");
        const donation = GetDonation.get(id);

        if (!donation) {
            return res.status(404).json({ error: 'Donasi tidak ditemukan' });
        }

        // Delete the donation
        const DeleteDonation = db.prepare("DELETE FROM Donations WHERE ID = ?");
        DeleteDonation.run(id);

        try { addAdminLog(req.user && req.user.username, 'Donasi', 'Hapus') } catch (e) { /* ignore */ }

        return res.status(200).json({ success: true, message: 'Donasi berhasil dihapus' });
    } catch (err) {
        console.error('Error deleting donation:', err);
        return res.status(500).json({ error: 'Terjadi kesalahan saat menghapus donasi' });
    }
});

// Serve donation photos
app.get('/photo/donation/:id', (req, res) => {
    try {
        const { id } = req.params;
        const GetDonationPhoto = db.prepare("SELECT BuktiDonasi FROM Donations WHERE ID = ?");
        const result = GetDonationPhoto.get(id);

        if (!result || !result.BuktiDonasi) {
            return res.status(404).send('Foto tidak ditemukan');
        }

        res.set('Content-Type', 'image/jpeg');
        res.send(result.BuktiDonasi);
    } catch (err) {
        console.error('Error fetching donation photo:', err);
        return res.status(500).send('Terjadi kesalahan saat mengambil foto');
    }
});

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
// Serve post thumbnails (Posts.Thumbnail blobs)
app.get('/photo/post/:id', (req, res) => {
    try {
        const stmt = db.prepare('SELECT Thumbnail FROM Posts WHERE ID = ?')
        const result = stmt.get(req.params.id)
        if (!result || !result.Thumbnail) return res.status(404).send('Thumbnail not found')

        const raw = result.Thumbnail
        const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(raw, 'binary')

        let mime = 'image/jpeg'
        if (buf.length >= 2) {
            if (buf[0] === 0x89 && buf[1] === 0x50) mime = 'image/png'
            else if (buf[0] === 0x47) mime = 'image/gif'
            else if (buf[0] === 0xFF && buf[1] === 0xD8) mime = 'image/jpeg'
        }

        res.setHeader('Content-Type', mime)
        res.send(buf)
    } catch (err) {
        console.error('Error serving post thumbnail:', err)
        res.status(500).send('Internal Server Error')
    }
})

app.get("/single-anak/:id", (req, res) => {
    const GetChildStatement = db.prepare("SELECT * FROM BiodataAnak WHERE ID = ?")
    const Child = GetChildStatement.get(req.params.id)
    if (!Child) return res.status(404).send("Child not found")
    res.render("single-anak", { Child })
})

app.get("/single-pengasuh/:id", (req, res) => {
    const GetCaretakerStatement = db.prepare("SELECT * FROM BiodataPengasuh WHERE ID = ?")
    const Caretaker = GetCaretakerStatement.get(req.params.id)
    if (!Caretaker) return res.status(404).send("Caretaker not found")
    res.render("single-pengasuh", { Caretaker })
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
        return res.render ("register", {errors})
    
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


// Global error handlers
process.on('uncaughtException', (error) => {
    console.error('[ERROR] Uncaught Exception:', error.message);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('[ERROR] Unhandled Rejection:', reason);
});

app.listen("3000", () => {
    console.log("Server's Up and Running");
});