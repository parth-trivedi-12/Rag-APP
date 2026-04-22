import requests
import os
import time

BASE_URL = "http://localhost:8000"
FILE_PATH = "/Users/yuvi/Documents/MERN/Parth/Yuvraj Resume.pdf"

def main():
    email = "test@example.com"
    password = "password123"
    
    # Try register
    print("Attempting registration...")
    try:
        r = requests.post(f"{BASE_URL}/auth/register", json={
            "email": email,
            "password": password,
            "full_name": "Test User"
        })
        print(f"Register response: {r.status_code}")
        if r.status_code == 400:
             print("User likely already exists, proceeding to login.")
    except Exception as e:
        print(f"Register failed: {e}")
        return

    # Login
    print("Logging in...")
    r = requests.post(f"{BASE_URL}/auth/login", json={
        "email": email,
        "password": password
    })
    
    if r.status_code != 200:
        print(f"Login failed: {r.text}")
        return

    data = r.json()
    token = data["access_token"]
    print(f"Login successful. Token: {token[:10]}...")

    # Upload
    if not os.path.exists(FILE_PATH):
        print(f"File not found at: {FILE_PATH}")
        return

    print(f"Uploading file: {FILE_PATH}")
    with open(FILE_PATH, "rb") as f:
        files = {"file": f}
        headers = {"Authorization": f"Bearer {token}"}
        r = requests.post(f"{BASE_URL}/documents/upload", files=files, headers=headers)
        print(f"Upload response: {r.status_code}")
        print(f"Upload body: {r.text}")

    # Wait for processing (3 seconds)
    print("Waiting for processing...")
    time.sleep(3)

    # Check List
    headers = {"Authorization": f"Bearer {token}"}
    r = requests.get(f"{BASE_URL}/documents/list", headers=headers)
    print(f"Document list: {r.text}")

if __name__ == "__main__":
    main()
