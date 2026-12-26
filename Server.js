const path = require("node:path")
const fs = require("node:fs")
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true })
const jwtSecret = process.env.JWTOKENSECRET
if (!jwtSecret?.trim()) {
  throw new Error("Set JWTOKENSECRET in .env before starting the server.")
}
const { compile } = require("ejs")
const jswebtoken = require("jsonwebtoken")
const bcrypt = require("bcrypt")
const CookieParser = require("cookie-parser")
const express = require("express")
const multer = require("multer")
const SanitizeHTML = require("sanitize-html")
const familyRecords = require("./lib/family-records")
const { getFamilyDirectory } = require("./lib/family-directory")
const { getFamilyProfile } = require("./lib/family-profile")
const volumePath = process.env.RAILWAY_VOLUME_MOUNT_PATH
const databasePath = path.join(volumePath || __dirname, "BackendTgs.db")
const uploadsDir = volumePath
  ? path.join(volumePath, 'uploads', 'posts')
  : path.join(__dirname, 'public', 'uploads', 'posts')

if (process.env.RAILWAY_DEPLOYMENT_ID && !volumePath) {
  console.warn('No Railway volume attached. Database and uploaded images may be lost on redeployment.')
}
fs.mkdirSync(uploadsDir, { recursive: true })
const db = require("better-sqlite3")(databasePath)
console.log('Database path:', databasePath)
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
            UserRole TEXT,
            FOREIGN KEY (UserID) REFERENCES Users(ID)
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
            Action TEXT CHECK(Action IN('Kabar', 'Keluarga', 'Undefined')) NOT NULL DEFAULT 'Undefined',
            SubAction TEXT CHECK(SubAction IN('Tambah', 'Edit', 'Hapus', 'Undefined')) NOT NULL DEFAULT 'Undefined',
            ActionDate TEXT NOT NULL,
            FOREIGN KEY (AdminUsername) REFERENCES Users(Username)
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS NewsletterSubscribers(
            Email TEXT PRIMARY KEY NOT NULL
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS Donations(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            Name TEXT NOT NULL DEFAULT 'Hamba Allah',
            Address TEXT,
            Amount INTEGER NOT NULL CHECK(typeof(Amount) = 'integer' AND Amount > 0),
            Types TEXT NOT NULL DEFAULT '[]',
            DonationDate TEXT NOT NULL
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
ensureColumn('UserInfo', 'UserRole', 'UserRole TEXT')
ensureColumn('Donations', 'Types', "Types TEXT NOT NULL DEFAULT '[]'")
ensureColumn('Donations', 'DonationDate', "DonationDate TEXT NOT NULL DEFAULT ''")
familyRecords.addFamilyColumns(db)
//DB Setup Ends Here
// Admin logging helper
function addAdminLog(adminUsername, action = 'Undefined', subaction = 'Undefined') {
    try {
        const allowedActions = ['Kabar', 'Keluarga', 'Undefined']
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
// ============================================
// EXPRESS CONFIGURATION
// ============================================

app.set("view engine", "ejs")
app.set("views", path.join(__dirname, "views"))
// Disable view caching in non-production so edits show immediately
app.set('view cache', process.env.NODE_ENV === 'production')

// Middleware: Body parsing and static files
app.use(express.urlencoded({ extended: false }))
app.use(express.json())
app.use('/uploads/posts', express.static(uploadsDir))
app.use(express.static(path.join(__dirname, 'public')))

// Serve assets placed in `Resources/` (kept at repo root) under the same URL path.
// This keeps existing templates that reference `Resources/...` working without moving files.
app.use('/Resources', express.static(__dirname + '/Resources'))

// Multer configuration for file uploads
const upload = multer({ storage: multer.memoryStorage() })

// Note: Do not expose source files as static assets
// app.use(express.static("Main Stuff"))

app.use(CookieParser())

// ============================================
// MIDDLEWARE: AUTHENTICATION & LOCALS
// ============================================

/**
 * Decode JWT from cookies and set user context
 */
app.use(function (req, res, next) {
  res.locals.errors = []

  // Decode JWT from SimpleCookie
  try {
    const decoded = jswebtoken.verify(req.cookies.SimpleCookie, jwtSecret)
    req.user = decoded
  } catch (err) {
    req.user = false
  }

  res.locals.user = req.user
  next()
})

// ============================================
// AUTHENTICATION MIDDLEWARE (Helpers)
// ============================================

/**
 * Middleware: Check if user is logged in
 */
const isLoggedIn = (req, res, next) => {
  if (req.user) {
    return next()
  }
  return res.redirect("/login")
}

/**
 * Middleware: Check if user is admin
 */
const isAdmin = (req, res, next) => {
  // Accept 'YES' case-insensitively
  if (req.user && String(req.user.isadmin || '').toUpperCase() === 'YES') {
    return next()
  }
  return res.redirect("/login")
}

// ============================================
// PUBLIC ROUTES
// ============================================

/**
 * Root redirect: Send admins to dashboard, others to homepage
 */
app.get("/", (req, res) => {
  if (req.user && String(req.user.isadmin || '').toUpperCase() === 'YES') {
    return res.redirect("dashboard/overview")
  } else if (req.user) {
    return res.redirect("/homepage")
  }
  res.redirect("/homepage")
})

/**
 * Homepage
 */
app.get("/homepage", (req, res) => {
  // Get statistics from database
  const totalAnak = db.prepare(`SELECT COUNT(*) as count FROM BiodataAnak WHERE ${familyRecords.memberFilter('anak')}`).get().count
  const lulusAnak = db.prepare(`SELECT COUNT(*) as count FROM BiodataAnak WHERE ${familyRecords.memberFilter('alumni')}`).get().count
  const staffCounts = db.prepare(`
    SELECT
      SUM(CASE WHEN ${familyRecords.staffFilter('pengasuh')} THEN 1 ELSE 0 END) AS totalPengasuh,
      SUM(CASE WHEN ${familyRecords.staffFilter('guru')} THEN 1 ELSE 0 END) AS totalGuruKaryawan
    FROM BiodataPengasuh
  `).get()
  
  res.render("homepage", {
    totalAnak,
    lulusAnak,
    totalPengasuh: staffCounts.totalPengasuh,
    totalGuruKaryawan: staffCounts.totalGuruKaryawan
  })
})

/**
 * About page
 */
app.get("/about", (req, res) => {
  const caretakers = req.user?.isadmin?.toUpperCase() === "YES" ? db.prepare(`
    SELECT ID, Name, Position, (COALESCE(length(PHOTO), 0) > 0) AS hasPhoto
    FROM BiodataPengasuh
    ORDER BY ID DESC
    LIMIT 8
  `).all() : []
  const impact = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM BiodataAnak WHERE ${familyRecords.memberFilter('anak')}) AS children,
      (SELECT COUNT(*) FROM BiodataAnak WHERE ${familyRecords.memberFilter('alumni')}) AS graduates,
      (SELECT COUNT(*) FROM BiodataPengasuh) AS caretakers
  `).get()

  res.render("about", { caretakers, impact, newsletterStatus: req.query.newsletter || '' })
})

app.post("/about/newsletter", (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.redirect(303, '/about?newsletter=invalid#langganan')
  }

  db.prepare('INSERT INTO NewsletterSubscribers (Email) VALUES (?) ON CONFLICT(Email) DO NOTHING').run(email)
  return res.redirect(303, '/about?newsletter=registered#langganan')
})

/**
 * Open WhatsApp with the contact form message ready to send.
 */
app.post('/contact-us', (req, res) => {
  const { fullname, email, message } = req.body || {}
  if ([fullname, email, message].some(value => typeof value !== 'string' || !value.trim())) {
    return res.redirect(303, '/contact-us?invalid=1')
  }
  const text = [`Halo, saya ${fullname.trim()}.`, `Email: ${email.trim()}`, message.trim()].join('\n')
  return res.redirect(303, `https://wa.me/6285330745126?text=${encodeURIComponent(text)}`)
})

/**
 * Logout
 */
app.get("/logout", (req, res) => {
  res.clearCookie("SimpleCookie")
  res.redirect("/")
})

// ============================================
// NEWS/KABAR ROUTES (Public)
// ============================================

/**
 * YouTube API configuration
 */
const YOUTUBE_API_KEY = 'AIzaSyC9HvOSitn-ZpTjSKwN0IoFWV6cRwlFcS0'
const youtubeChannelIds = [...new Set((process.env.YOUTUBE_CHANNEL_IDS)
  .split(',').map(id => id.trim()).filter(id => /^UC[\w-]{22}$/.test(id)))]
const youtubeChannelCache = new Map()

/**
 * Fetch YouTube videos for media section
 */
async function fetchYouTubeChannel(channelId) {
  try {
    const url = new URL('https://www.googleapis.com/youtube/v3/search')
    url.search = new URLSearchParams({
      key: process.env.YOUTUBE_API_KEY || YOUTUBE_API_KEY,
      channelId, part: 'snippet', order: 'date', maxResults: '10', type: 'video'
    })
    const fetchFn = globalThis.fetch ?? (await import('node-fetch')).default
    const response = await fetchFn(url, { signal: AbortSignal.timeout(5000) })

    if (!response.ok) {
      console.error('[YouTube] Channel request failed:', response.status)
      return null
    }

    const data = await response.json()
    if (!Array.isArray(data.items)) return null
    return data.items.flatMap(({ id, snippet }) => {
      if (!/^[\w-]{11}$/.test(id?.videoId ?? '') || !snippet?.title) return []
      return [{
        id: id.videoId,
        title: snippet.title,
        thumbnail: snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url ||
          `https://i.ytimg.com/vi/${id.videoId}/hqdefault.jpg`,
        publishedAt: snippet.publishedAt,
        channelTitle: snippet.channelTitle
      }]
    })
  } catch {
    console.error('[YouTube] Could not load channel videos')
    return null
  }
}

async function fetchYouTubeVideos() {
  const results = await Promise.all(youtubeChannelIds.map(channelId => {
    const cached = youtubeChannelCache.get(channelId)
    if (cached && cached.expires > Date.now()) return cached.request
    const entry = { expires: Infinity }
    entry.request = fetchYouTubeChannel(channelId).then(videos => {
      entry.expires = Date.now() + (videos === null ? 60000 : 300000)
      return videos || []
    })
    youtubeChannelCache.set(channelId, entry)
    return entry.request
  }))
  const videosById = new Map(results.flat().map(video => [video.id, video]))
  return [...videosById.values()].sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0))
}

function kabarPage(requested, total) {
  const pages = Math.max(1, Math.ceil(total / 6))
  const page = typeof requested === 'string' && /^[1-9]\d{0,8}$/.test(requested) ? Number(requested) : 1
  return { page: Math.min(page, pages), pages }
}

/**
 * News/Kabar listing with YouTube videos
 */
app.get("/kabar", async (req, res) => {
  const countPosts = db.prepare('SELECT count(*) AS total FROM Posts WHERE Category = ?')
  const fetchPosts = db.prepare(`
    SELECT ID, Title, Poster, PostDate, coalesce(length(Thumbnail), 0) > 0 AS hasThumbnail
    FROM Posts WHERE Category = ? ORDER BY PostDate DESC, ID DESC LIMIT 6 OFFSET ?
  `)
  const sections = [['berita', 'kabar', 'Kabar Panti'], ['artikel', 'artikel', 'Artikel'], ['lainnya', 'lainnya', 'Lainnya']]
    .flatMap(([key, category, title]) => {
      const { total } = countPosts.get(category)
      if (category === 'lainnya' && !total) return []
      const pagination = kabarPage(req.query[key], total)
      return [{ key, title, ...pagination, items: fetchPosts.all(category, (pagination.page - 1) * 6) }]
    })
  const videos = await fetchYouTubeVideos()
  const media = kabarPage(req.query.media, videos.length)
  sections.splice(2, 0, {
    key: 'media', title: 'Dari Channel Kami', ...media, items: videos.slice((media.page - 1) * 6, media.page * 6)
  })
  const pageHref = (section, page) => {
    const params = new URLSearchParams()
    for (const item of sections) {
      const value = item === section ? page : item.page
      if (value > 1) params.set(item.key, value)
    }
    return '/kabar' + (params.size ? '?' + params : '') + '#' + section.key
  }
  res.render("kabar", { sections, pageHref })
})

/**
 * Single news article view
 */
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

/**
 * Post comment (requires login)
 */
app.post('/Kabar/:id/comment', isLoggedIn, (req, res) => {
  try {
    const commentText = (req.body.comment || '').toString()
    if (!commentText.trim()) {
      return res.redirect(`/Kabar/${req.params.id}`)
    }

    // Sanitize comment to plain text
    const safeComment = SanitizeHTML(commentText.trim(), { allowedTags: [], allowedAttributes: {} })

    const InsertComment = db.prepare(`
      INSERT INTO PostComments (PostID, CommenterUsername, CommentText, CommentDate)
      VALUES (?, ?, ?, ?)
    `)

    InsertComment.run(req.params.id, req.user.username, safeComment, new Date().toISOString())

    return res.redirect(`/Kabar/${req.params.id}#comments`)
  } catch (err) {
    console.error('Error saving comment:', err)
    return res.redirect(`/Kabar/${req.params.id}`)
  }
})

/**
 * Contact us page (form view)
 */
app.get("/contact-us", (req, res) => {
  let userInfo = {};
  if (req.user) {
    try {
      const GetUserInfo = db.prepare("SELECT * FROM UserInfo WHERE UserID = ?")
      userInfo = GetUserInfo.get(req.user.userid) || {}
    } catch (e) { /* ignore */ }
  }
  res.render("contact-us", { userInfo, invalid: req.query.invalid === '1' })
})

// ============================================
// USER PROFILE ROUTES (Login required)
// ============================================

/**
 * View user profile
 */
app.get('/userprofile', isLoggedIn, (req, res) => {
  try {
    const GetUserStatement = db.prepare("SELECT * FROM Users WHERE ID = ?")
    const User = GetUserStatement.get(req.user.userid)

    const GetUserInfo = db.prepare("SELECT * FROM UserInfo WHERE UserID = ?")
    const userInfo = GetUserInfo.get(req.user.userid) || {}

    const GetUserPostCount = db.prepare("SELECT COUNT(*) as postCount FROM Posts WHERE Poster = ?")
    const postCountResult = GetUserPostCount.get(req.user.username)
    userInfo.postCount = postCountResult ? postCountResult.postCount : 0

    return res.render('userprofile', { User, userInfo })
  } catch (err) {
    console.error('Error loading profile:', err)
    return res.render('userprofile', { User: null, userInfo: {} })
  }
})

/**
 * Update user profile
 */
app.post('/userprofile', isLoggedIn, (req, res) => {
  const { fullname, email, phone, address, userrole } = req.body
  try {
    db.prepare(`
      INSERT INTO UserInfo (UserID, UserRole, Fullname, Email, Phone, Address)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(UserID) DO UPDATE SET
        UserRole = excluded.UserRole,
        Fullname = excluded.Fullname,
        Email = excluded.Email,
        Phone = excluded.Phone,
        Address = excluded.Address
    `).run(req.user.userid, userrole || null, fullname || null, email || null, phone || null, address || null)

    return res.redirect('/userprofile')
  } catch (err) {
    console.error('Error saving profile info:', err)
    return res.status(500).send('Error saving profile information')
  }
})

// ============================================
// AUTHENTICATION ROUTES
// ============================================

/**
 * Login page
 */
app.get("/login", (req, res) => {
  res.render("login")
})

/**
 * Login submission
 */
app.post("/login", (req, res) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  const userChecked = username && password && db.prepare(
    "SELECT ID, Username, Password, IsAdmin FROM Users WHERE Username = ?"
  ).get(username)

  if (!userChecked || typeof userChecked.Password !== 'string' || !bcrypt.compareSync(password, userChecked.Password)) {
    return res.render("login", { errors: ["Invalid Username/Password"] })
  }

  const isAdmin = String(userChecked.IsAdmin || 'NO').trim().toUpperCase()
  const TokenValue = jswebtoken.sign({
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
    userid: userChecked.ID,
    username: userChecked.Username,
    isadmin: isAdmin
  }, jwtSecret)

  res.cookie("SimpleCookie", TokenValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: "strict",
    maxAge: 1000 * 60 * 60 * 24
  })

  if (isAdmin === 'YES') {
    res.redirect("/dashboard/overview")
  } else {
    res.redirect("/homepage")
  }
})

