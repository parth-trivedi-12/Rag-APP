
import sys
import traceback
try:
    from app.main import app
    print("SUCCESS")
except:
    traceback.print_exc()
