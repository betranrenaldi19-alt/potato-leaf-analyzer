import requests

url_login = "http://127.0.0.1:5000/api/login"
url_profile = "http://127.0.0.1:5000/api/settings/profile"

session = requests.Session()

# 1. Login with default admin/admin
print("1. Logging in as admin...")
r = session.post(url_login, json={"username": "admin", "password": "admin"})
print("Response:", r.json())
assert r.json()["success"] == True, "Failed to login as admin!"

# 2. Update profile to superadmin/superadmin
print("\n2. Updating profile to superadmin...")
r_update = session.put(url_profile, json={
    "username": "superadmin",
    "new_password": "superadmin",
    "current_password": "admin"
})
print("Update response:", r_update.json())
assert r_update.json()["success"] == True, "Failed to update profile to superadmin!"

# 3. Test old login admin/admin (should fail)
print("\n3. Testing old credentials (admin/admin)...")
session_fail = requests.Session()
r_fail = session_fail.post(url_login, json={"username": "admin", "password": "admin"})
print("Response:", r_fail.json())
assert r_fail.json()["success"] == False, "Old login still worked! Security failure!"

# 4. Test new login superadmin/superadmin (should succeed)
print("\n4. Testing new credentials (superadmin/superadmin)...")
session_new = requests.Session()
r_new = session_new.post(url_login, json={"username": "superadmin", "password": "superadmin"})
print("Response:", r_new.json())
assert r_new.json()["success"] == True, "Failed to login with new credentials!"

# 5. Restore back to admin/admin
print("\n5. Restoring back to admin/admin...")
r_restore = session_new.put(url_profile, json={
    "username": "admin",
    "new_password": "admin",
    "current_password": "superadmin"
})
print("Restore response:", r_restore.json())
assert r_restore.json()["success"] == True, "Failed to restore admin/admin!"

print("\n[✓] All assertions passed successfully!")