/**
 * Register page
 */
app.get("/register", (req, res) => {
  res.render("register")
})

/**
 * Register submission
 */
app.post("/register", (req, res) => {
  const errors = []

  if (typeof req.body.username !== "string") req.body.username = ""
  if (typeof req.body.password !== "string") req.body.password = ""

  req.body.username = req.body.username.trim()

  if (!req.body.username) errors.push("Enter Username")
  if (req.body.username && req.body.username.length < 3) errors.push("Min 3 Char")
  if (req.body.username && req.body.username.length > 15) errors.push("Max 10 Char")
  if (req.body.username && !req.body.username.match(/^[a-zA-Z0-9_]+$/)) errors.push("Letters and Numbers Only")

  if (errors.length) {
    return res.render("register", { errors })
  } else {
    const Salt = bcrypt.genSaltSync(10)
    req.body.password = bcrypt.hashSync(req.body.password, Salt)

    const InsertStatement = db.prepare("INSERT INTO Users (Username, Password) VALUES (?, ?)")
    const result = InsertStatement.run(req.body.username, req.body.password)

    const LookUpStatement = db.prepare("SELECT * FROM Users WHERE ROWID = ?")
    const SimpleCookie = LookUpStatement.get(result.lastInsertRowid)

    const TokenValue = jswebtoken.sign({
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
      userid: SimpleCookie.ID,
      username: SimpleCookie.Username,
      isadmin: String(SimpleCookie.IsAdmin || 'NO').toUpperCase()
    }, jwtSecret)

    res.cookie("SimpleCookie", TokenValue, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: "strict",
      maxAge: 1000 * 60 * 60 * 24
    })

    res.redirect("/homepage")
  }
})

