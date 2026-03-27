# 3D-Game-Arduino

```cpp
const int SW_PIN = 2; // Pushbutton pin
const int X_PIN = A0; // Joystick X pin
const int Y_PIN = A1; // Joystick Y pin

void setup() {
  Serial.begin(115200);
  pinMode(SW_PIN, INPUT_PULLUP); // Use internal pullup for the button
}

void loop() {
  int xValue = analogRead(X_PIN);
  int yValue = analogRead(Y_PIN);
  int bValue = digitalRead(SW_PIN); // 0 when pressed, 1 when unpressed
  
  // Format: X,Y,Button
  Serial.print(xValue);
  Serial.print(",");
  Serial.print(yValue);
  Serial.print(",");
  Serial.println(bValue);
  
  delay(30); // ~33 updates per second for smooth web control
}
```

### Project Info
- This project is a 3d game developed using Three.js and Arduino. The game features a player who can move around and shoot zombies. The player's health, score, and the number of zombies killed are displayed on the screen. The game also includes a minimap to help the player navigate the environment. The controls are implemented using an Arduino with a joystick and a pushbutton, allowing for an immersive gaming experience.

#### Developed by Ahmed BOURAMDANE on 2026-03-26. All rights reserved.