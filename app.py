"""
Daun Kentang AI - Flask Backend
Potato Leaf Disease Detection System using MobileNetV2

This module provides the complete REST API backend for analyzing potato leaf
diseases. It handles image upload, preprocessing, model inference, result
storage, history management, statistics, and configuration.

Classes detected: Early Blight, Healthy, Late Blight
Model: MobileNetV2 (trained on potato leaf dataset)
"""

import os
import sys
import uuid
import sqlite3
import csv
import io
import json
import math
from datetime import datetime, timedelta

# Force UTF-8 encoding on Windows to prevent console print crashes
if sys.platform.startswith("win"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except AttributeError:
        pass

from flask import (
    Flask, request, jsonify, send_from_directory,
    render_template, make_response, session
)
from flask_cors import CORS
from PIL import Image
import numpy as np
from werkzeug.security import generate_password_hash, check_password_hash

# Try importing TFLite interpreter
tflite_interpreter = None
tflite_loaded = False

try:
    import tflite_runtime.interpreter as tflite
    tflite_interpreter = tflite.Interpreter
    tflite_loaded = True
    print("[✓] Imported tflite_runtime interpreter")
except ImportError:
    try:
        import tensorflow.lite as tflite
        tflite_interpreter = tflite.Interpreter
        tflite_loaded = True
        print("[✓] Imported tensorflow.lite interpreter")
    except ImportError:
        print("[⚠] Neither tflite_runtime nor tensorflow.lite available")

# ---------------------------------------------------------------------------
# App Configuration
# ---------------------------------------------------------------------------

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY", "potato-disease-secret-key-12345")
CORS(app, supports_credentials=True)  # Enable CORS for all routes with session credentials support

# Paths (relative to this file's directory)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
DATABASE_DIR = os.path.join(BASE_DIR, "database")
MODEL_DIR = os.path.join(BASE_DIR, "model")
DATABASE_PATH = os.path.join(DATABASE_DIR, "app.db")
MODEL_PATH = os.path.join(MODEL_DIR, "Model_MobileNetV2_DaunKentang.keras")
TFLITE_MODEL_PATH = os.path.join(MODEL_DIR, "Model_MobileNetV2_DaunKentang.tflite")

# Model configuration
INPUT_SIZE = (224, 224)
CLASS_NAMES = ["Early Blight", "Healthy", "Late Blight"]
ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "gif"}

# Centroid feature vector (128-dim) computed from potato leaf templates
# Fallback 128-dim centroid
POTATO_CENTROID_128 = np.array([
    0.10022433, 0.0, 0.015066593, 0.31638986, 0.0, 0.09414785, 0.0, 0.0, 0.0, 0.0,
    0.0, 0.0, 0.0, 0.22722004, 0.091000125, 0.04516195, 0.1583632, 0.13327712, 0.05123973, 0.0,
    0.15916617, 0.20952298, 0.08983827, 0.0, 0.12884025, 0.0, 0.0, 0.10204019, 0.0719034, 0.055775523,
    0.07206038, 0.0, 0.0, 0.32802677, 0.15127754, 0.0, 0.25331825, 0.0, 0.0, 0.0,
    0.0, 0.0, 0.1363466, 0.10653331, 0.021132737, 0.10128396, 0.0, 0.0, 0.0, 0.0,
    0.0, 0.023227412, 0.009496708, 0.0, 0.0, 0.019053271, 0.06756377, 0.02803025, 0.04746802, 0.0,
    0.0, 0.0, 0.0, 0.0, 0.24848469, 0.028305233, 0.17005835, 0.0, 0.123410456, 0.0,
    0.11077744, 0.0, 0.0, 0.0, 0.0, 0.0, 0.21991098, 0.0016555111, 0.01343243, 0.0006642878,
    0.0945603, 0.0, 0.0, 0.017807554, 0.18000369, 0.0, 0.011037212, 0.0011997549, 0.08793999, 0.0,
    0.09582098, 0.0, 0.0, 0.0, 0.1986712, 0.013090009, 0.0, 0.08657509, 0.014117662, 0.0,
    0.0, 0.0, 0.0, 0.0, 0.0, 0.18681465, 0.0, 0.0, 0.0, 0.025890207,
    0.088871785, 0.0, 0.0, 0.17879799, 0.0, 0.066309094, 0.0, 0.0, 0.077696815, 0.104388654,
    0.07047358, 0.0, 0.0, 0.17554526, 0.04223973, 0.0, 0.061446745, 0.0
], dtype=np.float32)

# Dynamic loading of 1280-dim balanced centroid
POTATO_CENTROID_BALANCED_PATH = os.path.join(BASE_DIR, "potato_centroid_balanced.npy")
POTATO_CENTROID_BALANCED = None
if os.path.exists(POTATO_CENTROID_BALANCED_PATH):
    try:
        POTATO_CENTROID_BALANCED = np.load(POTATO_CENTROID_BALANCED_PATH)
        print(f"[✓] Loaded 1280-dim balanced centroid from {POTATO_CENTROID_BALANCED_PATH}")
    except Exception as e:
        print(f"[✗] Failed to load 1280-dim balanced centroid: {e}")

