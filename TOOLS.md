# Tools

Agent/

- runSubAgent - Run a separate agent to handle a delegated task and return its result

Browser/

- openBrowserPage - Open a URL in the browser
- navigatePage - Navigate the current browser page to a URL
- readPage - Read the current page's visible content and relevant structure
- clickElement - Click an element on the page
- typeInPage - Type text into an input or editable element
- pressKey - Press a keyboard key or key combination on the page
- scrollPage - Scroll the page vertically or horizontally
- hoverElement - Move the cursor over an element
- dragElement - Drag an element from one location to another
- handleDialog - Accept, dismiss, or interact with a browser dialog
- screenshotPage - Capture a screenshot of the current browser page
- runPlaywrightCode - Execute arbitrary Playwright code for advanced browser automation

Files/

- listDirectory - List files and directories at a specified path
- readFile - Read the contents of a file
- viewImage - View and analyze an image file
- createFile - Create a new file with specified contents
- editFile - modify, or replace content in one or more files
- rename - Rename or move a file or directory
- copy - Copy a file or directory
- delete - Delete a file or directory
- createDirectory - Create a new directory

Search/

- fileSearch - Find files and directories using a glob pattern
- textSearch - Search file contents using a regular expression or text pattern

Execute/

- runInTerminal - Execute a command in a terminal
- getTerminalOutput - Retrieve output from a running or completed terminal process
- sendToTerminal - Send input to a running terminal process
- killTerminal - Stop a running terminal process

Desktop/

- screenshot - Capture a screenshot of the desktop
- mouseMove - Move the mouse cursor to a screen position
- mouseClick - Click at a screen position
- keyboardType - Type text using the keyboard
- keyboardPress - Press a keyboard key or key combination

Process/

- list_processes
- start_process
- kill_process
