import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Minimize2, X, RotateCcw, Volume2, Send, Loader } from 'lucide-react';

export default function AIWindowWithPython() {
  const [isListening, setIsListening] = useState(false);
  const [aiResponse, setAiResponse] = useState("");
  const [isMinimized, setIsMinimized] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentInput, setCurrentInput] = useState("");
  const [windowSize, setWindowSize] = useState({ width: 400, height: 300 });
  const [position, setPosition] = useState({ x: window.innerWidth - 420, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [conversationHistory, setConversationHistory] = useState([]);
  const [backendStatus, setBackendStatus] = useState('disconnected');
  const windowRef = useRef(null);
  const inputRef = useRef(null);

  // Check backend health on component mount
  useEffect(() => {
    checkBackendHealth();
  }, []);

  const checkBackendHealth = async () => {
    try {
      const response = await fetch('http://127.0.0.1:5000/api/health');
      if (response.ok) {
        setBackendStatus('connected');
        setAiResponse("AI Backend connected successfully!");
      } else {
        setBackendStatus('error');
        setAiResponse("Backend connection failed");
      }
    } catch (error) {
      setBackendStatus('error');
      setAiResponse("Cannot connect to Python backend. Make sure it's running on port 5000.");
    }
  };

  // Send command to Python backend
  const sendToPythonBackend = async (input) => {
    setIsProcessing(true);
    try {
      const response = await fetch('http://127.0.0.1:5000/api/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ input: input })
      });

      const data = await response.json();
      
      if (data.success) {
        const { parsed_response, raw_response } = data;
        
        // Add to conversation history
        const newEntry = {
          id: Date.now(),
          input: input,
          intent: parsed_response.intent,
          action: parsed_response.action,
          output: parsed_response.output,
          raw: raw_response,
          timestamp: new Date().toLocaleTimeString()
        };
        
        setConversationHistory(prev => [newEntry, ...prev.slice(0, 4)]); // Keep last 5
        setAiResponse(parsed_response.output);
        
        return parsed_response;
      } else {
        setAiResponse(`Error: ${data.error} - ${data.message}`);
        return null;
      }
    } catch (error) {
      setAiResponse(`Connection error: ${error.message}`);
      return null;
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle input submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentInput.trim() || isProcessing) return;
    
    await sendToPythonBackend(currentInput);
    setCurrentInput("");
  };

  // Handle voice activation (simulation)
  const toggleListening = () => {
    setIsListening(!isListening);
    if (!isListening) {
      setAiResponse("Voice recognition activated... (simulated)");
      // In a real implementation, you'd start speech recognition here
      setTimeout(() => {
        setIsListening(false);
        setCurrentInput("take a screenshot"); // Simulate voice input
      }, 2000);
    }
  };

  // Dragging logic
  const handleMouseDown = (e) => {
    if (e.target.closest('.resize-handle') || e.target.closest('.control-button') || e.target.closest('.no-drag')) return;
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      const newX = Math.max(0, Math.min(window.innerWidth - windowSize.width, e.clientX - dragStart.x));
      const newY = Math.max(0, Math.min(window.innerHeight - windowSize.height, e.clientY - dragStart.y));
      setPosition({ x: newX, y: newY });
    }
    if (isResizing) {
      const newWidth = Math.max(350, e.clientX - position.x);
      const newHeight = Math.max(200, e.clientY - position.y);
      setWindowSize({ width: newWidth, height: newHeight });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
  };

  const handleResizeStart = (e) => {
    e.stopPropagation();
    setIsResizing(true);
  };

  useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, dragStart, position, windowSize]);

  const getStatusColor = () => {
    switch (backendStatus) {
      case 'connected': return 'bg-green-400';
      case 'error': return 'bg-red-400';
      default: return 'bg-yellow-400';
    }
  };

  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      <div 
        ref={windowRef}
        className="pointer-events-auto absolute bg-gray-900/95 backdrop-blur-lg border border-gray-700 rounded-lg shadow-2xl overflow-hidden"
        style={{
          left: position.x,
          top: position.y,
          width: windowSize.width,
          height: isMinimized ? 40 : windowSize.height,
          transition: isDragging || isResizing ? 'none' : 'height 0.2s ease-out'
        }}
        onMouseDown={handleMouseDown}
      >
        {/* Title Bar */}
        <div className="bg-gray-800 px-3 py-2 flex items-center justify-between cursor-move border-b border-gray-700">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${getStatusColor()} ${isListening || isProcessing ? 'animate-pulse' : ''}`}></div>
            <span className="text-gray-200 text-sm font-medium">Python AI Assistant</span>
            {isProcessing && <Loader size={12} className="text-blue-400 animate-spin" />}
          </div>
          
          <div className="flex items-center space-x-1">
            <button 
              onClick={() => setIsMinimized(!isMinimized)}
              className="control-button w-6 h-6 rounded flex items-center justify-center hover:bg-gray-700 transition-colors"
            >
              <Minimize2 size={12} className="text-gray-300" />
            </button>
            <button 
              onClick={() => {
                setPosition({ x: window.innerWidth - 420, y: 20 });
                checkBackendHealth();
              }}
              className="control-button w-6 h-6 rounded flex items-center justify-center hover:bg-gray-700 transition-colors"
            >
              <RotateCcw size={12} className="text-gray-300" />
            </button>
          </div>
        </div>

        {/* Content */}
        {!isMinimized && (
          <div className="flex flex-col h-full">
            {/* Response Area */}
            <div className="flex-1 p-4 overflow-y-auto">
              <div className="text-xs text-gray-400 mb-2">AI Response</div>
              <div className="text-sm text-gray-200 bg-gray-800/50 rounded-lg p-3 mb-4 min-h-[60px] max-h-32 overflow-y-auto">
                {isProcessing ? (
                  <div className="flex items-center space-x-2">
                    <Loader size={16} className="text-blue-400 animate-spin" />
                    <span>Processing with Python backend...</span>
                  </div>
                ) : (
                  aiResponse || "AI Assistant ready. Enter a command below."
                )}
              </div>

              {/* Recent History */}
              {conversationHistory.length > 0 && (
                <div className="mb-4">
                  <div className="text-xs text-gray-400 mb-2">Recent Commands</div>
                  <div className="space-y-2 max-h-24 overflow-y-auto">
                    {conversationHistory.slice(0, 2).map(entry => (
                      <div key={entry.id} className="text-xs bg-gray-800/30 rounded p-2">
                        <div className="text-gray-300">Intent: <span className="text-blue-400">{entry.intent}</span></div>
                        <div className="text-gray-300">Action: <span className="text-green-400">{entry.action}</span></div>
                        <div className="text-gray-500 text-right">{entry.timestamp}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-gray-700 no-drag">
              <div className="flex space-x-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={currentInput}
                  onChange={(e) => setCurrentInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSubmit(e)}
                  placeholder="Enter AI command..."
                  className="flex-1 bg-gray-800 text-gray-200 text-sm px-3 py-2 rounded border border-gray-600 focus:outline-none focus:border-blue-500"
                  disabled={isProcessing}
                />
                <button 
                  onClick={handleSubmit}
                  disabled={!currentInput.trim() || isProcessing}
                  className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-3 py-2 rounded transition-colors"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>

            {/* Controls */}
            <div className="p-4 pt-0 flex items-center justify-center space-x-3 no-drag">
              <button 
                onClick={toggleListening}
                disabled={isProcessing}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all disabled:opacity-50 ${
                  isListening 
                    ? 'bg-red-500 hover:bg-red-600' 
                    : 'bg-blue-500 hover:bg-blue-600'
                }`}
              >
                {isListening ? (
                  <MicOff size={16} className="text-white" />
                ) : (
                  <Mic size={16} className="text-white" />
                )}
              </button>
              
              <button 
                onClick={checkBackendHealth}
                className="w-10 h-10 rounded-full bg-gray-700 hover:bg-gray-600 flex items-center justify-center transition-colors"
              >
                <Volume2 size={16} className="text-gray-200" />
              </button>
            </div>
          </div>
        )}

        {/* Resize Handle */}
        {!isMinimized && (
          <div 
            className="resize-handle absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
            onMouseDown={handleResizeStart}
          >
            <div className="absolute bottom-1 right-1 w-2 h-2 border-r-2 border-b-2 border-gray-500"></div>
          </div>
        )}
      </div>

      {/* Background demonstration area */}
      <div className="pointer-events-auto fixed inset-0 bg-gray-100 -z-10">
        <div className="p-8">
          <h1 className="text-3xl font-bold mb-6">AI OS Desktop</h1>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
            {/* Simulated Text Editor */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-lg font-semibold mb-4">Text Editor</h2>
              <textarea 
                className="w-full h-32 p-3 border border-gray-300 rounded resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Type here... The AI window won't steal focus!"
                defaultValue="This is a simulated text editor. Notice how the floating AI window doesn't interfere with your typing when it appears in the top-right corner."
              />
            </div>

            {/* System Info */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-lg font-semibold mb-4">System Info</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Python Backend:</span>
                  <span className={`px-2 py-1 rounded text-xs ${
                    backendStatus === 'connected' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {backendStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Available Functions:</span>
                  <span className="text-gray-600">3</span>
                </div>
                <div className="flex justify-between">
                  <span>Commands Processed:</span>
                  <span className="text-gray-600">{conversationHistory.length}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => setCurrentInput("take a screenshot")}
                  className="bg-blue-500 text-white py-2 px-3 rounded text-sm hover:bg-blue-600 transition-colors"
                >
                  Screenshot
                </button>
                <button 
                  onClick={() => setCurrentInput("make a file")}
                  className="bg-green-500 text-white py-2 px-3 rounded text-sm hover:bg-green-600 transition-colors"
                >
                  New File
                </button>
                <button 
                  onClick={() => setCurrentInput("edit a file")}
                  className="bg-purple-500 text-white py-2 px-3 rounded text-sm hover:bg-purple-600 transition-colors"
                >
                  Edit File
                </button>
                <button 
                  onClick={checkBackendHealth}
                  className="bg-gray-500 text-white py-2 px-3 rounded text-sm hover:bg-gray-600 transition-colors"
                >
                  Check Status
                </button>
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-lg font-semibold mb-4">Instructions</h2>
              <div className="text-sm text-gray-600 space-y-2">
                <p>• Start the Python backend: <code className="bg-gray-100 px-1 rounded">python ai_backend.py</code></p>
                <p>• The AI window appears in the top-right corner</p>
                <p>• Type commands or use the microphone button</p>
                <p>• Drag the title bar to move the window</p>
                <p>• Drag the corner handle to resize</p>
                <p>• Click the quick action buttons to test commands</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}