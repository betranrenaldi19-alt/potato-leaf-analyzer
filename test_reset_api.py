import requests

url_login = "http://127.0.0.1:5000/api/login"
url_stats = "http://127.0.0.1:5000/api/statistics"
url_reset = "http://127.0.0.1:5000/api/history/reset"

session = requests.Session()

# 1. Login
print("Logging in...")
login_resp = session.post(url_login, json={"username": "admin", "password": "admin"})
print("Login response:", login_resp.json())

# 2. Get stats before reset
print("\n--- Statistics BEFORE Reset ---")
stats_resp = session.get(url_stats)
stats_before = stats_resp.json()["data"] if stats_resp.status_code == 200 else None
if stats_before:
    print(f"Total analyses     : {stats_before['total_analyses']}")
    print(f"Early blight count : {stats_before['early_blight_count']}")
    print(f"Late blight count  : {stats_before['late_blight_count']}")
    print(f"Healthy count      : {stats_before['healthy_count']}")

# 3. Call Reset
print("\nResetting all history...")
reset_resp = session.post(url_reset)
print("Reset response:", reset_resp.json())

# 4. Get stats after reset
print("\n--- Statistics AFTER Reset ---")
stats_resp = session.get(url_stats)
stats_after = stats_resp.json()["data"] if stats_resp.status_code == 200 else None
if stats_after:
    print(f"Total analyses     : {stats_after['total_analyses']}")
    print(f"Early blight count : {stats_after['early_blight_count']}")
    print(f"Late blight count  : {stats_after['late_blight_count']}")
    print(f"Healthy count      : {stats_after['healthy_count']}")
    
    assert stats_after['total_analyses'] == 0, "Error: Total analyses is not zero after reset!"
    print("\n[✓] Assertion passed: total_analyses is 0!")
