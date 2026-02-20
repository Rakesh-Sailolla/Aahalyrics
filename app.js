
require("dotenv").config();
const express = require('express')
const app = express()
const PORT = process.env.PORT || 3000;
const upload = require("./config/multer");


// getting-started.js
const mongoose = require('mongoose');
const Song = require("./models/song");
const ejsLayouts = require("express-ejs-layouts");
const engine = require("ejs-mate");
const methodOverride = require("method-override");

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));   // 🔥🔥🔥 REQUIRED
const session = require("express-session");

/* 🔐 ADMIN LOGIN */
const ADMIN = {
    username: "admin",
    password: "admin123"
};

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false
}));

/* ✅ ADD RIGHT HERE */
app.use((req, res, next) => {
    res.locals.isAdmin = req.session.isAdmin || false;
    next();
});

app.use((req,res,next)=>{
    const match = req.path.match(/language\/(\w+)/);
    res.locals.activeLang = match ? match[1] : null;
    next();
});

function cleanArray(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value;

    return value
        .split(',')
        .map(v => v.trim())
        .filter(Boolean);
}


function requireAdmin(req, res, next) {

    if (!req.session.isAdmin) {
        return res.redirect("/admin/login");
    }

    next();
}



main().catch(err => console.log(err));

async function main() {
    await mongoose.connect(process.env.MONGO_URI);

  // use `await mongoose.connect('mongodb://user:password@127.0.0.1:27017/test');` if your database has auth enabled
}

app.set("view engine","ejs");
app.engine("ejs", engine);   
app.use(ejsLayouts);
app.set("layout", "layouts/boilerplate");


app.get('/', (req, res) => {
  res.redirect("/songs")
})

app.get("/admin/login", (req, res) => {
    res.render("adminlogin");
});
app.post("/admin/login", (req, res) => {

    const { username, password } = req.body;

    if (
        username === ADMIN.username &&
        password === ADMIN.password
    ) {
        req.session.isAdmin = true;

        return res.redirect("/admin");
    }

    res.send("Invalid admin credentials ");
});
app.get("/admin/logout", (req, res) => {

    req.session.destroy(() => {
        res.redirect("/admin/login");
    });

});



app.get('/songs', async (req, res) => {

    const songs = await Song.find({});

    const trending = await Song.find({})
        .sort({ views: -1 })
        .limit(10);

    res.render("home", { songs, trending });

});



app.get("/songs/addlyrics",requireAdmin, async(req,res)=>{
  res.render("addlyrics")
     
});


app.post('/songs/addlyrics', requireAdmin, upload.single("image"), async (req, res) => {

    try {

        const {
            songtitle,
            moviename,
            language,
            slug,
            singers,
            lyricist,
            musicdirector,
            composer,
            releasedyear,
            label,
            genre,
            musicstyle,
            imagealt,
            songvideourl
        } = req.body;

        if (!req.file) {
            return res.send("Upload image 😌");
        }

        const lyricsMap = new Map();

        Object.entries(req.body.lyrics || {}).forEach(([lang, text]) => {
            if (text?.trim()) {
                lyricsMap.set(lang.toLowerCase(), text.trim());
            }
        });

        const newSong = new Song({

            songtitle: songtitle.trim(),
            moviename: moviename?.trim(),
            language: language.trim().toLowerCase(),
            slug: slug.trim().toLowerCase(),

            singers: cleanArray(singers),
            lyricist: cleanArray(lyricist),
            musicdirector: cleanArray(musicdirector),
            composer: cleanArray(composer),

            releasedyear: releasedyear ? Number(releasedyear) : undefined,

            label: label?.trim(),
            genre: genre?.trim(),
            musicstyle: musicstyle?.trim(),

            lyrics: lyricsMap,
            songvideourl: songvideourl?.trim(),

            /* ✅ CLOUDINARY IMAGE */
            image: {
                url: req.file.path,
                filename: req.file.filename,
                alt: imagealt?.trim() || songtitle
            }

        });

        await newSong.save();

        res.redirect(`/songs/${newSong.slug}`);

    } catch (err) {

        console.log(err);

        if (err.code === 11000) {
            return res.send("Slug already exists 😌");
        }

        res.send("Error saving song 😌");
    }
});



app.get('/songs/:slug/edit',requireAdmin, async (req, res) => {

    const { slug } = req.params;

    const song = await Song.findOne({ slug });

    if (!song) return res.send("Song not found 😌");

    res.render("editlyrics", { song });

});
app.get('/songs/:slug', async (req, res) => {

    const song = await Song.findOne({ slug: req.params.slug });

    if (!song) return res.send("Song not found 😌");

    /* ✅ INIT VIEW TRACKER */
    if (!req.session.viewedSongs) {
        req.session.viewedSongs = [];
    }

    /* ✅ COUNT ONLY ONCE PER SESSION */
    if (!req.session.viewedSongs.includes(song.slug)) {

        song.views = (song.views || 0) + 1;
        await song.save();

        req.session.viewedSongs.push(song.slug);
    }

    const trending = await Song.find({})
        .sort({ views: -1 })
        .limit(8);

    res.render("show", { song, trending });

});



