#!/usr/bin/env node

const app = require('./index');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const open = require('open');

const PORT = process.env.PORT || 3000;

const args = process.argv.slice(2);

// Scan directories for .drawio files (non-recursive version for compatibility)
const scanDiagrams = (directory) => {
  try {
    if (!fs.existsSync(directory)) {
      console.error(`Directory does not exist: ${directory}`);
      return [];
    }
    
    const files = fs.readdirSync(directory);
    return files
      .filter(file => 
        file.endsWith('.drawio') || 
        file.endsWith('.xml') || 
        file.endsWith('.dio')
      )
      .map(file => path.join(directory, file));
  } catch (error) {
    console.error(`Error scanning directory ${directory}:`, error);
    return [];
  }
};

// Function to generate installation links
const generateInstallationLinks = (port) => {
  const config = {
    http: {
      url: `http://localhost:${port}/mcp`
    }
  };
  
  const encodedConfig = Buffer.from(JSON.stringify(config)).toString('base64');
  
  console.log(`\nInstallation links:`);
  console.log(`Cursor: cursor://anysphere.cursor-deeplink/mcp/install?name=Draw.io%20Diagrams&config=${encodedConfig}`);
  console.log(`VS Code: vscode://anysphere.vscode-mcp/install?name=Draw.io%20Diagrams&config=${encodedConfig}`);
  
  // Generate a clickable markdown link for README
  console.log(`\nMarkdown for README:`);
  console.log(`[![Install in Cursor](https://img.shields.io/badge/Install%20in-Cursor-blue?style=for-the-badge&logo=cursor)](cursor://anysphere.cursor-deeplink/mcp/install?name=Draw.io%20Diagrams&config=${encodedConfig})`);
};

// Function to print help message
const showHelp = () => {
  console.log(`
Draw.io MCP Server - Connect your diagrams to Cursor and VS Code

Usage:
  node cli.js <command> [options]

Commands:
  serve                Start the MCP server
  scan [dir]           Scan directory for diagrams
  install              Generate installation links
  help                 Show this help message

Options:
  --port, -p <port>    Specify the port (default: 3000)
  --recursive, -r      Scan directories recursively
  --open, -o           Open the installation link in browser

Examples:
  node cli.js serve -p 4000       Start server on port 4000
  node cli.js scan ~/diagrams -r  Recursively scan ~/diagrams for .drawio files
  node cli.js install -o          Generate installation links and open in browser

GitHub: https://github.com/kowshik24/drawio-mcp
  `);
};

// Parse command line arguments
let command = args[0];
let options = {
  port: PORT,
  recursive: false,
  open: false,
  directory: process.cwd()
};

// Parse options
for (let i = 1; i < args.length; i++) {
  const arg = args[i];
  
  if (arg === '--port' || arg === '-p') {
    options.port = parseInt(args[++i], 10) || PORT;
  }
  else if (arg === '--recursive' || arg === '-r') {
    options.recursive = true;
  }
  else if (arg === '--open' || arg === '-o') {
    options.open = true;
  }
  else if (!arg.startsWith('-') && command === 'scan') {
    options.directory = arg;
  }
}

// Execute command
switch (command) {
  case 'serve':
    // Start the server using the main app
    console.log(`Starting Draw.io MCP server on port ${options.port}...`);
    
    // The server is started in index.js when the 'serve' argument is present
    process.argv.push('serve'); 
    
    // If port is different from default, set environment variable
    if (options.port !== PORT) {
      process.env.PORT = options.port;
    }
    
    // Server will be started in index.js
    break;
    
  case 'scan':
    // Scan for diagrams
    const directory = options.directory;
    console.log(`Scanning ${directory} for Draw.io diagrams${options.recursive ? ' (recursively)' : ''}...`);
    
    if (options.recursive) {
      // Use the enhanced scan function from index.js
      const { scanDirectory } = require('./index');
      scanDirectory(directory, { recursive: true }).then(count => {
        console.log(`Successfully loaded ${count} diagram file(s) into cache`);
      });
    } else {
      // Use the simple scan function for backward compatibility
      const diagramFiles = scanDiagrams(directory);
      console.log(`Found ${diagramFiles.length} potential diagram files:`);
      diagramFiles.forEach(file => console.log(`- ${file}`));
      
      // Load diagrams into cache
      if (diagramFiles.length > 0) {
        const { scanDirectory } = require('./index');
        if (scanDirectory) {
          scanDirectory(directory).then(count => {
            console.log(`Successfully loaded ${count} diagram file(s) into cache`);
          });
        }
      }
    }
    break;
    
  case 'install':
    // Generate installation links
    console.log(`Generating installation links for Draw.io MCP Server...`);
    generateInstallationLinks(options.port);
    
    if (options.open) {
      const cursorLink = `cursor://anysphere.cursor-deeplink/mcp/install?name=Draw.io&config=${Buffer.from(JSON.stringify({
        http: { url: `http://localhost:${options.port}/mcp` }
      })).toString('base64')}`;
      
      console.log(`\nOpening installation link in default browser...`);
      open(cursorLink).catch(err => {
        console.error('Error opening link:', err);
      });
    }
    break;
    
  case 'help':
  default:
    showHelp();
    break;
}