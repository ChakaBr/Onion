# Um controle de Xbox virtual para o teste no Windows. Lê uma linha por comando: "cruz direita 60", "analogico direita 300", "botao visao 80".
import sys, time
import vgamepad as vg
P = vg.VX360Gamepad(); X = vg.XUSB_BUTTON
P.update(); time.sleep(1); print("pronto", flush=True)
CRUZ = {"direita": X.XUSB_GAMEPAD_DPAD_RIGHT, "esquerda": X.XUSB_GAMEPAD_DPAD_LEFT, "cima": X.XUSB_GAMEPAD_DPAD_UP, "baixo": X.XUSB_GAMEPAD_DPAD_DOWN}
BOT = {"visao": X.XUSB_GAMEPAD_BACK, "menu": X.XUSB_GAMEPAD_START, "a": X.XUSB_GAMEPAD_A, "b": X.XUSB_GAMEPAD_B, "rb": X.XUSB_GAMEPAD_RIGHT_SHOULDER, "lb": X.XUSB_GAMEPAD_LEFT_SHOULDER}
for l in sys.stdin:
    t, q, ms = l.split()
    if t == "analogico":
        P.left_joystick_float(1.0 if q == "direita" else -1.0 if q == "esquerda" else 0.0, 0.0); P.update(); time.sleep(int(ms) / 1000); P.left_joystick_float(0.0, 0.0); P.update()
    else:
        bs = [(CRUZ if t == "cruz" else BOT)[b] for b in q.split("+")]
        for b in bs: P.press_button(b)
        P.update(); time.sleep(int(ms) / 1000)
        for b in bs: P.release_button(b)
        P.update()
    print("feito", flush=True)