# Runtime flags
model = None
feature_model = None
model_loaded = False

# ---------------------------------------------------------------------------
# Helper Functions
# ---------------------------------------------------------------------------


def allowed_file(filename: str) -> bool:
    """Check whether *filename* has an allowed image extension."""
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def get_db():
    """Return a new SQLite connection with Row factory enabled."""
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Create the database tables if they do not already exist."""
    with get_db() as conn:
        cursor = conn.cursor()

        # Analyses table – stores every prediction result
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS analyses (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                filename        TEXT NOT NULL,
                original_filename TEXT NOT NULL,
                prediction      TEXT NOT NULL,
                confidence      REAL NOT NULL,
                early_blight_prob REAL NOT NULL,
                late_blight_prob  REAL NOT NULL,
                healthy_prob    REAL NOT NULL,
                warning         TEXT,
                created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Add warning column dynamically if it doesn't exist for legacy DBs
        cursor.execute("PRAGMA table_info(analyses)")
        columns = [col[1] for col in cursor.fetchall()]
        if "warning" not in columns:
            cursor.execute("ALTER TABLE analyses ADD COLUMN warning TEXT")

        # Settings table – application-wide configuration
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS settings (
                id                   INTEGER PRIMARY KEY,
                confidence_threshold REAL DEFAULT 0.5,
                model_name           TEXT DEFAULT 'MobileNetV2',
                created_at           TIMESTAMP
            )
        """)

        # Seed default settings row if the table is empty
        cursor.execute("SELECT COUNT(*) FROM settings")
        if cursor.fetchone()[0] == 0:
            cursor.execute(
                "INSERT INTO settings (id, confidence_threshold, model_name, created_at) "
                "VALUES (1, 0.5, 'MobileNetV2', ?)",
                (datetime.now().isoformat(),),
            )

        # Users table for authentication
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                username      TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Seed default user if empty
        cursor.execute("SELECT COUNT(*) FROM users")
        if cursor.fetchone()[0] == 0:
            default_username = "admin"
            default_password_hash = generate_password_hash("admin")
            cursor.execute(
                "INSERT INTO users (username, password_hash) VALUES (?, ?)",
                (default_username, default_password_hash)
            )
            print("[✓] Seeded default admin user: admin/admin")

        conn.commit()
    print("[✓] Database initialised at:", DATABASE_PATH)


# Global variables for model state
is_tflite = False
tflite_model = None

def load_model():
    """Attempt to load either TFLite or Keras model. Sets *model_loaded* flag."""
    global model, feature_model, model_loaded, is_tflite, tflite_model

    # 1. Try loading TFLite model first if available
    if tflite_loaded and os.path.exists(TFLITE_MODEL_PATH):
        try:
            tflite_model = tflite_interpreter(model_path=TFLITE_MODEL_PATH)
            tflite_model.allocate_tensors()
            is_tflite = True
            model_loaded = True
            print(f"[✓] TFLite model loaded successfully from {TFLITE_MODEL_PATH}")
            return
        except Exception as exc:
            print(f"[✗] Failed to load TFLite model: {exc}")

    # 2. Fallback to Keras model
    if os.path.exists(MODEL_PATH):
        try:
            from tensorflow.keras.models import load_model as keras_load_model
            from tensorflow.keras import Model
            model = keras_load_model(MODEL_PATH)
            
            # Find Global Average Pooling layer dynamically
            gap_layer_name = None
            for layer in model.layers:
                if "global_average_pooling" in layer.name.lower():
                    gap_layer_name = layer.name
                    break
            
            if gap_layer_name:
                gap_layer = model.get_layer(gap_layer_name)
                feature_model = Model(inputs=model.input, outputs=gap_layer.output)
                print(f"[✓] Dynamic GAP feature model created targeting layer: {gap_layer_name}")
            else:
                # Fallback to dense_38 if not found
                print("[⚠] GAP layer not found, falling back to dense_38")
                dense_layer = model.get_layer("dense_38")
                feature_model = Model(inputs=model.input, outputs=dense_layer.output)
            
            is_tflite = False
            model_loaded = True
            print(f"[✓] Model loaded successfully from {MODEL_PATH}")
        except Exception as exc:
            print(f"[✗] Failed to load model: {exc}")
            model_loaded = False
    else:
        print(f"[⚠] No model files found at {TFLITE_MODEL_PATH} or {MODEL_PATH}")
        model_loaded = False