// ============================================
// DASHBOARD ROUTES (Admin only)
// ============================================

const donationListPath = '/dashboard/data-donasi'
const donationTypes = [
  'Donasi Tetap',
  'Donasi Tidak Tetap',
  'Bayar di Kantor Panti',
  'Ambil/Jemput Donasi',
  'Transfer / QRIS'
]
const rupiahFormatter = new Intl.NumberFormat('id-ID')
const formatDonation = amount => `Rp ${rupiahFormatter.format(amount)}`
const isValidDonationDate = date => {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(`${date}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}
const formatDonationDate = date => isValidDonationDate(date)
  ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00.000Z`))
  : '–'
const todayDate = () => {
  const now = new Date()
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')
}

app.get('/donasi', (req, res) => {
  const donations = db.prepare('SELECT ID, Name, Address, Amount, DonationDate FROM Donations ORDER BY ID DESC LIMIT 10').all()
  res.render('donasi', { donations, formatDonation, formatDonationDate, paymentUrl: process.env.DONATION_PAYMENT_URL?.trim() || '' })
})

app.get(donationListPath, isAdmin, (req, res) => {
  const donations = db.prepare('SELECT * FROM Donations ORDER BY ID DESC').all()
    .map(donation => ({ ...donation, Types: JSON.parse(donation.Types) }))
  res.set('Cache-Control', 'no-store').render('dashboard/data-donasi', {
    donations, formatDonation, formatDonationDate, saved: req.query.tersimpan === '1', deleted: req.query.terhapus === '1'
  })
})

