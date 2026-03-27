import threading
import time
import os
import serial
import serial.tools.list_ports
from flask import Flask, render_template, send_from_directory
from flask_socketio import SocketIO, emit

app = Flask(__name__, static_folder='static')
socketio = SocketIO(app, cors_allowed_origins="*")

# Global serial control
ser = None
running = True
reconnect_delay = 1
max_reconnect_delay = 32

PORT_FILE = 'selected_port.txt'

def get_saved_port():
    """Read the previously selected port from file."""
    try:
        with open(PORT_FILE, 'r') as f:
            port = f.read().strip()
            if port:
                return port
    except FileNotFoundError:
        pass
    return None

def save_port(port):
    """Save the selected port to file."""
    with open(PORT_FILE, 'w') as f:
        f.write(port)

def list_serial_ports():
    """Return a list of available serial ports with descriptions."""
    ports = serial.tools.list_ports.comports()
    return [(port.device, port.description) for port in ports]

def test_port(port):
    """Try to open the port to see if it's available. Returns (success, message)."""
    try:
        s = serial.Serial(port, 115200, timeout=1)
        s.close()
        return (True, "Available")
    except (serial.SerialException, PermissionError) as e:
        return (False, f"could not open port '{port}': {e}")
    except Exception as e:
        return (False, f"unexpected error: {e}")

def select_serial_port():
    """Interactive port selection with persistence."""
    saved = get_saved_port()
    if saved:
        available, msg = test_port(saved)
        if available:
            print(f"Using saved port: {saved}")
            return saved
        else:
            print(f"Saved port {saved} is no longer available: {msg}")
            # Delete the stale file
            try:
                os.remove(PORT_FILE)
            except OSError:
                pass

    ports = list_serial_ports()
    if not ports:
        print("No serial ports found. Joystick will be disabled.")
        return None

    print("\nAvailable serial ports:")
    for i, (dev, desc) in enumerate(ports):
        available, msg = test_port(dev)
        status = "✓ available" if available else f"✗ {msg}"
        print(f"{i+1}: {dev} - {desc} [{status}]")

    while True:
        choice = input("\nSelect port number (or 'none' to skip): ").strip()
        if choice.lower() == 'none':
            return None
        try:
            idx = int(choice) - 1
            if 0 <= idx < len(ports):
                selected_port = ports[idx][0]
                available, msg = test_port(selected_port)
                if available:
                    save_port(selected_port)
                    return selected_port
                else:
                    print(f"❌ Port {selected_port} is not available: {msg}")
                    print("Please close any program using it (Arduino IDE, Serial Monitor, etc.) and try again, or choose another port.")
            else:
                print("Invalid selection.")
        except ValueError:
            print("Please enter a number or 'none'.")

def read_serial(port):
    """Background thread: read from serial and emit joystick data with backoff."""
    global ser, reconnect_delay
    while running:
        if ser is None or not ser.is_open:
            try:
                if ser:
                    ser.close()
                ser = serial.Serial(port, 115200, timeout=1)
                print(f"✅ Serial connected on {port}")
                reconnect_delay = 1
            except Exception as e:
                print(f"⚠️  Cannot open {port}: {e} (retrying in {reconnect_delay}s)")
                time.sleep(reconnect_delay)
                reconnect_delay = min(reconnect_delay * 2, max_reconnect_delay)
                continue

        try:
            line = ser.readline().decode('utf-8').strip()
            if line:
                parts = line.split(',')
                if len(parts) == 3:
                    x, y, btn = map(int, parts)
                    norm_x = (x - 512) / 512.0
                    norm_y = (y - 512) / 512.0
                    button_pressed = (btn == 0)
                    socketio.emit('joystick', {
                        'x': norm_x,
                        'y': norm_y,
                        'fire': button_pressed
                    })
        except Exception as e:
            print(f"⚠️  Serial read error: {e}")
            if ser and ser.is_open:
                ser.close()
            ser = None
            time.sleep(1)

@app.route('/')
def index():
    return render_template('index.html')

@socketio.on('connect')
def handle_connect(auth=None):  # Accept optional auth argument
    print('Client connected')
    emit('status', {'message': 'Connected to server'})

if __name__ == '__main__':
    # Select port once at startup (no reloader)
    selected_port = select_serial_port()
    if selected_port:
        print(f"Will attempt to connect to {selected_port}...")
        serial_reader_thread = threading.Thread(target=read_serial, args=(selected_port,), daemon=True)
        serial_reader_thread.start()
    else:
        print("Running without joystick support. Use keyboard and mouse.")

    # Run Flask with reloader disabled to avoid duplicate serial connections
    socketio.run(app, debug=True, host='0.0.0.0', port=5000, use_reloader=False)