def preprocess_image(image_path: str) -> np.ndarray:
    """
    Load an image from disk and prepare it for MobileNetV2 inference.

    Steps:
        1. Open and convert to RGB (handles RGBA / grayscale).
        2. Resize to 224×224.
        3. Normalise pixel values to [0, 1].
        4. Add batch dimension → shape (1, 224, 224, 3).
    """
    img = Image.open(image_path).convert("RGB")
    img = img.resize(INPUT_SIZE)
    img_array = np.array(img, dtype=np.float32)
    # Scale from [0, 255] to [-1, 1] as expected by MobileNetV2
    img_array = img_array / 127.5 - 1.0
    img_array = np.expand_dims(img_array, axis=0)
    return img_array


def get_disease_info(prediction: str) -> dict:
    """
    Return a description and treatment recommendation in Indonesian
    for the given prediction class.
    """
    info_map = {
        "Early Blight": {
            "description": (
                "Early Blight adalah penyakit pada daun kentang yang disebabkan oleh "
                "jamur Alternaria solani. Penyakit ini ditandai dengan munculnya bercak-bercak "
                "cokelat gelap berbentuk konsentris (seperti target) pada daun bagian bawah "
                "tanaman. Jika tidak ditangani, penyakit ini dapat menyebar ke seluruh tanaman "
                "dan menyebabkan penurunan hasil panen yang signifikan."
            ),
            "treatment": (
                "1. Aplikasikan fungisida berbahan aktif chlorothalonil atau mancozeb secara "
                "berkala sesuai dosis anjuran.\n"
                "2. Buang dan musnahkan daun-daun yang sudah terinfeksi untuk mencegah penyebaran.\n"
                "3. Lakukan rotasi tanaman dengan tanaman non-solanaceae minimal 2-3 tahun.\n"
                "4. Pastikan jarak tanam yang cukup untuk sirkulasi udara yang baik.\n"
                "5. Hindari penyiraman dari atas (overhead irrigation) untuk mengurangi kelembaban daun.\n"
                "6. Gunakan varietas kentang yang tahan terhadap Early Blight jika tersedia."
            ),
        },
        "Late Blight": {
            "description": (
                "Late Blight adalah penyakit serius pada daun kentang yang disebabkan oleh "
                "oomycete Phytophthora infestans. Penyakit ini sangat destruktif dan dapat "
                "menghancurkan seluruh tanaman dalam waktu singkat jika kondisi lingkungan "
                "mendukung (lembab dan sejuk). Late Blight terkenal sebagai penyebab bencana "
                "kelaparan besar di Irlandia pada tahun 1845."
            ),
            "treatment": (
                "1. Segera aplikasikan fungisida sistemik berbahan aktif metalaxyl atau "
                "dimethomorph pada tanda awal infeksi.\n"
                "2. Gunakan fungisida kontak seperti mancozeb sebagai tindakan pencegahan.\n"
                "3. Buang dan musnahkan seluruh bagian tanaman yang terinfeksi (jangan dikompos).\n"
                "4. Pastikan drainase lahan yang baik untuk mengurangi kelembaban berlebih.\n"
                "5. Monitor cuaca – lakukan penyemprotan preventif saat cuaca lembab dan sejuk.\n"
                "6. Gunakan bibit kentang bersertifikat bebas penyakit.\n"
                "7. Pertimbangkan penggunaan varietas tahan Late Blight."
            ),
        },
        "Healthy": {
            "description": (
                "Daun kentang dalam kondisi sehat dan tidak menunjukkan tanda-tanda penyakit. "
                "Daun memiliki warna hijau yang normal, tidak terdapat bercak, lesi, atau "
                "perubahan warna yang mengindikasikan infeksi jamur atau patogen lainnya."
            ),
            "treatment": (
                "1. Pertahankan kondisi tanaman dengan perawatan rutin dan pemupukan yang tepat.\n"
                "2. Lakukan monitoring berkala untuk deteksi dini penyakit.\n"
                "3. Jaga kebersihan lahan dan buang gulma di sekitar tanaman.\n"
                "4. Pastikan penyiraman yang teratur dan tidak berlebihan.\n"
                "5. Lakukan tindakan pencegahan dengan penyemprotan fungisida preventif jika "
                "cuaca mendukung perkembangan penyakit."
            ),
        },
    }
    return info_map.get(prediction, {"description": "", "treatment": ""})


def check_auth():
    """Verify whether a user is logged in via their session."""
    if "user_id" not in session:
        return jsonify({
            "success": False,
            "message": "Akses ditolak. Harap login terlebih dahulu."
        }), 401
    return None


# ---------- Authentication Endpoints ----------

