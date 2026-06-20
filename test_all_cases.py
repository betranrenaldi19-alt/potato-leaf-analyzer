import requests
import os

url_login = "http://127.0.0.1:5000/api/login"
url_predict = "http://127.0.0.1:5000/api/predict"

session = requests.Session()
session.post(url_login, json={"username": "admin", "password": "admin"})

test_images = [
    # Potato leaves
    (r"uploads\a9b9b903970c481db052685b290190c9.jpg", "Potato Leaf (User 1)"),
    (r"uploads\978645647f484929bae06d4b9e40b330.jpg", "Potato Leaf (User 2)"),
    # Tomato leaves
    (r"C:\Users\Betran Renaldi\Downloads\tomato\train\images\1280_jpg.rf.60460c2b8fd26801c9dacabe000a5322.jpg", "Tomato Leaf 1"),
    (r"C:\Users\Betran Renaldi\Downloads\tomato\train\images\320_jpg.rf.4cabe7cc5f8a74e29195fc680d770981.jpg", "Tomato Leaf 2"),
    (r"C:\Users\Betran Renaldi\Downloads\tomato\train\images\very-bad-11-_jpg.rf.8aeca926760ee18cabe87b9d3a359505.jpg", "Tomato Leaf 3"),
    (r"C:\Users\Betran Renaldi\Downloads\tomato\train\images\very-good-88-_jpg.rf.2909d5b2ccabeab6c4511c0e32fab267.jpg", "Tomato Leaf 4"),
    # Non-leaves
    (r"C:\Users\Betran Renaldi\Downloads\1236353.jpg", "Non-Leaf (Object 1)"),
    (r"C:\Users\Betran Renaldi\Downloads\196936.jpg", "Non-Leaf (Object 2)"),
    (r"C:\Users\Betran Renaldi\Downloads\3371275.jpg", "Non-Leaf (Object 3)"),
    (r"C:\Users\Betran Renaldi\Downloads\81634.jpg", "Non-Leaf (Object 4)"),
]

print(f"{'Type':<25} | {'Filename':<35} | {'Prediction':<15} | {'Conf':<6} | {'Warning?':<8}")
print("-" * 100)

for path, desc in test_images:
    if os.path.exists(path):
        with open(path, "rb") as f:
            resp = session.post(url_predict, files={"file": f})
            if resp.status_code == 200:
                data = resp.json()["data"]
                pred = data["prediction"]
                conf = f"{data['confidence']*100:.1f}%"
                warning = "YES" if data["warning"] else "NO"
                print(f"{desc:<25} | {os.path.basename(path):<35} | {pred:<15} | {conf:<6} | {warning:<8}")
            else:
                print(f"{desc:<25} | {os.path.basename(path):<35} | ERROR {resp.status_code:<10} | {'-':<6} | {'-':<8}")
    else:
        print(f"{desc:<25} | {'NOT FOUND':<35} | {'-':<15} | {'-':<6} | {'-':<8}")
