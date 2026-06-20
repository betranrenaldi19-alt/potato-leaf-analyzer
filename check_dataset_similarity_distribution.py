import os
import zipfile
import io
from PIL import Image
import numpy as np
import tensorflow as tf
import random

ZIP_PATH = r"C:\Users\Betran Renaldi\Downloads\Potato Plant Diseases Data.zip"
MODEL_PATH = r"model\Model_MobileNetV2_DaunKentang.keras"
CENTROID_PATH = r"potato_centroid_balanced.npy"

model = tf.keras.models.load_model(MODEL_PATH)
gap_layer_name = None
for layer in model.layers:
    if "global_average_pooling" in layer.name.lower():
        gap_layer_name = layer.name
        break
gap_layer = model.get_layer(gap_layer_name)
feature_model = tf.keras.Model(inputs=model.input, outputs=gap_layer.output)

centroid = np.load(CENTROID_PATH)
z = zipfile.ZipFile(ZIP_PATH)

classes = {
    "Early_blight": [x for x in z.namelist() if x.startswith("PotatoPlants/Potato___Early_blight/") and x.lower().endswith((".jpg", ".jpeg", ".png"))],
    "Late_blight": [x for x in z.namelist() if x.startswith("PotatoPlants/Potato___Late_blight/") and x.lower().endswith((".jpg", ".jpeg", ".png"))],
    "healthy": [x for x in z.namelist() if x.startswith("PotatoPlants/Potato___healthy/") and x.lower().endswith((".jpg", ".jpeg", ".png"))]
}

random.seed(42)

for class_name, paths in classes.items():
    sample_paths = random.sample(paths, min(100, len(paths)))
    sims = []
    
    batch_size = 32
    for i in range(0, len(sample_paths), batch_size):
        batch = sample_paths[i:i+batch_size]
        batch_images = []
        for p in batch:
            try:
                data = z.read(p)
                img = Image.open(io.BytesIO(data)).convert("RGB").resize((224, 224))
                img_arr = np.array(img, dtype=np.float32) / 127.5 - 1.0
                batch_images.append(img_arr)
            except:
                pass
        if batch_images:
            batch_x = np.array(batch_images, dtype=np.float32)
            feats = feature_model.predict(batch_x, verbose=0)
            norms = np.linalg.norm(feats, axis=1, keepdims=True)
            norms = np.where(norms == 0, 1.0, norms)
            norm_feats = feats / norms
            batch_sims = np.dot(norm_feats, centroid)
            sims.extend(batch_sims)
            
    print(f"Class '{class_name}': Min={min(sims):.4f}, Max={max(sims):.4f}, Mean={np.mean(sims):.4f}")