@app.route("/api/login", methods=["POST"])
def login():
    """Authenticate username and password, then set session."""
    try:
        data = request.get_json(silent=True) or {}
        username = data.get("username")
        password = data.get("password")

        if not username or not password:
            return jsonify({
                "success": False,
                "message": "Username dan password wajib diisi."
            }), 400

        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE username = ? COLLATE NOCASE", (username,))
            user = cursor.fetchone()

        if user and check_password_hash(user["password_hash"], password):
            session["user_id"] = user["id"]
            session["username"] = user["username"]
            return jsonify({
                "success": True,
                "message": "Login berhasil.",
                "data": {
                    "username": user["username"]
                }
            })
        else:
            return jsonify({
                "success": False,
                "message": "Username atau password salah."
            }), 401
    except Exception as exc:
        return jsonify({
            "success": False,
            "message": f"Terjadi kesalahan saat login: {str(exc)}"
        }), 500


@app.route("/api/logout", methods=["POST"])
def logout():
    """Clear user session."""
    session.clear()
    return jsonify({
        "success": True,
        "message": "Logout berhasil."
    })


@app.route("/api/auth/status", methods=["GET"])
def auth_status():
    """Check if the user is currently authenticated."""
    if "user_id" in session:
        return jsonify({
            "success": True,
            "data": {
                "authenticated": True,
                "username": session["username"]
            }
        })
    else:
        return jsonify({
            "success": True,
            "data": {
                "authenticated": False
            }
        })


# ---------------------------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------------------------


@app.route("/")
def index():
    """Serve the main single-page application."""
    return render_template("index.html")


# ---------- Prediction ----------


@app.route("/api/predict", methods=["POST"])
def predict():
    """
    Accept an image upload, run MobileNetV2 inference, persist the result,
    and return the prediction with class probabilities.
    """
    try:
        # --- Check Authentication ---
        auth_err = check_auth()
        if auth_err:
            return auth_err

        # --- Validate model availability ---
        if not model_loaded:
            return jsonify({
                "success": False,
                "message": "Model belum dimuat. Pastikan file model tersedia di path yang benar."
            }), 503

        # --- Validate file presence ---
        if "file" not in request.files:
            return jsonify({
                "success": False,
                "message": "Tidak ada file yang diunggah."
            }), 400

        file = request.files["file"]

        if file.filename == "":
            return jsonify({
                "success": False,
                "message": "Tidak ada file yang dipilih."
            }), 400

        if not allowed_file(file.filename):
            return jsonify({
                "success": False,
                "message": "Tipe file tidak didukung. Gunakan JPG, JPEG, PNG, atau GIF."
            }), 400

        # --- Save the uploaded file with a unique name ---
        original_filename = file.filename
        ext = original_filename.rsplit(".", 1)[1].lower()
        unique_filename = f"{uuid.uuid4().hex}.{ext}"
        filepath = os.path.join(UPLOAD_FOLDER, unique_filename)
        file.save(filepath)

        # --- Leaf Validation using PIL & NumPy ---
        try:
            img_pil = Image.open(filepath).convert("HSV")
            h_ch, s_ch, v_ch = img_pil.split()
            h_arr = np.array(h_ch)
            s_arr = np.array(s_ch)
            v_arr = np.array(v_ch)
            
            # Leaf color range in PIL HSV (Hue: 7 to 75, Saturation >= 40, Value >= 40)
            leaf_mask = (h_arr >= 7) & (h_arr <= 75) & (s_arr >= 40) & (v_arr >= 40)
            leaf_ratio = float(np.sum(leaf_mask) / h_arr.size)
            
            if leaf_ratio < 0.12:  # Rejection threshold
                if os.path.exists(filepath):
                    os.remove(filepath)
                return jsonify({
                    "success": False,
                    "message": "Gambar tidak terdeteksi sebagai daun kentang yang valid. Harap unggah foto daun kentang yang jelas."
                }), 400
        except Exception as e:
            # Fallback if image analysis fails
            pass

        # --- Preprocess and predict ---
        img_array = preprocess_image(filepath)
        if is_tflite:
            input_details = tflite_model.get_input_details()
            output_details = tflite_model.get_output_details()
            tflite_model.set_tensor(input_details[0]['index'], img_array)
            tflite_model.invoke()
            probs = tflite_model.get_tensor(output_details[0]['index'])[0]
        else:
            predictions = model.predict(img_array, verbose=0)
            probs = predictions[0]

        predicted_index = int(np.argmax(probs))
        predicted_class = CLASS_NAMES[predicted_index]
        confidence = float(probs[predicted_index])

        early_blight_prob = float(probs[0])
        healthy_prob = float(probs[1])
        late_blight_prob = float(probs[2])

        # --- Out-of-Distribution Warning using Feature Similarity ---
        warning_message = None
        if feature_model is not None:
            try:
                features = feature_model.predict(img_array, verbose=0)[0]
                norm = np.linalg.norm(features)
                if norm > 0:
                    features = features / norm
                
                # Determine which centroid and threshold to use based on feature dimensions
                feat_dim = features.shape[0]
                if feat_dim == 1280 and POTATO_CENTROID_BALANCED is not None:
                    similarity = float(np.dot(POTATO_CENTROID_BALANCED, features))
                    threshold = 0.55
                else:
                    similarity = float(np.dot(POTATO_CENTROID_128, features))
                    threshold = 0.83
                
                # If similarity is low, warn the user it might not be a potato leaf
                if similarity < threshold:
                    warning_message = "Gambar terdeteksi memiliki karakteristik visual yang berbeda dari daun kentang standar. Hasil analisis mungkin kurang akurat (misal: terdeteksi sebagai Late Blight)."
                    predicted_class = "Bukan Daun Kentang"
                    confidence = 0.0
                    early_blight_prob = 0.0
                    healthy_prob = 0.0
                    late_blight_prob = 0.0
            except Exception as e:
                pass

        # --- Persist to database ---
        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                INSERT INTO analyses
                    (filename, original_filename, prediction, confidence,
                     early_blight_prob, late_blight_prob, healthy_prob, warning)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (unique_filename, original_filename, predicted_class,
                 confidence, early_blight_prob, late_blight_prob, healthy_prob, warning_message),
            )
            conn.commit()
            analysis_id = cursor.lastrowid

            # Fetch the created record for its timestamp
            cursor.execute("SELECT * FROM analyses WHERE id = ?", (analysis_id,))
            row = cursor.fetchone()

        return jsonify({
            "success": True,
            "data": {
                "id": analysis_id,
                "filename": unique_filename,
                "original_filename": original_filename,
                "prediction": predicted_class,
                "confidence": confidence,
                "probabilities": {
                    "early_blight": early_blight_prob,
                    "healthy": healthy_prob,
                    "late_blight": late_blight_prob,
                },
                "image_url": f"/uploads/{unique_filename}",
                "created_at": row["created_at"],
                "warning": warning_message
            },
        })

    except Exception as exc:
        return jsonify({
            "success": False,
            "message": f"Terjadi kesalahan saat prediksi: {str(exc)}"
        }), 500