function donationForm(res, record = null, values = record
  ? { ...record, Types: JSON.parse(record.Types) }
  : { Name: 'Hamba Allah', Address: '', Amount: '', Types: [], DonationDate: todayDate() }, errors = []) {
  return res.set('Cache-Control', 'no-store').status(errors.length ? 422 : 200)
    .render('dashboard/form-donasi', { record, values, errors, donationTypes })
}

function findDonation(req, res, next) {
  if (!/^[1-9]\d*$/.test(req.params.id)) return res.sendStatus(404)
  const record = db.prepare('SELECT * FROM Donations WHERE ID = ?').get(req.params.id)
  if (!record) return res.sendStatus(404)
  res.locals.donationRecord = record
  next()
}

function saveDonation(req, res) {
  const record = res.locals.donationRecord
  const { name, address, amount, types, date } = req.body ?? {}
  const selectedTypes = types === undefined ? [] : [types].flat()
  const values = {
    Name: typeof name === 'string' ? name.trim() || 'Hamba Allah' : 'Hamba Allah',
    Address: typeof address === 'string' ? address.trim() : '',
    Amount: typeof amount === 'string' ? amount.trim() : '',
    DonationDate: typeof date === 'string' ? date.trim() : '',
    Types: donationTypes.filter(type => selectedTypes.includes(type))
  }
  const errors = []
  if (selectedTypes.some(type => !donationTypes.includes(type))) errors.push('Pilih keterangan donasi yang tersedia.')
  if (values.Name.length > 150 || (name !== undefined && typeof name !== 'string')) errors.push('Nama maksimal 150 karakter.')
  if (values.Address.length > 250 || (address !== undefined && typeof address !== 'string')) errors.push('Alamat maksimal 250 karakter.')
  if (!isValidDonationDate(values.DonationDate)) errors.push('Masukkan tanggal donasi yang valid.')
  const amountNumber = Number(values.Amount)
  if (!/^\d+$/.test(values.Amount) || !Number.isSafeInteger(amountNumber) || amountNumber <= 0) {
    errors.push('Masukkan jumlah donasi dalam rupiah bulat yang lebih besar dari nol.')
  }
  if (errors.length) return donationForm(res, record, values, errors)

  const fields = [values.Name, values.Address || null, amountNumber, JSON.stringify(values.Types), values.DonationDate]
  const result = record
    ? db.prepare('UPDATE Donations SET Name = ?, Address = ?, Amount = ?, Types = ?, DonationDate = ? WHERE ID = ?').run(...fields, record.ID)
    : db.prepare('INSERT INTO Donations (Name, Address, Amount, Types, DonationDate) VALUES (?, ?, ?, ?, ?)').run(...fields)
  if (!result.changes) return res.sendStatus(404)
  return res.redirect(303, `${donationListPath}?tersimpan=1`)
}

