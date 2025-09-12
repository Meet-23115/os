import subprocess
import os

def pause_system_music():
    """
    Pauses/plays system-wide media (like YouTube) by simulating media key press.
    Works on Ubuntu and other Linux distributions.
    """
    try:
        # Method 1: Using xdotool to simulate XF86AudioPlay key
        result = subprocess.run(['xdotool', 'key', 'XF86AudioPlay'], 
                              capture_output=True, text=True)
        if result.returncode == 0:
            print("Media pause/play toggled successfully")
            return True
        else:
            print("xdotool command failed, trying alternative method...")
            return pause_with_dbus()
    except FileNotFoundError:
        print("xdotool not found. Installing or trying alternative method...")
        return pause_with_dbus()
    except Exception as e:
        print(f"Error with xdotool: {e}")
        return pause_with_dbus()

def pause_with_dbus():
    """
    Alternative method using D-Bus to control media players.
    """
    try:
        # Try to find active media players
        result = subprocess.run(['dbus-send', '--print-reply', '--dest=org.freedesktop.DBus',
                               '/org/freedesktop/DBus', 'org.freedesktop.DBus.ListNames'],
                              capture_output=True, text=True)
        
        if 'org.mpris.MediaPlayer2' in result.stdout:
            # Send play-pause command via MPRIS
            subprocess.run(['dbus-send', '--type=method_call', '--dest=org.mpris.MediaPlayer2.chromium',
                           '/org/mpris/MediaPlayer2', 'org.mpris.MediaPlayer2.Player.PlayPause'],
                          capture_output=True)
            print("Media toggled via D-Bus (chromium/browser)")
            return True
        else:
            print("No compatible media player found via D-Bus")
            return False
    except Exception as e:
        print(f"D-Bus method failed: {e}")
        return False

def install_xdotool():
    """
    Installs xdotool if not present (requires sudo privileges).
    """
    try:
        print("Installing xdotool...")
        result = subprocess.run(['sudo', 'apt', 'install', '-y', 'xdotool'], 
                              capture_output=True, text=True)
        if result.returncode == 0:
            print("xdotool installed successfully")
            return True
        else:
            print("Failed to install xdotool")
            return False
    except Exception as e:
        print(f"Error installing xdotool: {e}")
        return False

def check_dependencies():
    """
    Checks if required dependencies are available.
    """
    print("Checking system dependencies...")
    
    # Check xdotool
    try:
        subprocess.run(['xdotool', 'version'], capture_output=True, check=True)
        print("✓ xdotool is available")
        xdotool_available = True
    except (subprocess.CalledProcessError, FileNotFoundError):
        print("✗ xdotool is missing. Install with: sudo apt install xdotool")
        xdotool_available = False
    
    # Check dbus-send (usually pre-installed on Ubuntu)
    try:
        subprocess.run(['which', 'dbus-send'], capture_output=True, check=True)
        print("✓ dbus-send is available")
        dbus_available = True
    except (subprocess.CalledProcessError, FileNotFoundError):
        print("✗ dbus-send is missing (unusual for Ubuntu)")
        dbus_available = False
    
    return xdotool_available

def toggle_media():
    """
    Main function to toggle media playback (pause/play).
    Tries multiple methods for maximum compatibility.
    """
    print("Attempting to toggle media playback...")
    
    # Try the primary method
    if pause_system_music():
        return True
    
    # If all methods fail
    print("\nAll methods failed. Please ensure:")
    print("1. Install xdotool: sudo apt install xdotool")
    print("2. Make sure media is playing in a browser")
    print("3. Try running the script with different permissions")
    return False

# Additional utility functions
def next_track():
    """Simulate next track key press"""
    try:
        subprocess.run(['xdotool', 'key', 'XF86AudioNext'], capture_output=True)
        print("Next track")
        return True
    except Exception as e:
        print(f"Error: {e}")
        return False

def previous_track():
    """Simulate previous track key press"""
    try:
        subprocess.run(['xdotool', 'key', 'XF86AudioPrev'], capture_output=True)
        print("Previous track")
        return True
    except Exception as e:
        print(f"Error: {e}")
        return False

# Example usage
if __name__ == "__main__":
    print("Ubuntu Media Control Script")
    print("=" * 30)
    
    # Check dependencies
    if not check_dependencies():
        print("\nSome dependencies are missing. Please install them first.")
    
    # Toggle media playback
    toggle_media()
    
    print("\nYou can also use these functions:")
    print("- toggle_media() - Pause/play current media")
    print("- next_track() - Skip to next track")
    print("- previous_track() - Go to previous track")