# ---------- History ----------


@app.route("/api/history", methods=["GET"])
def get_history():
    """Return paginated analysis history with optional filtering and search."""
    try:
        # --- Check Authentication ---
        auth_err = check_auth()
        if auth_err:
            return auth_err

        page = request.args.get("page", 1, type=int)
        per_page = request.args.get("per_page", 10, type=int)
        prediction_filter = request.args.get("filter", None)
        search = request.args.get("search", None)

        # Build dynamic WHERE clause
        conditions = []
        params = []

        if prediction_filter:
            conditions.append("prediction = ?")
            params.append(prediction_filter)

        if search:
            conditions.append("created_at LIKE ?")
            params.append(f"%{search}%")

        where_clause = ""
        if conditions:
            where_clause = "WHERE " + " AND ".join(conditions)

        offset = (page - 1) * per_page

        with get_db() as conn:
            cursor = conn.cursor()

            # Total matching rows
            cursor.execute(f"SELECT COUNT(*) FROM analyses {where_clause}", params)
            total = cursor.fetchone()[0]

            # Fetch page
            cursor.execute(
                f"SELECT * FROM analyses {where_clause} "
                f"ORDER BY created_at DESC LIMIT ? OFFSET ?",
                params + [per_page, offset],
            )
            rows = cursor.fetchall()

        items = []
        for row in rows:
            items.append({
                "id": row["id"],
                "filename": row["filename"],
                "original_filename": row["original_filename"],
                "prediction": row["prediction"],
                "confidence": row["confidence"],
                "probabilities": {
                    "early_blight": row["early_blight_prob"],
                    "healthy": row["healthy_prob"],
                    "late_blight": row["late_blight_prob"],
                },
                "image_url": f"/uploads/{row['filename']}",
                "created_at": row["created_at"],
                "warning": row["warning"],
            })

        total_pages = math.ceil(total / per_page) if per_page > 0 else 0

        return jsonify({
            "success": True,
            "data": {
                "items": items,
                "total": total,
                "page": page,
                "per_page": per_page,
                "total_pages": total_pages,
            },
        })

    except Exception as exc:
        return jsonify({
            "success": False,
            "message": f"Terjadi kesalahan saat mengambil riwayat: {str(exc)}"
        }), 500


