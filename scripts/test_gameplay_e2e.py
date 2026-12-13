import subprocess
import time
import urllib.request
import json
import os
import websocket # if available, or we can check via simple HTTP devtools

# Start Chrome with remote debugging
chrome_path = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
port = 9222
url = "file:///E:/SWATI%202026/GAME-MELA/infinity-gauntlet-challenge/index.html"

cmd = [
    chrome_path,
    "--headless=new",
    "--disable-gpu",
    f"--remote-debugging-port={port}",
    url
]

proc = subprocess.Popen(cmd)
print("Launched headless Chrome with PID:", proc.pid)
time.sleep(2)

try:
    # Query DevTools list
    resp = urllib.request.urlopen(f"http://127.0.0.1:{port}/json")
    tabs = json.loads(resp.read().decode())
    print("Found tabs:", len(tabs))
    ws_url = tabs[0]["webSocketDebuggerUrl"]
    print("WebSocket Debugger URL:", ws_url)
except Exception as e:
    print("Error connecting to Chrome:", e)
finally:
    proc.terminate()
