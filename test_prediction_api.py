import requests
import os

url_login = "http://127.0.0.1:5000/api/login"
url_predict = "http://127.0.0.1:5000/api/predict"

session = requests.Session()

# 1. Login
print("Logging in...")
login_resp = session.post(url_login, json={"username": "admin", "password": "admin"})
print("Login status:", login_resp.status_code)
print("Login response:", login_resp.json())

# 2. Predict user potato leaf
user_leaf = r"uploads\a9b9b903970c481db052685b290190c9.jpg"
print(f"\nTesting user potato leaf: {user_leaf}")
if os.path.exists(user_leaf):
    with open(user_leaf, "rb") as f:
        files = {"file": f}
        resp = session.post(url_predict, files=files)
        print("Response code:", resp.status_code)
        print("Response JSON:")
        import json
        print(json.dumps(resp.json(), indent=2))
else:
    print(f"File {user_leaf} not found!")

# 3. Predict tomato leaf (non-potato leaf)
tomato_leaf = r"C:\Users\Betran Renaldi\Downloads\tomato\train\images\1280_jpg.rf.60460c2b8fd26801c9dacabe000a5322.jpg"
print(f"\nTesting tomato leaf (non-potato): {tomato_leaf}")
if os.path.exists(tomato_leaf):
    with open(tomato_leaf, "rb") as f:
        files = {"file": f}
        resp = session.post(url_predict, files=files)
        print("Response code:", resp.status_code)
        print("Response JSON:")
        import json
        print(json.dumps(resp.json(), indent=2))
else:
    print(f"File {tomato_leaf} not found!")