app.get('/dashboard/tambah-donasi', isAdmin, (req, res) => donationForm(res))
app.post('/dashboard/tambah-donasi', isAdmin, saveDonation)
app.get(`${donationListPath}/:id/edit`, isAdmin, findDonation, (req, res) => donationForm(res, res.locals.donationRecord))
app.post(`${donationListPath}/:id/edit`, isAdmin, findDonation, saveDonation)
app.post(`${donationListPath}/:id/delete`, isAdmin, findDonation, (req, res) => {
  if (req.body?.confirmation !== 'hapus') return res.status(422).send('Konfirmasi penghapusan diperlukan.')
  const result = db.prepare('DELETE FROM Donations WHERE ID = ?').run(res.locals.donationRecord.ID)
  if (!result.changes) return res.sendStatus(404)
  return res.redirect(303, `${donationListPath}?terhapus=1`)
})

/**
 * Dashboard overview
 */
app.get("/dashboard/overview", isAdmin, (req, res) => {
  try {
    const postCount = db.prepare("SELECT COUNT(*) as count FROM Posts").get().count
    const userCount = db.prepare("SELECT COUNT(*) as count FROM Users").get().count
    const GetChildrenCount = db.prepare(`SELECT COUNT(*) as count FROM BiodataAnak WHERE ${familyRecords.memberFilter('anak')}`)
    const childrenCountResult = GetChildrenCount.get()
    const childrenCount = childrenCountResult ? childrenCountResult.count : 0
    const alumniCount = db.prepare(`SELECT COUNT(*) as count FROM BiodataAnak WHERE ${familyRecords.memberFilter('alumni')}`).get().count

    const GetAdminLogs = db.prepare("SELECT * FROM AdminLogs ORDER BY ActionDate DESC LIMIT 10")
    const adminLogs = GetAdminLogs.all() || []

    return res.render("dashboard/overview", { postCount, userCount, childrenCount, alumniCount, adminLogs })
  } catch (err) {
    console.error("Error loading dashboard overview:", err)
    return res.render("dashboard/overview", { postCount: 0, userCount: 0, childrenCount: 0, alumniCount: 0, adminLogs: [] })
  }
})

/**
 * Legacy admin dashboard redirect
 */
app.get('/admindashboard', isAdmin, (req, res) => {
  return res.redirect('/dashboard/overview')
})

// ============================================
// ADMIN NEWS/KABAR ROUTES
// ============================================

/**
 * Add news page
 */
const newPostCategories = { kabar: 'Kabar Panti', artikel: 'Artikel', lainnya: 'Lainnya' }

app.get("/dashboard/tambah-berita", isAdmin, (req, res) => {
  res.render("dashboard/tambah-berita", { categories: newPostCategories, draft: {} })
})

/**
 * Add news submission
 */