app.put('/songs/:slug', requireAdmin, upload.single("image"), async (req, res) => {

    try {

        const { slug } = req.params;

        const song = await Song.findOne({ slug });

        if (!song) return res.send("Song not found 😌");

        const {
            songtitle,
            moviename,
            language,
            singers,
            lyricist,
            musicdirector,
            composer,
            releasedyear,
            label,
            genre,
            musicstyle,
            songvideourl,
            imagealt,
            newLanguage,
            newLyrics
        } = req.body;

        /* ✅ BASIC FIELDS */
        song.songtitle = songtitle?.trim();
        song.moviename = moviename?.trim();
        song.language = language?.trim().toLowerCase();

        /* ✅ ARRAYS */
        song.singers = cleanArray(singers);
        song.lyricist = cleanArray(lyricist);
        song.musicdirector = cleanArray(musicdirector);
        song.composer = cleanArray(composer);

        /* ✅ RELEASED YEAR SAFETY */
        const releasedYearNumber = releasedyear
            ? Number(releasedyear)
            : undefined;

        if (releasedyear && isNaN(releasedYearNumber)) {
            return res.send("Invalid Released Year 😌");
        }

        song.releasedyear = releasedYearNumber;

        /* ✅ META */
        song.label = label?.trim();
        song.genre = genre?.trim();
        song.musicstyle = musicstyle?.trim();

        /* ✅ VIDEO */
        song.songvideourl = songvideourl;

        /* ✅ LYRICS UPDATE */
        if (req.body.lyrics) {

            Object.entries(req.body.lyrics).forEach(([lang, text]) => {

                if (text?.trim()) {
                    song.lyrics.set(lang.toLowerCase(), text.trim());
                }
            });
        }

        /* ✅ NEW LANGUAGE */
        if (newLanguage && newLyrics?.trim()) {

            song.lyrics.set(
                newLanguage.toLowerCase(),
                newLyrics.trim()
            );
        }

        /* ✅🔥 CLOUDINARY IMAGE UPDATE */
        if (req.file) {

            // 🔥 Delete old Cloudinary image
            if (song.image.filename) {
                await cloudinary.uploader.destroy(song.image.filename);
            }

            song.image = {
                url: req.file.path,
                filename: req.file.filename || "",
                alt: imagealt?.trim() || song.songtitle
            };
        } 
        else if (imagealt?.trim()) {

            // ✅ Only update alt if no new image
            song.image.alt = imagealt.trim();
        }

        await song.save();

        res.redirect(`/songs/${song.slug}`);

    } catch (err) {

        console.log("❌ Update Error:", err);

        res.send(err.message);
    }
});




app.get('/admin', async (req, res) => {

    try {

        // ✅ Fetch songs
        const songs = await Song.find({}).sort({ createdAt: -1 });

        // ✅ Trending songs (top views)
        const trending = await Song.find({})
            .sort({ views: -1 })
            .limit(8);

        res.render("admin", { songs, trending });

    } catch (err) {

        console.log(err);
        res.send("Admin panel error 😌");

    }

});

app.get('/songs/language/:lang', async (req, res) => {

    try {

        const { lang } = req.params;

        const songs = await Song.find({
            language: lang.toLowerCase()
        });

        const trending = await Song.find({})
            .sort({ views: -1 })
            .limit(10);

        res.render("home", { songs, trending });

    } catch (err) {

        console.log(err);
        res.send("Language filter error 😌");

    }

});

app.get('/trending', async (req, res) => {

    try {

        // 🔥 Top trending songs by views
        const trending = await Song.find({})
            .sort({ views: -1 })   // highest views first
            .limit(12);            // adjust as needed

        res.render("trending", { trending });

    } catch (err) {

        console.log(err);
        res.send("Trending page error 😌");

    }

});
app.get("/search", async (req, res) => {

    const q = req.query.q;

    if (!q) return res.redirect("/");

    let songs;

    try {

        // ✅ TEXT SEARCH (FAST + RANKED)
        songs = await Song.find(
            { $text: { $search: q } },
            { score: { $meta: "textScore" } }
        ).sort({ score: { $meta: "textScore" } });

        // ✅ FALLBACK (if no text results)
        if (songs.length === 0) {

            songs = await Song.find({
                $or: [
                    { songtitle: { $regex: q, $options: "i" } },
                    { moviename: { $regex: q, $options: "i" } },
                    { singers: { $regex: q, $options: "i" } },
                    { lyricist: { $regex: q, $options: "i" } },
                    { musicdirector: { $regex: q, $options: "i" } },
                    { composer: { $regex: q, $options: "i" } },
                    { genre: { $regex: q, $options: "i" } }
                ]
            }).sort({ views: -1 });   // ✅ Popular first
        }

    } catch (err) {

        console.error(err);

        songs = [];
    }

    // ✅ Trending songs (same logic as home)
    const trending = await Song.find()
        .sort({ views: -1 })
        .limit(5);

    res.render("search", {
        songs,
        q,
        trending
    });
});


app.get("/dmca",(req,res)=>{
    res.render("DCMA")

})
app.get("/privacy-policy",(req,res)=>{
    res.render("privacypolicy.ejs")

})

app.get("/terms",(req,res)=>{
    res.render("TermsConditions.ejs")

})

app.get("/disclaimer",(req,res)=>{
    res.render("Disclaimer.ejs")

})
app.get("/about",(req,res)=>{
    res.render("about.ejs")

})
app.get("/contact",(req,res)=>{
    res.render("contact.ejs")

})

app.listen(PORT, () => {
  console.log(`Example app listening on port ${PORT}`)
})
