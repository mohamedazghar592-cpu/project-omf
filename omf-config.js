// OMF Shared Configuration & Adapter (v2 - Firebase + Local Cache)
window.OMF_CONFIG = {
  mode: "firebase",
  adminPin: "2026",

  firebaseConfig: {
    apiKey: "AIzaSyD3efhMpQbGB4w5ehwb-etXm2RJ5IZ_tuQ",
    authDomain: "project-omf-ef86f.firebaseapp.com",
    projectId: "project-omf-ef86f",
    storageBucket: "project-omf-ef86f.firebasestorage.app",
    messagingSenderId: "36646321091",
    appId: "1:36646321091:web:16321191197b93ab4e9b76",
    measurementId: "G-TYC98NG9CC"
  },

  firestoreCollection: "omf_state",

  keys: {
    profile: "omf_profile",
    assets: "omf_assets",
    callcenter: "omf_call",
    technician: "omf_tech",
    gulf: "omf_gulf",
    manpower: "omf_manpower",
    inbox: "omf_inbox",
    wallet: "omf_wallet",
    members: "omf_members_db",
    hireRequests: "omf_hire_requests",
    approvedOffers: "omf_approved_offers",
    partnerInboxes: "omf_partner_inboxes"
  },

  categories: [
    "Transport & Logistics",
    "IT Call Center",
    "Field Technician",
    "Gulf Visa Desk",
    "Manpower Hub",
    "Watch & Earn",
    "Share & Earn"
  ],

  transportAssets: [
    "2-Wheeler",
    "4-Wheeler",
    "Car",
    "Truck",
    "Room",
    "Godown",
    "Warehouse"
  ]
};

(function initOmfDb() {
  const cfg = window.OMF_CONFIG;
  let db = null;
  const listeners = new Set();

  function canUseFirestore() {
    return (
      cfg.mode === "firebase" &&
      typeof window.firebase !== "undefined" &&
      cfg.firebaseConfig &&
      cfg.firebaseConfig.projectId
    );
  }

  function ensureFirestore() {
    if (!canUseFirestore()) return null;
    if (!db) {
      if (!firebase.apps.length) {
        firebase.initializeApp(cfg.firebaseConfig);
      }
      db = firebase.firestore();
    }
    return db;
  }

  const DB = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    },

    set(key, value) {
      localStorage.setItem(key, JSON.stringify(value));
      const fs = ensureFirestore();
      if (fs) {
        fs.collection(cfg.firestoreCollection || "omf_state")
          .doc(key)
          .set({ data: value, updatedAt: Date.now() }, { merge: true })
          .catch((err) => console.warn("Firestore set failed for", key, err));
      }
    },

    async pull(key, fallback) {
      const fs = ensureFirestore();
      if (!fs) return this.get(key, fallback);
      try {
        const snap = await fs
          .collection(cfg.firestoreCollection || "omf_state")
          .doc(key)
          .get();
        if (snap.exists && Object.prototype.hasOwnProperty.call(snap.data(), "data")) {
          const val = snap.data().data;
          localStorage.setItem(key, JSON.stringify(val));
          return val;
        }
        return this.get(key, fallback);
      } catch (e) {
        console.warn("Firestore pull failed for", key, e);
        return this.get(key, fallback);
      }
    },

    watch(key, cb) {
      const fs = ensureFirestore();
      if (!fs) return () => {};
      const unsub = fs
        .collection(cfg.firestoreCollection || "omf_state")
        .doc(key)
        .onSnapshot((snap) => {
          if (snap.exists && Object.prototype.hasOwnProperty.call(snap.data(), "data")) {
            const val = snap.data().data;
            localStorage.setItem(key, JSON.stringify(val));
            cb(val);
          }
        });
      listeners.add(unsub);
      return unsub;
    }
  };

  window.OMF_DB = DB;
})();