app.post("/dashboard/tambah-berita", isAdmin, upload.single('thumbnail'), (req, res) => {
  const errors = postValidation(req)
  const { judul, isi, kategori } = req.body
  if (typeof kategori !== 'string' || !Object.hasOwn(newPostCategories, kategori)) {
    errors.push('Pilih kategori publikasi yang tersedia.')
  }

  if (errors.length) {
    const draft = {
      judul: typeof judul === 'string' ? judul : '',
      isi: typeof isi === 'string' ? sanitizePostContent(isi) : '',
      kategori
    }
    return res.status(422).render("dashboard/tambah-berita", { errors, categories: newPostCategories, draft })
  }

  const InsertPostStatement = db.prepare("INSERT INTO Posts (Title, Content, Category, Thumbnail, PostDate, Poster) VALUES (?, ?, ?, ?, ?, ?)")
  const postDate = new Date().toISOString()

  const thumbnailBuffer = req.file ? req.file.buffer : null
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

  if (result && result.lastInsertRowid) {
    return res.redirect(`/Kabar/${result.lastInsertRowid}`)
  }
  return res.redirect('/kabar')
})

/**
 * Edit news page
 */
app.get("/edit-kabar/:id", isAdmin, (req, res) => {
  const LookUpPostStatement = db.prepare("SELECT * FROM Posts WHERE ID = ?")
  const Post = LookUpPostStatement.get(req.params.id)

  if (!Post) {
    return res.redirect("/kabar")
  }

  if (Post.Poster !== req.user.username && String(req.user.isadmin || '').toUpperCase() !== 'YES') {
    return res.redirect("/kabar")
  }

  res.render("dashboard/edit-kabar", { Post })
})

/**
 * Edit news submission
 */
