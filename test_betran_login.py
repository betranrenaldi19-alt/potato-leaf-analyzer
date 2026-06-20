import requests

url_login = "http://127.0.0.1:5000/api/login"

session1 = requests.Session()
# Test lowercase
print("Testing login with lowercase 'betran'...")
r1 = session1.post(url_login, json={"username": "betran", "password": "admin"})
print("Response 1:", r1.json())
assert r1.json()["success"] == True, "Failed to login with lowercase 'betran'!"

session2 = requests.Session()
# Test capitalized
print("\nTesting login with capitalized 'Betran'...")
r2 = session2.post(url_login, json={"username": "Betran", "password": "admin"})
print("Response 2:", r2.json())
assert r2.json()["success"] == True, "Failed to login with capitalized 'Betran'!"

print("\n[✓] Case-insensitivity check passed successfully!")
