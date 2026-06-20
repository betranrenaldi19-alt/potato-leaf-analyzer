import os
import zipfile
import io
from PIL import Image
import numpy as np
import tensorflow as tf

# Paths
ZIP_PATH = r"C:\Users\Betran Renaldi\Downloads\Potato Plant Diseases Data.zip"
MODEL_PATH = r"model\Model_MobileNetV2_DaunKentang.keras"
OUTPUT_PATH = r"potato_centroid_balanced.npy"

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

print(f"Using GAP layer: {gap_layer_name}")
gap_layer = model.get_layer(gap_layer_name)
feature_model = tf.keras.Model(inputs=model.input, outputs=gap_layer.output)

print("Reading ZIP archive...")
z = zipfile.ZipFile(ZIP_PATH)

# Group by class
classes = {
    "Early_blight": [x for x in z.namelist() if x.startswith("PotatoPlants/Potato___Early_blight/") and x.lower().endswith((".jpg", ".jpeg", ".png"))],
    "Late_blight": [x for x in z.namelist() if x.startswith("PotatoPlants/Potato___Late_blight/") and x.lower().endswith((".jpg", ".jpeg", ".png"))],
    "healthy": [x for x in z.namelist() if x.startswith("PotatoPlants/Potato___healthy/") and x.lower().endswith((".jpg", ".jpeg", ".png"))]
}

# Extract features class by class
class_means = []
batch_size = 64

for class_name, paths in classes.items():
    print(f"Processing class '{class_name}' with {len(paths)} images...")
    all_features = []
    
    # Process in batches
    for i in range(0, len(paths), batch_size):
        batch_paths = paths[i:i+batch_size]
        batch_images = []
        for path in batch_paths:
            try:
                data = z.read(path)
                img = Image.open(io.BytesIO(data)).convert("RGB").resize((224, 224))
                img_arr = np.array(img, dtype=np.float32) / 127.5 - 1.0
                batch_images.append(img_arr)
            except Exception as e:
                print(f"Error loading {path}: {e}")
        
        if not batch_images:
            continue
            
        batch_x = np.array(batch_images, dtype=np.float32)
        batch_feats = feature_model.predict(batch_x, verbose=0)
        
        # Normalize features per image
        norms = np.linalg.norm(batch_feats, axis=1, keepdims=True)
        # Avoid division by zero
        norms = np.where(norms == 0, 1.0, norms)
        normalized_feats = batch_feats / norms
        
        all_features.extend(normalized_feats)
        
    if all_features:
        class_mean = np.mean(all_features, axis=0)
        # Normalize the class mean vector
        class_mean_norm = np.linalg.norm(class_mean)
        if class_mean_norm > 0:
            class_mean = class_mean / class_mean_norm
        class_means.append(class_mean)
        print(f"Finished '{class_name}'. Class mean norm: {np.linalg.norm(class_mean):.4f}")

if class_means:
    # Compute the balanced centroid (mean of class means)
    balanced_centroid = np.mean(class_means, axis=0)
    balanced_centroid = balanced_centroid / np.linalg.norm(balanced_centroid)
    
    # Save to disk
    np.save(OUTPUT_PATH, balanced_centroid)
    print(f"[✓] Successfully computed and saved balanced centroid of shape {balanced_centroid.shape} to {OUTPUT_PATH}")
else:
    print("[✗] Error: No features extracted!")