app.post("/edit-kabar/:id", isAdmin, upload.single('thumbnail'), (req, res) => {
  const LookUpPostStatement = db.prepare("SELECT * FROM Posts WHERE ID = ?")
  const Post = LookUpPostStatement.get(req.params.id)

  if (!Post) {
    return res.redirect("/kabar")
  }

  if (Post.Poster !== req.user.username && String(req.user.isadmin || '').toUpperCase() !== 'YES') {
    return res.redirect("/kabar")
  }

  const errors = postValidation(req)

  if (errors.length) {
    return res.render("dashboard/edit-kabar", { errors, Post })
  }

  try {
    const UpdatePostStatement = db.prepare("UPDATE Posts SET Title = ?, Content = ?, Category = ?, Thumbnail = ?, UpdateDate = ?, Updater = ? WHERE ID = ?")
    const updateDate = new Date().toISOString()
    const thumbnailBuffer = req.file ? req.file.buffer : Post.Thumbnail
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

/**
 * Delete news post (requires login - poster or admin)
 */
app.post('/delete-kabar/:id', isLoggedIn, (req, res) => {
  try {
    const LookUpPostStatement = db.prepare("SELECT * FROM Posts WHERE ID = ?")
    const Post = LookUpPostStatement.get(req.params.id)

    if (!Post) {
      return res.redirect('/kabar')
    }

    if (Post.Poster !== req.user.username && String(req.user.isadmin || '').toUpperCase() !== 'YES') {
      return res.redirect('/kabar')
    }

    const DeleteComments = db.prepare("DELETE FROM PostComments WHERE PostID = ?")
    const DeletePost = db.prepare("DELETE FROM Posts WHERE ID = ?")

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

// ============================================
// POST CONTENT VALIDATION & SANITIZATION
// ============================================

/**
 * Validate news post data
 */
function postValidation(req) {
  const errors = []

  if (typeof req.body.judul !== "string" || !req.body.judul.trim()) {
    errors.push("Judul wajib diisi.")
  }

  if (typeof req.body.isi !== "string" || !req.body.isi.trim()) {
    errors.push("Isi berita wajib diisi.")
  }

  if (errors.length) return errors

  // Sanitize title: plain text only
  req.body.judul = SanitizeHTML(req.body.judul.trim(), {
    allowedTags: [],
    allowedAttributes: {}
  })

  // Sanitize content: controlled HTML
  req.body.isi = sanitizePostContent(req.body.isi.trim())

  return errors
}

/**
 * Sanitize post content - allow controlled HTML tags
 */
function sanitizePostContent(html) {
  return SanitizeHTML(html, {
    allowedTags: [
      'p', 'br',
      'b', 'i', 'em', 'strong', 'u',
      'span',
      'ul', 'ol', 'li',
      'img',
      'h1', 'h2', 'h3', 'h4'
    ],
    allowedAttributes: {
      'span': ['style'],
      'img': ['src', 'alt', 'loading', 'decoding']
    },
    allowedStyles: {
      'span': {
        'font-size': [/^\d+(px|em|rem)$/],
        'font-family': [/^(?:Arial, sans-serif|Calibri, sans-serif|Verdana, sans-serif|Georgia, serif|'Times New Roman', Times, serif|'Courier New', monospace)$/]
      }
    },
    transformTags: {
      div: 'p',
      img: (tagName, attribs) => {
        attribs = attribs || {}

        // Only allow images from uploads folder
        if (!attribs.src || !attribs.src.startsWith('/uploads/posts/')) {
          return { tagName: false }
        }

        attribs.loading = 'lazy'
        attribs.decoding = 'async'

        return { tagName: 'img', attribs: attribs }
      }
    }
  })
}



// ============================================
// ADMIN DASHBOARD FAMILY ROUTES
// ============================================

const uploadFamilyPhotos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, fields: 150, files: familyRecords.maxNewDocuments + 1 }
}).fields([
  { name: 'photo', maxCount: 1 },
  ...Array.from({ length: familyRecords.maxNewDocuments }, (_, index) => ({ name: `documentImage${index}`, maxCount: 1 }))
])

function familyForm(res, { category, type, record = null, values, errors = [], descriptions = [] }) {
  const [firstYear, lastYear] = familyRecords.yearLimits()
  return res.set('Cache-Control', 'no-store').status(errors.length ? 422 : 200).render('dashboard/tambah-data', {
    category, type, record, values: values ?? familyRecords.formValues(type, record), errors,
    recordTypes: familyRecords.recordTypes, firstYear, lastYear, managementTerm: familyRecords.managementTerm,
    documents: record ? familyRecords.listDocuments(db, type, record.ID) : [],
    descriptions, maxNewDocuments: familyRecords.maxNewDocuments
  })
}

app.get('/dashboard/data-keluarga', isAdmin, (req, res) => {
  const category = req.query.kategori ?? 'anak'
  const type = familyRecords.getRecordType(category)
  if (!type) return res.sendStatus(404)
  const records = db.prepare(`
    SELECT ID, Name, DisplayOrder${type.staffRole ? ', StaffStatus' : ''}
    FROM ${type.table} WHERE ${familyRecords.recordFilter(category)}
    ORDER BY ${familyRecords.familyDisplayOrder(Boolean(type.staffRole))}
  `).all()
  res.set('Cache-Control', 'no-store').render('dashboard/data-keluarga', {
    category, records, recordTypes: familyRecords.recordTypes, saved: req.query.tersimpan === '1'
  })
})

app.get('/dashboard/tambah-data', isAdmin, (req, res) => {
  const category = req.query.kategori ?? 'anak'
  const type = familyRecords.getRecordType(category)
  if (!type) return res.sendStatus(404)
  familyForm(res, { category, type })
})

function findFamilyRecord(req, res, next) {
  const category = req.params.category
  const type = familyRecords.getRecordType(category)
  if (!type || !/^[1-9]\d*$/.test(req.params.id)) return res.sendStatus(404)
  const record = db.prepare(`SELECT * FROM ${type.table} WHERE ID = ? ${type.memberCategory ? 'AND ' + familyRecords.memberFilter(category) : ''}`).get(req.params.id)
  if (!record) return res.sendStatus(404)
  const actualCategory = type.staffRole ? familyRecords.staffCategory(record.StaffRole) : category
  res.locals.familyRecord = { category: actualCategory, type: familyRecords.getRecordType(actualCategory), record }
  next()
}

app.get('/dashboard/data-keluarga/:category/:id/edit', isAdmin, findFamilyRecord, (req, res) => {
  const { category, type, record } = res.locals.familyRecord
  const target = familyRecords.getRecordType(req.query.pindah)
  if (type.memberCategory && target?.memberCategory && target !== type) {
    return familyForm(res, { category: target.memberCategory, type: target, record })
  }
  familyForm(res, { category, type, record })
})

function saveFamilyForm(req, res, next) {
  uploadFamilyPhotos(req, res, uploadError => {
    const source = res.locals.familyRecord
    const target = familyRecords.getRecordType(req.query.pindah)
    const category = source?.type.memberCategory && target?.memberCategory ? target.memberCategory : source?.category ?? req.query.kategori ?? 'anak'
    const type = familyRecords.getRecordType(category)
    if (!type) return res.sendStatus(404)

    const record = res.locals.familyRecord?.record
    const { values, errors } = familyRecords.parseRecord(type, req.body)
    if (uploadError) {
      if (!(uploadError instanceof multer.MulterError)) return next(uploadError)
      errors.push(uploadError.code === 'LIMIT_FILE_SIZE' ? 'Ukuran setiap gambar maksimal 5 MB.' : 'Unggahan gambar atau jumlah isian tidak valid.')
    }
    const photo = req.files?.photo?.[0]?.buffer
    if (photo && !familyRecords.imageType(photo)) errors.push('Foto harus berupa JPEG, PNG, atau WebP.')
    const { documents, descriptions, errors: documentErrors } = familyRecords.parseDocuments(req.body, req.files)
    errors.push(...documentErrors)
    if (errors.length) return familyForm(res, { category, type, record, values, errors, descriptions })

    try {
      const removals = record ? [req.body?.removeDocuments].flat().filter(id => typeof id === 'string' && /^[1-9]\d*$/.test(id)) : []
      const result = db.transaction(() => {
        const saved = familyRecords.saveRecord(db, type, values, { id: record?.ID, photo, username: req.user.username, sourceCategory: source?.category })
        if (saved.changes) familyRecords.saveDocuments(db, type, record?.ID ?? saved.lastInsertRowid, documents, removals)
        return saved
      })()
      if (!result.changes) return res.sendStatus(404)
      addAdminLog(req.user.username, 'Keluarga', record ? 'Edit' : 'Tambah')
      const savedCategory = type.staffRole ? familyRecords.staffCategory(values.StaffRole) : category
      return res.redirect(303, `/dashboard/data-keluarga?kategori=${savedCategory}&tersimpan=1`)
    } catch (error) {
      next(error)
    }
  })
}

app.post('/dashboard/tambah-data', isAdmin, saveFamilyForm)
app.post('/dashboard/data-keluarga/:category/:id/edit', isAdmin, findFamilyRecord, saveFamilyForm)

app.post('/dashboard/data-keluarga/:category/:id/delete', isAdmin, findFamilyRecord, (req, res) => {
  const { category, type, record } = res.locals.familyRecord
  if (req.body?.confirmation !== `hapus-data-${record.Name}`) {
    return res.status(422).send('Konfirmasi penghapusan tidak sesuai.')
  }

  const deleted = db.prepare(`DELETE FROM ${type.table} WHERE ID = ? AND Name = ? ${type.memberCategory ? 'AND ' + familyRecords.memberFilter(category) : ''}`).run(record.ID, record.Name)
  if (!deleted.changes) return res.sendStatus(404)
  addAdminLog(req.user.username, 'Keluarga', 'Hapus')
  const anchor = { anak: 'anak-asuh', alumni: 'alumni', pengasuh: 'tim-pengurus', guru: 'guru-karyawan' }[category]
  return res.redirect(303, `/keluargaKami#${anchor}`)
})

app.get('/dashboard/family-documents/:id', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store')
  if (String(req.user?.isadmin || '').toUpperCase() !== 'YES') return res.sendStatus(403)
  next()
}, (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) return res.sendStatus(404)
  const document = familyRecords.getDocument(db, req.params.id)
  if (!document) return res.sendStatus(404)
  res.set('X-Content-Type-Options', 'nosniff').type(document.MimeType).send(document.Image)
})

// ============================================
// ADMIN INLINE IMAGE UPLOAD ROUTE
// ============================================

/**
 * Multer storage for inline image uploads
 */
const inlineStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir)
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    const name = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, name + ext)
  }
})