@app.route("/api/history/<int:analysis_id>", methods=["GET"])
def get_history_detail(analysis_id: int):
    """Return a single analysis record with disease info."""
    try:
        # --- Check Authentication ---
        auth_err = check_auth()
        if auth_err:
            return auth_err

        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM analyses WHERE id = ?", (analysis_id,))
            row = cursor.fetchone()

        if row is None:
            return jsonify({
                "success": False,
                "message": "Data analisis tidak ditemukan."
            }), 404

        disease_info = get_disease_info(row["prediction"])

        return jsonify({
            "success": True,
            "data": {
                "id": row["id"],
                "filename": row["filename"],
                "original_filename": row["original_filename"],
                "prediction": row["prediction"],
                "confidence": row["confidence"],
                "probabilities": {
                    "early_blight": row["early_blight_prob"],
                    "healthy": row["healthy_prob"],
                    "late_blight": row["late_blight_prob"],
                },
                "image_url": f"/uploads/{row['filename']}",
                "created_at": row["created_at"],
                "description": disease_info["description"],
                "treatment": disease_info["treatment"],
                "warning": row["warning"],
            },
        })

    except Exception as exc:
        return jsonify({
            "success": False,
            "message": f"Terjadi kesalahan saat mengambil detail: {str(exc)}"
        }), 500


@app.route("/api/history/<int:analysis_id>", methods=["DELETE"])
def delete_history(analysis_id: int):
    """Delete a single analysis record and its associated image file."""
    try:
        # --- Check Authentication ---
        auth_err = check_auth()
        if auth_err:
            return auth_err

        with get_db() as conn:
            cursor = conn.cursor()

            # Fetch the record to get the filename before deletion
            cursor.execute("SELECT * FROM analyses WHERE id = ?", (analysis_id,))
            row = cursor.fetchone()

            if row is None:
                return jsonify({
                    "success": False,
                    "message": "Data analisis tidak ditemukan."
                }), 404

            # Remove the image file from disk (ignore if already gone)
            image_path = os.path.join(UPLOAD_FOLDER, row["filename"])
            if os.path.exists(image_path):
                os.remove(image_path)

            cursor.execute("DELETE FROM analyses WHERE id = ?", (analysis_id,))
            conn.commit()

        return jsonify({
            "success": True,
            "message": "Data analisis berhasil dihapus."
        })

    except Exception as exc:
        return jsonify({
            "success": False,
            "message": f"Terjadi kesalahan saat menghapus data: {str(exc)}"
        }), 500


@app.route("/api/history/reset", methods=["POST"])
def reset_history():
    """Delete all analysis records from the database and remove all upload files."""
    try:
        # --- Check Authentication ---
        auth_err = check_auth()
        if auth_err:
            return auth_err

        # Get list of all filenames to delete their files
        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT filename FROM analyses")
            rows = cursor.fetchall()
            
            # Remove all files from upload folder
            for row in rows:
                image_path = os.path.join(UPLOAD_FOLDER, row["filename"])
                if os.path.exists(image_path):
                    try:
                        os.remove(image_path)
                    except Exception:
                        pass

            # Delete all records from analyses table
            cursor.execute("DELETE FROM analyses")
            conn.commit()

        return jsonify({
            "success": True,
            "message": "Semua data analisis berhasil direset."
        })

    except Exception as exc:
        return jsonify({
            "success": False,
            "message": f"Terjadi kesalahan saat mereset data: {str(exc)}"
        }), 500


@app.route("/api/settings/profile", methods=["PUT"])
def update_profile():
    """Update current user's username and/or password."""
    try:
        # --- Check Authentication ---
        auth_err = check_auth()
        if auth_err:
            return auth_err

        data = request.get_json(silent=True) or {}
        new_username = data.get("username")
        current_password = data.get("current_password")
        new_password = data.get("new_password")

        if not new_username:
            return jsonify({
                "success": False,
                "message": "Username baru wajib diisi."
            }), 400

        user_id = session["user_id"]

        with get_db() as conn:
            cursor = conn.cursor()
            # Fetch current user details
            cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
            user = cursor.fetchone()

            if not user:
                return jsonify({
                    "success": False,
                    "message": "User tidak ditemukan."
                }), 404

            # Verify current password if changing username or setting new password
            if current_password:
                if not check_password_hash(user["password_hash"], current_password):
                    return jsonify({
                        "success": False,
                        "message": "Password saat ini salah."
                    }), 401
            else:
                return jsonify({
                    "success": False,
                    "message": "Password saat ini wajib dimasukkan untuk konfirmasi keamanan."
                }), 400

            # Check if username is already taken by another user
            if new_username.lower() != user["username"].lower():
                cursor.execute("SELECT id FROM users WHERE username = ? COLLATE NOCASE", (new_username,))
                existing = cursor.fetchone()
                if existing:
                    return jsonify({
                        "success": False,
                        "message": "Username sudah digunakan oleh akun lain."
                    }), 400

            # Update database
            if new_password:
                new_hash = generate_password_hash(new_password)
                cursor.execute(
                    "UPDATE users SET username = ?, password_hash = ? WHERE id = ?",
                    (new_username, new_hash, user_id)
                )
            else:
                cursor.execute(
                    "UPDATE users SET username = ? WHERE id = ?",
                    (new_username, user_id)
                )
            conn.commit()

        # Update session
        session["username"] = new_username

        return jsonify({
            "success": True,
            "message": "Profil berhasil diperbarui.",
            "data": {
                "username": new_username
            }
        })

    except Exception as exc:
        return jsonify({
            "success": False,
            "message": f"Terjadi kesalahan saat memperbarui profil: {str(exc)}"
        }), 500


