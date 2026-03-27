from flask import Flask, render_template
from flask_socketio import SocketIO
import serial
import threading
import time

app = Flask(__name__)
socketio = SocketIO(app, cors_allowed_origins="*")


SERIAL_PORT = 'COM13' 
BAUD_RATE = 115200
def read_serial():
    try:
        ser = serial.Serial(SERIAL_PORT, BAUD_RATE)
        while True:
            line = ser.readline().decode('utf-8').strip()
            if line:
                try:
                    x, y, btn = line.split(',')
                    # Broadcast to the web frontend
                    socketio.emit('joystick', {'x': int(x), 'y': int(y), 'btn': int(btn)})
                except ValueError:
                    pass
    except Exception as e:
        print(f"Waiting for Arduino on {SERIAL_PORT}... ({e})")
        time.sleep(2)

@app.route('/')
def index():
    return render_template('index.html')

if __name__ == '__main__':
    # Start serial reading in the background
    threading.Thread(target=read_serial, daemon=True).start()
    print("Starting Lydex Server on http://localhost:5000")
    socketio.run(app, debug=True, port=5000)