const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bodyParser = require("body-parser");

const app = express();
const PORT = 3000;

// --- MIDDLEWARE ---
app.use(cors());
app.use(bodyParser.json({ limit: "50mb" })); // Limit besar untuk upload foto Base64
app.use(bodyParser.urlencoded({ limit: "50mb", extended: true }));

// --- KONFIGURASI KONEKSI MYSQL (DOCKER) ---
const db = mysql.createConnection({
  host: "db", // Nama service di docker-compose.yml
  user: "root",
  password: "root",
  database: "politalk_db",
});

// Koneksi ke Database
db.connect((err) => {
  if (err) {
    console.error("Gagal koneksi ke MySQL di Docker: ", err.stack);
    return;
  }
  console.log("--- (˶ᵔ ᵕ ᵔ˶) ---");
  console.log("Berhasil terhubung ke MySQL di dalam Docker!");
});

// --- 1. AUTHENTICATION ---

// Registrasi Akun Baru
app.post("/api/register", (req, res) => {
  const { fullname, email, nim, password } = req.body;
  const sql =
    "INSERT INTO users (fullname, email, nim, password, avatar, bio) VALUES (?, ?, ?, ?, '', 'Mahasiswa Politeknik Negeri Batam')";

  db.execute(sql, [fullname, email, nim, password], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res
          .status(400)
          .json({ message: "Email atau NIM sudah terdaftar!" });
      }
      return res.status(500).json({ message: "Gagal registrasi", error: err });
    }
    res
      .status(201)
      .json({ message: "Registrasi Berhasil!", id: result.insertId });
  });
});

// Login (Mengatasi error di image_e1f053.png)
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  const sql = "SELECT * FROM users WHERE TRIM(email) = ? AND password = ?";

  db.execute(sql, [email, password], (err, results) => {
    if (err)
      return res.status(500).json({ message: "Database Error", error: err });

    if (results.length > 0) {
      const user = results[0];
      res.status(200).json({
        message: "Login Berhasil",
        user: {
          id: user.id,
          fullname: user.fullname,
          nim: user.nim,
          email: user.email,
          avatar: user.avatar || "",
          bio: user.bio || "",
        },
      });
    } else {
      res.status(401).json({ message: "Email atau Password salah!" });
    }
  });
});

// --- 2. USER PROFILE ---

// Update Profil (Foto, Nama, Bio)
app.put("/api/users/:nim", (req, res) => {
  const { fullname, bio, avatar } = req.body;
  const sql =
    "UPDATE users SET fullname = ?, bio = ?, avatar = ? WHERE nim = ?";

  db.execute(sql, [fullname, bio, avatar, req.params.nim], (err) => {
    if (err) return res.status(500).json({ message: "Gagal update profil" });
    res.json({ message: "Profil berhasil diperbarui!" });
  });
});

// --- 3. POSTS (DISKUSI & FOTO) ---

// Ambil Semua Postingan
app.get("/api/posts", (req, res) => {
  const sql = "SELECT * FROM posts ORDER BY id DESC";
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err });

    const parsedPosts = results.map((post) => ({
      ...post,
      comments:
        typeof post.comments === "string"
          ? JSON.parse(post.comments)
          : post.comments || [],
      likedBy:
        typeof post.likedBy === "string"
          ? JSON.parse(post.likedBy)
          : post.likedBy || [],
    }));
    res.json(parsedPosts);
  });
});

// Buat Postingan Baru (Mendukung Foto Base64)
app.post("/api/posts", (req, res) => {
  const { author, nim, content, image, avatar, date } = req.body;
  const sql =
    "INSERT INTO posts (author, nim, content, image, avatar, date, likes, comments, likedBy) VALUES (?, ?, ?, ?, ?, ?, 0, '[]', '[]')";

  db.execute(
    sql,
    [author, nim, content, image, avatar, date],
    (err, result) => {
      if (err) return res.status(500).json({ error: err });
      res
        .status(201)
        .json({ id: result.insertId, message: "Berhasil posting!" });
    },
  );
});

// --- 4. INTERAKSI (LIKE & KOMENTAR) ---

// Like Postingan
app.post("/api/posts/:id/like", (req, res) => {
  const postId = req.params.id;
  const sql = "UPDATE posts SET likes = likes + 1 WHERE id = ?";

  db.execute(sql, [postId], (err) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: "Like berhasil" });
  });
});

// Tambah Komentar
app.post("/api/posts/:id/comment", (req, res) => {
  const postId = req.params.id;
  const newComment = req.body; // { author, avatar, content, date }

  db.execute(
    "SELECT comments FROM posts WHERE id = ?",
    [postId],
    (err, results) => {
      if (err || results.length === 0)
        return res.status(404).json({ message: "Post tidak ditemukan" });

      let comments =
        typeof results[0].comments === "string"
          ? JSON.parse(results[0].comments)
          : results[0].comments || [];
      comments.push(newComment);

      db.execute(
        "UPDATE posts SET comments = ? WHERE id = ?",
        [JSON.stringify(comments), postId],
        (err) => {
          if (err) return res.status(500).json({ error: err });
          res.json({ message: "Komentar ditambahkan" });
        },
      );
    },
  );
});

// --- SERVER START ---
app.listen(PORT, () => {
  console.log(`
  (˶ᵔ ᵕ ᵔ˶)
  Server Politalk berjalan di http://localhost:${PORT}
  Identity: Rizky Andrian Purba (4332411021)
  `);
});