const uploadInline = multer({
  storage: inlineStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only images allowed'))
    }
    cb(null, true)
  }
})

/**
 * Upload inline image for news editor
 */
app.post(
  '/dashboard/upload-inline-image',
  isAdmin,
  uploadInline.single('image'),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' })
    }

    const fileUrl = `/uploads/posts/${req.file.filename}`
    console.log('Image uploaded successfully:', fileUrl)
    res.json({ url: fileUrl })
  },
  (err, req, res, next) => {
    console.error('Upload error:', err)
    res.status(400).json({ error: err.message || 'Upload failed' })
  }
)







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

// ============================================
// PHOTO SERVING ROUTES
// ============================================

/**
 * Serve child (anak) photos
 */
app.get(["/photo/anak/:id", "/photo/alumni/:id"], isAdmin, (req, res) => {
  const category = req.path.startsWith('/photo/alumni/') ? 'alumni' : 'anak'
  const GetPhotoStatement = db.prepare(`SELECT PHOTO FROM BiodataAnak WHERE ID = ? AND ${familyRecords.memberFilter(category)}`)
  const result = GetPhotoStatement.get(req.params.id)

  if (!result || !result.PHOTO) {
    return res.status(404).send("Photo not found")
  }

  res.setHeader('Content-Type', familyRecords.imageType(result.PHOTO) || 'image/jpeg')
  res.send(result.PHOTO)
})

/**
 * Serve caretaker (pengasuh) photos
 */
app.get("/photo/pengasuh/:id", isAdmin, (req, res) => {
  const GetPhotoStatement = db.prepare("SELECT PHOTO FROM BiodataPengasuh WHERE ID = ?")
  const result = GetPhotoStatement.get(req.params.id)

  if (!result || !result.PHOTO) {
    return res.status(404).send("Photo not found")
  }

  res.setHeader('Content-Type', familyRecords.imageType(result.PHOTO) || 'image/jpeg')
  res.send(result.PHOTO)
})

// ============================================
// FAMILY/KELUARGA ROUTES (Admin)
// ============================================

/**
 * Family members listing
 */
app.get("/keluargaKami", isAdmin, (req, res) => {
  res.set("Cache-Control", "private, no-store").render("keluargaKami", getFamilyDirectory(db, req.query))
})

function renderFamilyProfile(category, req, res) {
  const canEdit = String(req.user?.isadmin || '').toUpperCase() === 'YES'
  const profile = getFamilyProfile(db, category, req.params.id, canEdit)
  if (!profile) return res.sendStatus(404)
  return res.set('Cache-Control', 'private, no-store').render('single-' + category, { profile })
}

app.get("/single-anak/:id", isAdmin, (req, res) => renderFamilyProfile('anak', req, res))
app.get("/single-alumni/:id", isAdmin, (req, res) => renderFamilyProfile('alumni', req, res))
app.get("/single-pengasuh/:id", isAdmin, (req, res) => renderFamilyProfile('pengasuh', req, res))

/**
 * Serve post thumbnails
 */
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

// ============================================
// ERROR HANDLING & SERVER STARTUP
// ============================================

// ============================================
// ERROR HANDLING & SERVER STARTUP
// ============================================

/**
 * Handle uncaught exceptions
 */
process.on('uncaughtException', (error) => {
  console.error('[ERROR] Uncaught Exception:', error.message)
})

/**
 * Handle unhandled promise rejections
 */
process.on('unhandledRejection', (reason, promise) => {
  console.error('[ERROR] Unhandled Rejection:', reason)
})

/**
 * Start Express server
 */
app.listen("3000", () => {
  console.log("Server's Up and Running")
})