# ---------- Statistics ----------


@app.route("/api/statistics", methods=["GET"])
def get_statistics():
    """Return aggregate statistics across all analyses."""
    try:
        # --- Check Authentication ---
        auth_err = check_auth()
        if auth_err:
            return auth_err

        with get_db() as conn:
            cursor = conn.cursor()

            # Overall counts
            cursor.execute("SELECT COUNT(*) FROM analyses")
            total = cursor.fetchone()[0]

            cursor.execute("SELECT COUNT(*) FROM analyses WHERE prediction = 'Early Blight'")
            early_blight_count = cursor.fetchone()[0]

            cursor.execute("SELECT COUNT(*) FROM analyses WHERE prediction = 'Late Blight'")
            late_blight_count = cursor.fetchone()[0]

            cursor.execute("SELECT COUNT(*) FROM analyses WHERE prediction = 'Healthy'")
            healthy_count = cursor.fetchone()[0]

            # Average confidence
            cursor.execute("SELECT AVG(confidence) FROM analyses")
            avg_conf = cursor.fetchone()[0]
            average_confidence = round(avg_conf * 100, 1) if avg_conf else 0

            # Distribution percentages (safe against zero-division)
            valid_total = early_blight_count + late_blight_count + healthy_count
            if valid_total > 0:
                early_pct = round(early_blight_count / valid_total * 100, 1)
                late_pct = round(late_blight_count / valid_total * 100, 1)
                healthy_pct = round(healthy_count / valid_total * 100, 1)
            else:
                early_pct = late_pct = healthy_pct = 0

            # Monthly data (last 6 months)
            month_names = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
                           "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
            monthly_data = []
            now = datetime.now()
            for i in range(5, -1, -1):
                target = now - timedelta(days=30 * i)
                month_str = target.strftime("%Y-%m")
                cursor.execute(
                    "SELECT COUNT(*) FROM analyses WHERE strftime('%Y-%m', created_at) = ?",
                    (month_str,),
                )
                count = cursor.fetchone()[0]
                monthly_data.append({
                    "month": month_names[target.month - 1],
                    "count": count,
                })

            # Weekly data (last 4 weeks)
            weekly_data = []
            for i in range(3, -1, -1):
                week_start = now - timedelta(weeks=i, days=now.weekday())
                week_start = week_start.replace(hour=0, minute=0, second=0, microsecond=0)
                week_end = week_start + timedelta(days=7)
                cursor.execute(
                    "SELECT COUNT(*) FROM analyses "
                    "WHERE created_at >= ? AND created_at < ?",
                    (week_start.isoformat(), week_end.isoformat()),
                )
                count = cursor.fetchone()[0]
                weekly_data.append({
                    "week": f"Minggu {4 - i}",
                    "count": count,
                })

        return jsonify({
            "success": True,
            "data": {
                "total_analyses": total,
                "early_blight_count": early_blight_count,
                "late_blight_count": late_blight_count,
                "healthy_count": healthy_count,
                "distribution": {
                    "early_blight": early_pct,
                    "late_blight": late_pct,
                    "healthy": healthy_pct,
                },
                "monthly_data": monthly_data,
                "weekly_data": weekly_data,
                "average_confidence": average_confidence,
                "model_accuracy": 96.8,
            },
        })

    except Exception as exc:
        return jsonify({
            "success": False,
            "message": f"Terjadi kesalahan saat mengambil statistik: {str(exc)}"
        }), 500


@app.route("/api/statistics/export", methods=["GET"])
def export_statistics():
    """Export all analysis records as a downloadable CSV file."""
    try:
        # --- Check Authentication ---
        auth_err = check_auth()
        if auth_err:
            return auth_err

        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM analyses ORDER BY created_at DESC")
            rows = cursor.fetchall()

        # Build CSV in memory
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow([
            "ID", "Tanggal", "File", "Prediksi", "Confidence",
            "Early Blight %", "Late Blight %", "Healthy %",
        ])

        for row in rows:
            writer.writerow([
                row["id"],
                row["created_at"],
                row["original_filename"],
                row["prediction"],
                f"{row['confidence'] * 100:.1f}%",
                f"{row['early_blight_prob'] * 100:.1f}%",
                f"{row['late_blight_prob'] * 100:.1f}%",
                f"{row['healthy_prob'] * 100:.1f}%",
            ])

        response = make_response(output.getvalue())
        response.headers["Content-Type"] = "text/csv; charset=utf-8"
        response.headers["Content-Disposition"] = (
            "attachment; filename=analisis_daun_kentang.csv"
        )
        return response

    except Exception as exc:
        return jsonify({
            "success": False,
            "message": f"Terjadi kesalahan saat export: {str(exc)}"
        }), 500


