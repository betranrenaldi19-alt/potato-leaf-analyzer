import os
import numpy as np
from PIL import Image
import tensorflow as tf

# Paths
MODEL_PATH = r"model\Model_MobileNetV2_DaunKentang.keras"
CENTROID_PATH = r"potato_centroid_balanced.npy"

print("Loading model...")
model = tf.keras.models.load_model(MODEL_PATH)

# Find GAP layer dynamically
gap_layer_name = None
for layer in model.layers:
    if "global_average_pooling" in layer.name.lower():
        gap_layer_name = layer.name
        break

if gap_layer_name is None:
    print("GAP layer not found!")
    exit(1)

gap_layer = model.get_layer(gap_layer_name)
feature_model = tf.keras.Model(inputs=model.input, outputs=gap_layer.output)

# Load centroid
if not os.path.exists(CENTROID_PATH):
    print("Centroid file not found!")
    exit(1)
centroid = np.load(CENTROID_PATH)
print("Centroid shape:", centroid.shape)

def get_similarity(image_path):
    img = Image.open(image_path).convert("RGB")
    img = img.resize((224, 224))
    img_array = np.array(img, dtype=np.float32) / 127.5 - 1.0
    img_array = np.expand_dims(img_array, axis=0)
    
    features = feature_model.predict(img_array, verbose=0)[0]
    norm = np.linalg.norm(features)
    if norm > 0:
        features = features / norm
        
    similarity = np.dot(centroid, features)
    return similarity

# 1. User uploads
user_images = [
    r"uploads\a9b9b903970c481db052685b290190c9.jpg",
    r"uploads\978645647f484929bae06d4b9e40b330.jpg"
]

print("\n--- User's Potato Leaf Uploads ---")
for p in user_images:
    if os.path.exists(p):
        sim = get_similarity(p)
        print(f"  {os.path.basename(p)}: {sim:.4f}")
    else:
        print(f"  {p} does not exist!")

# 2. Tomato Leaves (Non-potato leaves)
tomato_images = [
    r"C:\Users\Betran Renaldi\Downloads\tomato\train\images\1280_jpg.rf.60460c2b8fd26801c9dacabe000a5322.jpg",
    r"C:\Users\Betran Renaldi\Downloads\tomato\train\images\320_jpg.rf.4cabe7cc5f8a74e29195fc680d770981.jpg",
    r"C:\Users\Betran Renaldi\Downloads\tomato\train\images\very-bad-11-_jpg.rf.8aeca926760ee18cabe87b9d3a359505.jpg",
    r"C:\Users\Betran Renaldi\Downloads\tomato\train\images\very-good-88-_jpg.rf.2909d5b2ccabeab6c4511c0e32fab267.jpg"
]

print("\n--- Tomato Leaves (Non-Potato Leaves) ---")
for t in tomato_images:
    if os.path.exists(t):
        sim = get_similarity(t)
        print(f"  {os.path.basename(t)}: {sim:.4f}")

# 3. Non-leaves
non_leaf_images = [
    r"C:\Users\Betran Renaldi\Downloads\1236353.jpg",
    r"C:\Users\Betran Renaldi\Downloads\196936.jpg",
    r"C:\Users\Betran Renaldi\Downloads\3371275.jpg",
    r"C:\Users\Betran Renaldi\Downloads\81634.jpg"
]

print("\n--- Non-Leaves ---")
for n in non_leaf_images:
    if os.path.exists(n):
        sim = get_similarity(n)
        print(f"  {os.path.basename(n)}: {sim:.4f}")
