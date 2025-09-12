const { app, BrowserWindow, screen } = require("electron");
const express = require("express");

let win;
const server = express();

server.use(express.json());
server.use(express.urlencoded({ extended: true })); 

function calculateWindowHeight(text) {
  // Estimate height based on text length
  const baseHeight = 120; // minimum height for padding and styling
  const charWidth = 7; // approximate character width in pixels
  const windowWidth = 360; // content width (400 - 40 padding)
  const lineHeight = 24; // line height in pixels

  // Calculate approximate number of lines
  const charsPerLine = Math.floor(windowWidth / charWidth);
  const estimatedLines = Math.ceil(text.length / charsPerLine);

  // Calculate height with some padding
  const calculatedHeight = Math.max(
    baseHeight + estimatedLines * lineHeight,
    150 // minimum height
  );
  // Cap at reasonable maximum
  return Math.min(calculatedHeight, 600);
}
function showListeningWindow() {
  const { width } = screen.getPrimaryDisplay().workAreaSize;

  let listenWin = new BrowserWindow({
    width: 400,
    height: 200,
    x: Math.floor((width - 400) / 2),
    y: 50,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    focusable: false, // doesn't steal focus
    resizable: false,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  const htmlContent = `
    <html>
    <head>
      <style>
        body {
          margin: 0;
          height: 100vh;
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .bars {
          display: flex;
          align-items: flex-end;
          justify-content: center;
          gap: 6px;
          height: 100px;
        }

        .bar {
          width: 6px;
          background: linear-gradient(180deg, #3498db, #2ecc71);
          border-radius: 3px;
          animation: bounce 1s infinite ease-in-out;
        }

        .bar:nth-child(1) { animation-delay: 0s; }
        .bar:nth-child(2) { animation-delay: 0.1s; }
        .bar:nth-child(3) { animation-delay: 0.2s; }
        .bar:nth-child(4) { animation-delay: 0.3s; }
        .bar:nth-child(5) { animation-delay: 0.4s; }

        @keyframes bounce {
          0%, 100% {
            height: 20px;
          }
          50% {
            height: 100px;
          }
        }
      </style>
    </head>
    <body>
      <div class="bars">
        <div class="bar"></div>
        <div class="bar"></div>
        <div class="bar"></div>
        <div class="bar"></div>
        <div class="bar"></div>
      </div>

      <script>
        const { ipcRenderer } = require('electron');
        ipcRenderer.on('stop-listening', () => {
          window.close();
        });
      </script>
    </body>
    </html>
  `;

  listenWin.loadURL(
    `data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`
  );

  listenWin.once("ready-to-show", () => {
    listenWin.show();
  });

  return {
    close: () => {
      if (listenWin) {
        listenWin.close();
        listenWin = null;
      }
    },
  };
}

function getInput(content = "AI Output Window") {
  // Get screen size
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  const windowHeight = calculateWindowHeight(content);

  win = new BrowserWindow({
    width: 500,
    height: windowHeight + 80, // Extra height for input field
    x: Math.floor((width - 500) / 2), // Center horizontally
    y: 20, // 20px from top
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    focusable: true, // Changed to true to allow input focus
    resizable: false,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  const htmlContent = `
    <html>
    <head>
      <style>
        body {
          margin: 0;
          color: #2c3e50;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          min-height: 100vh;
          padding: 20px;
          box-sizing: border-box;
          overflow: hidden;
          opacity: 0;
          transform: translateY(-50px) scale(0.9);
          animation: slideIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        
        @keyframes slideIn {
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        
        @keyframes fadeOut {
          from {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateY(-50px) scale(0.9);
          }
        }
        
        .input-container {
          width: 100%;
          margin-bottom: 20px;
          opacity: 0;
          animation: inputFade 0.8s ease-out 0.2s both;
        }
        
        @keyframes inputFade {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .input-field {
          width: 100%;
          padding: 15px 20px;
          border: 2px solid rgba(52, 152, 219, 0.3);
          border-radius: 25px;
          font-size: 16px;
          font-family: inherit;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(10px);
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
          outline: none;
          transition: all 0.3s ease;
          box-sizing: border-box;
        }
        
        .input-field:focus {
          border-color: #3498db;
          box-shadow: 0 4px 25px rgba(52, 152, 219, 0.3);
          transform: translateY(-2px);
        }
        
        .input-field::placeholder {
          color: #7f8c8d;
          font-style: italic;
        }
        
        .content {
          padding: 25px;
          text-align: center;
          font-size: 16px;
          line-height: 1.6;
          border-radius: 20px;
          background: rgba(255, 255, 255, 0.95);
          box-shadow: 0px 8px 32px rgba(0,0,0,0.2);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255,255,255,0.3);
          width: 100%;
          position: relative;
          animation: contentFade 0.8s ease-out 0.4s both;
          max-width: 100%;
          word-wrap: break-word;
          box-sizing: border-box;
        }
        
        @keyframes contentFade {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .content::before {
          content: '';
          position: absolute;
          top: -10px;
          left: 50%;
          transform: translateX(-50%);
          width: 40px;
          height: 3px;
          background: linear-gradient(90deg, #3498db, #2ecc71);
          border-radius: 2px;
          animation: barGrow 0.8s ease-out 0.6s both;
        }
        
        @keyframes barGrow {
          from {
            width: 0;
            opacity: 0;
          }
          to {
            width: 40px;
            opacity: 1;
          }
        }
        
        .content:hover {
          transform: translateY(-2px);
          box-shadow: 0px 12px 40px rgba(0,0,0,0.25);
          transition: all 0.3s ease;
        }
        
        .fade-out {
          animation: fadeOut 0.4s cubic-bezier(0.55, 0.085, 0.68, 0.53) forwards !important;
        }
        
        .button-container {
          margin-top: 15px;
          opacity: 0;
          animation: buttonFade 0.8s ease-out 0.5s both;
        }
        
        @keyframes buttonFade {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .submit-btn {
          padding: 10px 25px;
          background: linear-gradient(135deg, #3498db, #2ecc71);
          color: white;
          border: none;
          border-radius: 20px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          margin: 0 5px;
        }
        
        .submit-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(52, 152, 219, 0.4);
        }
        
        .clear-btn {
          padding: 10px 25px;
          background: rgba(255, 255, 255, 0.9);
          color: #2c3e50;
          border: 2px solid rgba(52, 152, 219, 0.3);
          border-radius: 20px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          margin: 0 5px;
        }
        
        .clear-btn:hover {
          background: rgba(52, 152, 219, 0.1);
          border-color: #3498db;
          transform: translateY(-2px);
        }
      </style>
    </head>
    <body>
      <div class="input-container">
        <input 
          type="text" 
          class="input-field" 
          id="userInput"
          placeholder="Enter your input here..."
          autocomplete="off"
        />
      </div>
      
      <script>
        const { ipcRenderer } = require('electron');
        
        function submitInput() {
          const input = document.getElementById('userInput');
          const value = input.value.trim();
          
          if (value) {
            ipcRenderer.send('input-submitted', value);
            document.body.classList.add('fade-out');
            setTimeout(() => {
              ipcRenderer.send('close-input-window');
            }, 400);
          } else {
            input.style.animation = 'shake 0.5s ease-in-out';
            setTimeout(() => {
              input.style.animation = '';
            }, 500);
          }
        }
        
        function clearInput() {
          document.getElementById('userInput').value = '';
          document.getElementById('userInput').focus();
        }
        
        document.getElementById('userInput').addEventListener('keydown', function(e) {
          if (e.key === 'Enter') {
            submitInput();
          }
          if (e.key === 'Escape') {
            ipcRenderer.send('close-input-window');
          }
        });
        
        window.addEventListener('load', () => {
          setTimeout(() => {
            document.getElementById('userInput').focus();
          }, 700);
        });
        
        const style = document.createElement('style');
        style.textContent = \`
          @keyframes shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-5px); }
            75% { transform: translateX(5px); }
          }
        \`;
        document.head.appendChild(style);
      </script>
    </body>
    </html>
  `;

  win.loadURL(
    `data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`
  );

  win.once("ready-to-show", () => {
    win.show();
  });

  const { ipcMain } = require("electron");

  ipcMain.on("input-submitted", (event, inputValue) => {
    console.log("User input:", inputValue);
  });

  ipcMain.on("close-input-window", () => {
    if (win) {
      win.close();
    }
  });

  return new Promise((resolve) => {
    ipcMain.once("input-submitted", (event, inputValue) => {
      resolve(inputValue);
    });

    win.on("closed", () => {
      resolve(null);
    });
  });
}

function createWindow(content = "AI Output Window") {
  // Get screen size
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  const windowHeight = calculateWindowHeight(content);

  win = new BrowserWindow({
    width: 400,
    height: windowHeight,
    x: width - 420, // stick to right with 20px padding
    y: 20, // 20px from top
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    focusable: false,
    resizable: false,
    skipTaskbar: true,
    show: false, // Don't show immediately for smooth animation
    webPreferences: {
      nodeIntegration: true,
    },
  });
  const htmlContent = `
    <html>
    <head>
      <style>
        body {
          margin: 0;
          color: #2c3e50;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          border-radius: 16px;
          
          overflow: hidden;
          opacity: 0;
          transform: translateX(100px) scale(0.8);
          animation: slideIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        
        @keyframes slideIn {
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }
        
        @keyframes fadeOut {
          from {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateX(100px) scale(0.8);
          }
        }
        
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.02); }
        }
        
        .content {
          padding: 25px;
          text-align: center;
          font-size: 16px;
          line-height: 1.6;
          border-radius : 20px;
          background-color: white;
          box-shadow: 0px 8px 32px rgba(0,0,0,0.3);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255,255,255,0.2);
          height: auto;
          width: 100%
          position: relative;
          animation: textFade 0.8s ease-out 0.3s both;
          max-width: 100%;
          word-wrap: break-word;
        }
        
        @keyframes textFade {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .content::before {
          content: '';
          position: absolute;
          top: -10px;
          left: 50%;
          transform: translateX(-50%);
          width: 40px;
          height: 3px;
          background: linear-gradient(90deg, #3498db, #2ecc71);
          border-radius: 2px;
          animation: barGrow 0.8s ease-out 0.5s both;
        }
        
        @keyframes barGrow {
          from {
            width: 0;
            opacity: 0;
          }
          to {
            width: 40px;
            opacity: 1;
          }
        }
        
        .content:hover {
          animation: pulse 2s infinite;
        }
        
        .fade-out {
          animation: fadeOut 0.4s cubic-bezier(0.55, 0.085, 0.68, 0.53) forwards !important;
        }
      </style>
    </head>
    <body>
      <div class="content">
        ${content}
      </div>
    </body>
    </html>
  `;

  win.loadURL(
    `data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`
  );

  // Show window with animation after content is loaded
  win.once("ready-to-show", () => {
    win.show();
  });
}

function updateWindow(content) {
  if (!win || win.isDestroyed()) {
    createWindow(content);
    return;
  }

  const newHeight = calculateWindowHeight(content);
  const currentBounds = win.getBounds();

  // Animate window resize if height changed significantly
  if (Math.abs(currentBounds.height - newHeight) > 20) {
    // Smooth height transition
    const steps = 10;
    const heightDiff = newHeight - currentBounds.height;
    const stepHeight = heightDiff / steps;
    let currentStep = 0;

    const resizeInterval = setInterval(() => {
      currentStep++;
      const intermediateHeight =
        currentBounds.height + stepHeight * currentStep;

      win.setBounds({
        ...currentBounds,
        height: Math.round(intermediateHeight),
      });

      if (currentStep >= steps) {
        clearInterval(resizeInterval);
        win.setBounds({
          ...currentBounds,
          height: newHeight,
        });
      }
    }, 20);
  }

  const htmlContent = `
    <html>
    <head>
      <style>
        body {
          margin: 0;
          color: #2c3e50;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          border-radius: 16px;
          
          overflow: hidden;
          opacity: 0;
          transform: translateX(100px) scale(0.8);
          animation: slideIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        
        @keyframes slideIn {
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }
        
        @keyframes fadeOut {
          from {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateX(100px) scale(0.8);
          }
        }
        
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.02); }
        }
        
        .content {
          padding: 25px;
          text-align: center;
          font-size: 16px;
          line-height: 1.6;
          border-radius : 20px;
          background-color: white;
          box-shadow: 0px 8px 32px rgba(0,0,0,0.3);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255,255,255,0.2);
          height: auto;
          width: 100%
          position: relative;
          animation: textFade 0.8s ease-out 0.3s both;
          max-width: 100%;
          word-wrap: break-word;
        }
        
        @keyframes textFade {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .content::before {
          content: '';
          position: absolute;
          top: -10px;
          left: 50%;
          transform: translateX(-50%);
          width: 40px;
          height: 3px;
          background: linear-gradient(90deg, #3498db, #2ecc71);
          border-radius: 2px;
          animation: barGrow 0.8s ease-out 0.5s both;
        }
        
        @keyframes barGrow {
          from {
            width: 0;
            opacity: 0;
          }
          to {
            width: 40px;
            opacity: 1;
          }
        }
        
        .content:hover {
          animation: pulse 2s infinite;
        }
        
        .fade-out {
          animation: fadeOut 0.4s cubic-bezier(0.55, 0.085, 0.68, 0.53) forwards !important;
        }
      </style>
    </head>
    <body>
      <div class="content">
        ${content}
      </div>
    </body>
    </html>
  `;

  win.loadURL(
    `data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`
  );
}

function closeWindowWithAnimation() {
  if (!win || win.isDestroyed()) return;

  // Add fade out animation before closing
  win.webContents.executeJavaScript(`
    document.body.classList.add('fade-out');
  `);

  // Close window after animation completes
  setTimeout(() => {
    if (win && !win.isDestroyed()) {
      win.close();
      win = null;
    }
  }, 400);
}

function createCanvas(content = "AI Output Window") {
  // Get screen size
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;


  win = new BrowserWindow({
    width: 1200, // Increased from 800
    height: 800, // Made it big and removed the dynamic calculation
    x: Math.floor((width - 1200) / 2), // Center horizontally with new width
    y: Math.floor((height - 800) / 2), // Center vertically with new height
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    focusable: true,
    resizable: false,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });


    // Inject ESC listener into the renderer process
  win.webContents.on("did-finish-load", () => {
    win.webContents.executeJavaScript(`
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          window.close();
        }
      });
    `);
  });
    
  

  const htmlContent = `
    <html>
    <head>
      <style>
        body {
          margin: 0;
          color: #2c3e50;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          border-radius: 16px;
          background: white;
          overflow: auto;
          opacity: 0;
          transform: translateX(100px) scale(0.8);
          animation: slideIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        
        @keyframes slideIn {
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }
        
        @keyframes fadeOut {
          from {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateX(100px) scale(0.8);
          }
        }
        
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.02); }
        }
        
        
        
        @keyframes textFade {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes barGrow {
          from {
            width: 0;
            opacity: 0;
          }
          to {
            width: 40px;
            opacity: 1;
          }
        }
        
        
        .fade-out {
          animation: fadeOut 0.4s cubic-bezier(0.55, 0.085, 0.68, 0.53) forwards !important;
        }

        .wrapper{
          height: 100%;
          width: 100%;
          
          display: flex;
          align-items:center;
          justify-content:center;
        }
      </style>
    </head>
    <body>
      <div class="wrapper">
      ${content}
      </div>
    </body>
    </html>
  `;

  win.loadURL(
    `data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`
  );

  // Show window with animation after content is loaded
  win.once("ready-to-show", () => {
    win.show();
  });
}

// Endpoint to open window
server.get("/open", (req, res) => {
  const text = req.query.text || "AI Output Window";

  // Reuse window if already open
  if (win && !win.isDestroyed()) {
    updateWindow(text);
  } else {
    createWindow(text);
  }

  res.json({
    status: "success",
    message: "Window opened/updated with content",
    textLength: text.length,
    estimatedHeight: calculateWindowHeight(text),
  });
});

server.get("/input", (req, res) => {
  if (win && !win.isDestroyed()) {
    closeWindowWithAnimation();
  }

  getInput().then((val) => {
    res.json({ status: "success", message: val });
  });
});

// Endpoint to close window
server.get("/close", (req, res) => {
  if (win && !win.isDestroyed()) {
    closeWindowWithAnimation();
    res.json({ status: "success", message: "Window closing with animation" });
  } else {
    res.json({ status: "info", message: "No window to close" });
  }
});

server.get("/listening", (req, res) => {
  if (win && !win.isDestroyed()) {
    closeWindowWithAnimation();
  }
  showListeningWindow();
  res.json({ status: "success", message: "listening" });
});

server.post("/canvas", (req, res) => {
  raw = req.body.code;
  raw.replace(/^```html\n/, '').replace(/\n```$/, '').trim();

  createCanvas(raw);
  res.json({ status: "success" });
});

// Endpoint to get window status
server.get("/status", (req, res) => {
  const isOpen = win && !win.isDestroyed();
  res.json({
    windowOpen: isOpen,
    bounds: isOpen ? win.getBounds() : null,
  });
});

app.whenReady().then(() => {
  server.listen(3030, () => {
    console.log("Enhanced Electron app listening on http://localhost:3030");
    console.log("Endpoints:");
    console.log("  GET /open?text=your_message");
    console.log("  GET /close");
    console.log("  GET /status");
  });
});

// Prevent app from quitting when all windows are closed
app.on("window-all-closed", () => {
  // Keep the app running even when all windows are closed
  // This ensures the server keeps listening
  console.log("All windows closed, but keeping app alive for server...");
});
