def execute_function(action):
    print("execute_function")
    function_name, prompt = action.split("(")
    prompt = prompt.rstrip(")")
    print(function_name, prompt)
    if function_name == "create_canvas":
        from utils.create_canvas import execute_canvas
        execute_canvas(prompt=prompt)
    if function_name == "google_search":
        from utils.google_search import google
        google(content=prompt)

    
