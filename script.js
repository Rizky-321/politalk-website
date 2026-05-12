const API_URL = "http://localhost:3000/api";

// --- 1. HELPERS ---
async function imageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
}

// --- 2. FITUR INTERAKSI (LIKE/UNLIKE & KOMENTAR) ---
window.handleLike = async function (postId) {
  if (!postId || postId === "undefined") return;

  const user = JSON.parse(localStorage.getItem("userActive")) || {
    nim: "4332411021",
  };

  try {
    const res = await fetch(`${API_URL}/posts/${postId}/like`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nim: user.nim }),
    });
    if (res.ok) await loadFeed();
  } catch (err) {
    console.error("Like error:", err);
  }
};

window.submitComment = async function (postId) {
  const input = document.getElementById(`input-comment-${postId}`);
  if (!input || !input.value.trim()) return;

  const user = JSON.parse(localStorage.getItem("userActive")) || {
    fullName: "Rizky Andrian Purba",
    nim: "4332411021",
    avatar: "",
  };

  try {
    const res = await fetch(`${API_URL}/posts/${postId}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        author: user.fullName || user.fullname,
        avatar: user.avatar || "",
        content: input.value,
        date: new Date().toLocaleString("id-ID"),
      }),
    });

    if (res.ok) {
      input.value = "";
      await loadFeed();
    }
  } catch (err) {
    console.error("Comment error:", err);
  }
};

// --- 3. AUTHENTICATION & PROFILE MANAGEMENT ---
async function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;

  try {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (res.ok) {
      localStorage.setItem("userActive", JSON.stringify(data.user));
      window.location.href = "feed.html";
    } else {
      alert(data.message);
    }
  } catch (err) {
    console.error("Login error:", err);
  }
}

function loadProfileData() {
  const user = JSON.parse(localStorage.getItem("userActive")) || {
    fullName: "Rizky Andrian Purba",
    nim: "4332411021",
    major: "Cybersecurity Engineering",
    bio: "Mahasiswa Cybersecurity yang aktif diskusi soal PBL dan jaringan kampus.",
    avatar: "",
  };

  const uiMap = {
    "profile-name": user.fullName || user.fullname,
    "profile-username": `@${(user.fullName || user.fullname || "user").toLowerCase().replace(/\s+/g, "")}`,
    "profile-bio": user.bio || "Belum ada bio",
    "profile-nim": user.nim,
    "profile-major": user.major || "Belum ada program studi",
    "nav-fullname": user.fullName || user.fullname,
    "user-bio": `Mahasiswa - ${user.nim}`,
  };

  for (let id in uiMap) {
    const el = document.getElementById(id);
    if (el) el.innerText = uiMap[id];
  }

  const initials = (user.fullName || user.fullname || "R")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const avatarHeader = document.getElementById("header-profile-avatar");
  const avatarSidebar = document.getElementById("profile-avatar");

  if (avatarHeader) avatarHeader.innerText = initials;
  if (avatarSidebar) avatarSidebar.innerText = initials;

  const form = document.getElementById("profile-form");
  if (form) {
    if (form.elements["fullName"])
      form.elements["fullName"].value = user.fullName || user.fullname || "";
    if (form.elements["nim"]) form.elements["nim"].value = user.nim || "";
    if (form.elements["major"]) form.elements["major"].value = user.major || "";
    if (form.elements["bio"]) form.elements["bio"].value = user.bio || "";
  }
}

async function handleProfileUpdate(event) {
  event.preventDefault();
  const form = event.target;
  const currentUser = JSON.parse(localStorage.getItem("userActive")) || {};

  const updatedUser = {
    ...currentUser,
    fullName: form.elements["fullName"].value,
    nim: form.elements["nim"].value,
    major: form.elements["major"].value,
    bio: form.elements["bio"].value,
  };

  localStorage.setItem("userActive", JSON.stringify(updatedUser));
  loadProfileData();
  alert("Profil berhasil diperbarui!");
}

// --- 4. POSTING & FEED ---
window.openModal = () =>
  document.getElementById("createPostModal")?.classList.remove("hidden");
window.closeModal = () =>
  document.getElementById("createPostModal")?.classList.add("hidden");

async function submitPost() {
  const user = JSON.parse(localStorage.getItem("userActive")) || {
    fullName: "Rizky Andrian Purba",
    nim: "4332411021",
  };

  const title = document.getElementById("post-title").value;
  const content = document.getElementById("post-content").value;
  const imageFile = document.getElementById("post-image").files[0];

  if (!title || !content) return alert("Isi judul dan konten!");

  const imageBase64 = imageFile ? await imageToBase64(imageFile) : "";
  const newPost = {
    author: user.fullName || user.fullname,
    nim: user.nim,
    title,
    content,
    image: imageBase64,
    date: new Date().toLocaleString("id-ID"),
    avatar: user.avatar || "",
  };

  try {
    const res = await fetch(`${API_URL}/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPost),
    });
    if (res.ok) {
      window.closeModal();
      await loadFeed();
      document.getElementById("post-title").value = "";
      document.getElementById("post-content").value = "";
      document.getElementById("post-image").value = "";
    }
  } catch (err) {
    console.error("Post error:", err);
  }
}

