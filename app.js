
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBWe4733fvsz_5C32A0-JxNwGUie7llOI0",
  authDomain: "smritir-album-461c4.firebaseapp.com",
  projectId: "smritir-album-461c4",
  storageBucket: "smritir-album-461c4.firebasestorage.app",
  messagingSenderId: "627040310120",
  appId: "1:627040310120:web:b88c5cb99d2164a1537cdd",
  measurementId: "G-WKR824692W"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const ADMIN = "utpolroyofficial@gmail.com";
const CLOUD = "wfb9kmho";
const PRESET = "family_album";

const loginBox = document.getElementById("loginBox");
const albumBox = document.getElementById("albumBox");
const status = document.getElementById("status");

function message(text) {
  status.textContent = text;
}

document.getElementById("loginBtn").onclick = async () => {
  try {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    message("Login হয়নি: " + error.message);
  }
};

document.getElementById("logoutBtn").onclick = () => signOut(auth);

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    loginBox.hidden = false;
    albumBox.hidden = true;
    return;
  }

  loginBox.hidden = true;
  albumBox.hidden = false;

  const isAdmin = user.email === ADMIN && user.emailVerified;

  document.getElementById("uploadArea").hidden = !isAdmin;

  await loadPhotos();
});

async function loadPhotos() {
  const gallery = document.getElementById("gallery");
  gallery.innerHTML = "ছবি লোড হচ্ছে...";

  try {
    const q = query(
      collection(db, "photos"),
      orderBy("createdAt", "desc")
    );

    const snapshot = await getDocs(q);
    gallery.innerHTML = "";

    snapshot.forEach((doc) => {
      const photo = doc.data();
      if (!photo.imageUrl) return;

      const img = document.createElement("img");
      img.src = photo.imageUrl;
      img.alt = "পরিবারের স্মৃতি";
      img.style.cssText = "width:100%;border-radius:12px;margin:8px 0;";
      gallery.appendChild(img);
    });
  } catch (error) {
    message("ছবি লোড হয়নি: " + error.message);
  }
}

document.getElementById("uploadBtn").onclick = async () => {
  const user = auth.currentUser;
  if (!user || user.email !== ADMIN || !user.emailVerified) {
    message("শুধু যাচাইকৃত Admin ছবি আপলোড করতে পারবে।");
    return;
  }

  const file = document.getElementById("photoFile").files[0];
  if (!file) {
    message("আগে একটি ছবি নির্বাচন করো।");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    message("ছবির সাইজ ৫ MB-এর কম হতে হবে।");
    return;
  }

  try {
    message("ছবি আপলোড হচ্ছে...");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", PRESET);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`,
      { method: "POST", body: formData }
    );

    const result = await response.json();
    if (!response.ok) throw new Error(result.error?.message || "Upload failed");

    await addDoc(collection(db, "photos"), {
      imageUrl: result.secure_url,
      uploadedBy: user.email,
      createdAt: serverTimestamp()
    });

    message("ছবি সফলভাবে আপলোড হয়েছে ❤️");
    await loadPhotos();
  } catch (error) {
    message("সমস্যা: " + error.message);
  }
};
