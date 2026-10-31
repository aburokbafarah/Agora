"""Test-only controllable JWKS clock. Never configured by normal runtime."""
import threading
class FakeClock:
    def __init__(self,value=1000.0):self.value=value;self.lock=threading.Lock()
    def __call__(self):
        with self.lock:return self.value
    def advance(self,seconds):
        if seconds<0:raise ValueError('Clock must be monotonic')
        with self.lock:self.value+=seconds
