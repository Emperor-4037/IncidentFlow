from passlib.context import CryptContext
import traceback

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

try:
    print("Testing get_password_hash...")
    hash1 = pwd_context.hash("TestPass123!")
    print(f"Hash: {hash1}")
    print("Testing verify_password...")
    valid = pwd_context.verify("TestPass123!", hash1)
    print(f"Valid: {valid}")
except Exception as e:
    print("Exception!")
    traceback.print_exc()