# ---------- Dataset Info ----------


@app.route("/api/dataset", methods=["GET"])
def get_dataset():
    """Return hardcoded information about the training dataset and model."""
    # --- Check Authentication ---
    auth_err = check_auth()
    if auth_err:
        return auth_err

    return jsonify({
        "success": True,
        "data": {
            "total_images": 2152,
            "classes": [
                {"name": "Early Blight", "count": 1000, "color": "#E76F51"},
                {"name": "Healthy", "count": 152, "color": "#059669"},
                {"name": "Late Blight", "count": 1000, "color": "#ef4444"},
            ],
            "model_info": {
                "name": "MobileNetV2",
                "input_size": "224x224",
                "accuracy": 96.8,
                "framework": "TensorFlow/Keras",
                "total_params": "2.2M",
                "training_epochs": 20,
            },
            "augmentation": [
                "Rotation",
                "Flip Horizontal",
                "Zoom",
                "Brightness Adjustment",
            ],
        },
    })


# ---------- Settings ----------


@app.route("/api/settings", methods=["GET"])
def get_settings():
    """Return the current application settings."""
    try:
        # --- Check Authentication ---
        auth_err = check_auth()
        if auth_err:
            return auth_err

        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM settings WHERE id = 1")
            row = cursor.fetchone()

        if row is None:
            return jsonify({
                "success": False,
                "message": "Pengaturan tidak ditemukan."
            }), 404

        return jsonify({
            "success": True,
            "data": {
                "id": row["id"],
                "confidence_threshold": row["confidence_threshold"],
                "model_name": row["model_name"],
                "created_at": row["created_at"],
            },
        })

    except Exception as exc:
        return jsonify({
            "success": False,
            "message": f"Terjadi kesalahan saat mengambil pengaturan: {str(exc)}"
        }), 500


@app.route("/api/settings", methods=["PUT"])
def update_settings():
    """Update application settings (confidence_threshold and/or model_name)."""
    try:
        # --- Check Authentication ---
        auth_err = check_auth()
        if auth_err:
            return auth_err

        data = request.get_json(silent=True) or {}

        with get_db() as conn:
            cursor = conn.cursor()

            # Fetch current settings as baseline
            cursor.execute("SELECT * FROM settings WHERE id = 1")
            current = cursor.fetchone()

            if current is None:
                return jsonify({
                    "success": False,
                    "message": "Pengaturan tidak ditemukan."
                }), 404

            new_threshold = data.get("confidence_threshold", current["confidence_threshold"])
            new_model = data.get("model_name", current["model_name"])

            cursor.execute(
                "UPDATE settings SET confidence_threshold = ?, model_name = ?, "
                "created_at = ? WHERE id = 1",
                (new_threshold, new_model, datetime.now().isoformat()),
            )
            conn.commit()

            # Return the updated record
            cursor.execute("SELECT * FROM settings WHERE id = 1")
            row = cursor.fetchone()

        return jsonify({
            "success": True,
            "data": {
                "id": row["id"],
                "confidence_threshold": row["confidence_threshold"],
                "model_name": row["model_name"],
                "created_at": row["created_at"],
            },
        })

    except Exception as exc:
        return jsonify({
            "success": False,
            "message": f"Terjadi kesalahan saat memperbarui pengaturan: {str(exc)}"
        }), 500


# ---------- File Serving ----------


@app.route("/uploads/<filename>")
def serve_upload(filename: str):
    """Serve an uploaded image from the uploads directory."""
    return send_from_directory(UPLOAD_FOLDER, filename)


# ---------------------------------------------------------------------------
# Startup
# ---------------------------------------------------------------------------


def create_directories():
    """Ensure all required directories exist."""
    for directory in (UPLOAD_FOLDER, DATABASE_DIR, MODEL_DIR):
        os.makedirs(directory, exist_ok=True)
        print(f"[✓] Directory ready: {directory}")


if __name__ == "__main__":
    print("=" * 60)
    print("  🥔 Daun Kentang AI - Potato Leaf Disease Detection")
    print("=" * 60)

    # 1. Create necessary directories
    create_directories()

    # 2. Initialise the database
    init_db()

    # 3. Load the ML model
    load_model()

    print("-" * 60)
    print(f"  Model loaded  : {'Yes ✓' if model_loaded else 'No ✗ (predictions disabled)'}")
    print(f"  Database       : {DATABASE_PATH}")
    print(f"  Uploads folder : {UPLOAD_FOLDER}")
    print(f"  Server         : http://0.0.0.0:5000")
    print("-" * 60)
    print("  Starting Flask development server …")
    print("=" * 60)

    app.run(host="0.0.0.0", port=5000, debug=True)