async function loadFeed() {
  const wrapper = document.getElementById("posts-wrapper");
  if (!wrapper) return;

  try {
    const res = await fetch(`${API_URL}/posts`);
    const posts = await res.json();
    const user = JSON.parse(localStorage.getItem("userActive")) || {
      nim: "4332411021",
    };

    const myPostsCount = posts.filter(
      (p) => String(p.nim) === String(user.nim),
    ).length;
    const postCountEl = document.getElementById("user-post-count");
    if (postCountEl) postCountEl.innerText = myPostsCount;

    wrapper.innerHTML = "";
    posts.reverse().forEach((post) => {
      const postId = post.id;
      const isLikedByMe = post.likedBy && post.likedBy.includes(user.nim);
      const likeBtnClass = isLikedByMe
        ? "text-red-500 font-extrabold"
        : "text-slate-500 font-extrabold";
      const likeIcon = isLikedByMe ? "❤️" : "🔥";

      const commentsHtml = (post.comments || [])
        .map((c) => {
          const initials = c.author ? c.author[0].toUpperCase() : "R";
          return `
          <div class="flex items-start gap-2 mt-3">
              <div class="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 font-bold text-[9px] shrink-0">
                  ${c.avatar ? `<img src="${c.avatar}" class="w-full h-full object-cover rounded-lg">` : initials}
              </div>
              <div class="bg-slate-50 px-3 py-2 rounded-2xl rounded-tl-none flex-1">
                  <p class="font-bold text-slate-800 text-[10px] leading-tight">${c.author}</p>
                  <p class="text-slate-600 text-[11px] mt-0.5">${c.content}</p>
              </div>
          </div>`;
        })
        .join("");

      const card = `
        <div class="bg-white p-6 rounded-[2.5rem] border border-blue-50 shadow-sm mb-5">
            <div class="flex items-center gap-3 mb-4">
                <div class="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-[14px]">
                    ${post.author ? post.author[0] : "R"}
                </div>
                <div>
                    <h4 class="font-bold text-slate-800 text-[13px]">${post.author}</h4>
                    <p class="text-[9px] text-slate-400 font-medium">${post.date}</p>
                </div>
            </div>
            <div class="mb-3"><p class="text-[12px] text-slate-600">${post.content}</p></div>
            ${post.image ? `<img src="${post.image}" class="w-full rounded-2xl mt-4 border border-slate-100 shadow-sm">` : ""}
            <div class="flex gap-6 mt-4 pt-4 border-t border-slate-50">
                <button onclick="window.handleLike('${postId}')" class="text-[10px] ${likeBtnClass} transition cursor-pointer flex items-center gap-1">
                    ${likeIcon} <span>${post.likes || 0} Suka</span>
                </button>
                <div class="text-[10px] font-extrabold text-slate-500 flex items-center gap-1">
                    💬 <span>${(post.comments || []).length} Balasan</span>
                </div>
            </div>
            <div class="mt-3 space-y-1">${commentsHtml}</div>
            <input type="text" id="input-comment-${postId}" placeholder="Balas diskusi..." 
                   class="w-full mt-3 bg-slate-50 border-none rounded-xl px-4 py-2 text-[11px] outline-none focus:ring-1 focus:ring-blue-200"
                   onkeypress="if(event.key === 'Enter') window.submitComment('${postId}')">
        </div>`;
      wrapper.insertAdjacentHTML("beforeend", card);
    });
  } catch (err) {
    console.error("Load Feed Error:", err);
  }
}

// --- 5. INITIALIZATION ---
document.addEventListener("DOMContentLoaded", () => {
  loadProfileData();
  loadFeed();

  // FIX: Daftarkan event login kembali agar tombol login berfungsi
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.onsubmit = handleLogin;
  }

  const btnSubmitPost = document.getElementById("btn-submit-post");
  if (btnSubmitPost) {
    btnSubmitPost.onclick = submitPost;
  }

  const profileForm = document.getElementById("profile-form");
  if (profileForm) {
    profileForm.onsubmit = handleProfileUpdate;
  }
});
