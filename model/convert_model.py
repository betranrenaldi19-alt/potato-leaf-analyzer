import os
import tensorflow as tf

current_dir = os.path.dirname(os.path.abspath(__file__))
model_path = os.path.join(current_dir, "Model_MobileNetV2_DaunKentang.keras")
tflite_path = os.path.join(current_dir, "Model_MobileNetV2_DaunKentang.tflite")

if not os.path.exists(model_path):
    print("Error: Keras model not found at", model_path)
    exit(1)

print("Loading Keras model from:", model_path)
model = tf.keras.models.load_model(model_path)

print("Converting to TensorFlow Lite...")
converter = tf.lite.TFLiteConverter.from_keras_model(model)
converter.optimizations = [tf.lite.Optimize.DEFAULT]
tflite_model = converter.convert()

print("Saving TFLite model to:", tflite_path)
with open(tflite_path, "wb") as f:
    f.write(tflite_model)

print("Success! Model converted.")
print(f"Keras size: {os.path.getsize(model_path) / 1024 / 1024:.2f} MB")
print(f"TFLite size: {os.path.getsize(tflite_path) / 1024 / 1024:.2f} MB")
