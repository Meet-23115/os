import sys

def main():
    if len(sys.argv) > 1:
        user_input = " ".join(sys.argv[1:])
        print(f"You said: {user_input}")
        
    else:
        print("No input provided.")

if __name__ == "__main__":
    main()
