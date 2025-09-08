const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const xml2js = require('xml2js');

// Initialize express app
const app = express();
app.use(cors());
app.use(express.json());

// Simple in-memory cache for diagrams
const diagramCache = new Map();

// Function to scan directory for diagrams (with recursive option)
const scanDirectory = async (directory, options = { recursive: false }) => {
  try {
    // Ensure the directory exists
    if (!fs.existsSync(directory)) {
      console.error(`Directory does not exist: ${directory}`);
      return 0;
    }

    // Store all found diagram files here
    let diagramFiles = [];
    
    // Function to recursively scan directories
    const scanDir = (dir) => {
      const files = fs.readdirSync(dir);
      
      for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        
        if (stat.isDirectory() && options.recursive) {
          // Recursively scan subdirectory
          scanDir(filePath);
        } else if (stat.isFile() && (
          file.endsWith('.drawio') || 
          file.endsWith('.xml') || 
          file.endsWith('.dio')
        )) {
          // Found a potential diagram file
          diagramFiles.push(filePath);
        }
      }
    };
    
    // Start the scan
    scanDir(directory);
    
    console.log(`Found ${diagramFiles.length} potential diagram files in ${directory}${options.recursive ? ' (including subdirectories)' : ''}`);
    
    // Load each diagram file into the cache
    let successCount = 0;
    for (const filePath of diagramFiles) {
      try {
        const diagrams = await parseDiagram(filePath);
        if (diagrams && diagrams.length > 0) {
          diagramCache.set(filePath, diagrams);
          console.log(`Loaded ${diagrams.length} diagram(s) from ${filePath}`);
          successCount += 1;
        }
      } catch (err) {
        console.error(`Error loading diagram ${filePath}:`, err.message);
      }
    }
    
    return successCount;
  } catch (error) {
    console.error(`Error scanning directory ${directory}:`, error);
    return 0;
  }
};

// Create a simple MCP server handler function with improved logging and error handling
const createMCPHandler = (handlers) => {
  return async (req, res) => {
    const startTime = Date.now();
    
    try {
      // Validate request
      if (!req.body) {
        return res.status(400).json({
          error: "Request body is missing"
        });
      }
      
      const { method, params = {} } = req.body;
      
      // Log incoming requests
      console.log(`MCP Request: ${method || 'unknown'} with params:`, params);
      
      if (!method) {
        return res.status(400).json({
          error: "Method parameter is required"
        });
      }
      
      if (!handlers[method]) {
        return res.status(400).json({
          error: `Unknown method: ${method}`,
          availableMethods: Object.keys(handlers)
        });
      }
      
      // Execute the handler
      const result = await handlers[method](params);
      
      // Log execution time for performance monitoring
      const executionTime = Date.now() - startTime;
      console.log(`MCP ${method} completed in ${executionTime}ms`);
      
      // Send response
      res.json({ result });
    } catch (error) {
      // Detailed error logging
      console.error(`MCP error in request:`, error);
      console.error(`Request body:`, req.body);
      
      // Send appropriate error response
      res.status(500).json({
        error: error.message || 'Internal server error',
        code: error.code || 'INTERNAL_ERROR'
      });
    }
  };
};

// Parse Draw.io XML files
async function parseDiagram(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      throw new Error(`File does not exist: ${filePath}`);
    }

    const xmlData = fs.readFileSync(filePath, 'utf8');
    
    // Check if it's a compressed content
    let content = xmlData;
    if (xmlData.includes('<mxfile ')) {
      const parser = new xml2js.Parser({ 
        explicitArray: false,
        attrkey: 'attr'
      });
      
      try {
        const result = await parser.parseStringPromise(xmlData);
        
        if (result.mxfile && result.mxfile.diagram) {
          // Extract diagram content
          const diagrams = Array.isArray(result.mxfile.diagram) 
            ? result.mxfile.diagram 
            : [result.mxfile.diagram];
          
          return diagrams.map(diagram => {
            // Ensure we have all the properties safely
            const id = diagram.attr?.id || 'default';
            const name = diagram.attr?.name || path.basename(filePath, path.extname(filePath));
            
            return {
              id,
              name,
              content: diagram._ || '',
              filePath,
              lastModified: fs.statSync(filePath).mtime
            };
          });
        }
      } catch (parseError) {
        console.error(`XML parsing error in ${filePath}:`, parseError.message);
        // Fall back to treating as a simple diagram
      }
    }
    
    // Fallback for non-standard or simple XML files
    return [{
      id: 'default',
      name: path.basename(filePath, path.extname(filePath)),
      content: content,
      filePath,
      lastModified: fs.statSync(filePath).mtime
    }];
  } catch (error) {
    console.error('Error parsing diagram:', error);
    return null;
  }
}

// Define all MCP methods in one object for clarity
const mcpMethods = {
  // Search method - enhanced with better search capabilities
  async search(params) {
    const { query = '', limit = 50, sort = 'relevance' } = params || {};
    
    // If cache is empty, try to scan the current directory
    if (diagramCache.size === 0) {
      console.log('Cache is empty, scanning current directory...');
      await scanDirectory(process.cwd(), { recursive: true });
    }
    
    console.log(`Searching for diagrams with query: "${query}"`);
    console.log(`Cached diagrams: ${diagramCache.size}`);
    
    // Collect all matching diagrams
    const matches = [];
    
    // Search through cached diagrams
    for (const [filePath, diagrams] of diagramCache.entries()) {
      for (const diagram of diagrams) {
        // Calculate match score and check if it matches
        const nameMatch = diagram.name.toLowerCase().includes(query.toLowerCase());
        const filePathMatch = filePath.toLowerCase().includes(query.toLowerCase());
        
        if (!query || nameMatch || filePathMatch) {
          // Calculate relevance score
          let score = 0;
          if (nameMatch) score += 2;
          if (filePathMatch) score += 1;
          
          matches.push({
            id: `${filePath}#${diagram.id}`,
            name: diagram.name,
            description: `Diagram from ${path.basename(filePath)}`,
            uri: `drawio:///${filePath}#${diagram.id}`,
            filePath: filePath,
            lastModified: diagram.lastModified || new Date(),
            score
          });
        }
      }
    }
    
    // Sort results based on the sort parameter
    if (sort === 'relevance') {
      matches.sort((a, b) => b.score - a.score);
    } else if (sort === 'name') {
      matches.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'lastModified') {
      matches.sort((a, b) => b.lastModified - a.lastModified);
    }
    
    // Apply limit
    const results = matches.slice(0, limit);
    
    console.log(`Found ${results.length} matching diagrams out of ${matches.length} total matches`);
    
    // Clean up results to remove internal fields before returning
    return results.map(({ id, name, description, uri }) => ({
      id, name, description, uri
    }));
  },
  
  // Retrieve method - enhanced with better error handling and auto-reload
  async retrieve(params) {
    if (!params || !params.id) {
      throw new Error("Missing required parameter: id");
    }
    
    const { id } = params;
    let [filePath, diagramId] = id.split('#');
    
    // Validate the file path
    if (!filePath) {
      throw new Error("Invalid id format. Expected: filePath#diagramId");
    }
    
    // Check if the file exists
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }
    
    // Check cache first and reload if needed
    let diagrams;
    
    if (diagramCache.has(filePath)) {
      diagrams = diagramCache.get(filePath);
      
      // Check if file was modified since last cached
      const stats = fs.statSync(filePath);
      const cachedTime = diagrams[0]?.lastModified || new Date(0);
      
      if (stats.mtime > cachedTime) {
        console.log(`File ${filePath} has been modified, reloading...`);
        diagrams = await parseDiagram(filePath);
        if (diagrams) {
          diagramCache.set(filePath, diagrams);
        }
      }
    } else {
      // Parse and cache the diagram
      diagrams = await parseDiagram(filePath);
      if (!diagrams) {
        throw new Error(`Failed to parse diagram: ${filePath}`);
      }
      diagramCache.set(filePath, diagrams);
    }
    
    // Find the requested diagram
    let diagram;
    
    if (diagramId) {
      diagram = diagrams.find(d => d.id === diagramId);
    }
    
    // If diagram ID wasn't specified or wasn't found, use the first diagram
    if (!diagram && diagrams.length > 0) {
      diagram = diagrams[0];
      console.log(`Diagram ID "${diagramId}" not found, using first diagram: ${diagram.id}`);
    }
    
    if (!diagram) {
      throw new Error(`No diagrams found in file: ${filePath}`);
    }
    
    // Return the diagram content and metadata
    return {
      content: diagram.content,
      contentType: 'text/plain',
      metadata: {
        name: diagram.name,
        filePath: filePath,
        diagramId: diagram.id,
        lastModified: diagram.lastModified,
        totalDiagrams: diagrams.length,
        allDiagramIds: diagrams.map(d => d.id),
      }
    };
  },
  
  // Watch method - enhanced with better error handling
  async watch(params) {
    if (!params || !params.paths || !Array.isArray(params.paths)) {
      throw new Error("Missing or invalid parameter: paths (should be an array)");
    }
    
    const { paths } = params;
    const results = [];
    
    // Process each path
    for (const filePath of paths) {
      try {
        // Validate path exists
        if (!fs.existsSync(filePath)) {
          results.push({
            path: filePath,
            status: 'error',
            message: 'File not found'
          });
          continue;
        }
        
        // Clear existing cache entry and reload
        diagramCache.delete(filePath);
        
        // Parse and update cache
        const diagrams = await parseDiagram(filePath);
        if (diagrams && diagrams.length > 0) {
          diagramCache.set(filePath, diagrams);
          results.push({
            path: filePath,
            status: 'success',
            diagrams: diagrams.length
          });
        } else {
          results.push({
            path: filePath,
            status: 'error',
            message: 'Failed to parse diagram'
          });
        }
      } catch (error) {
        results.push({
          path: filePath,
          status: 'error',
          message: error.message
        });
      }
    }
    
    return results;
  },
  
  // List method - new method to list all available diagrams
  async list(params) {
    const { limit = 100, offset = 0 } = params || {};
    
    // If cache is empty, try to scan the current directory
    if (diagramCache.size === 0) {
      console.log('Cache is empty, scanning current directory...');
      await scanDirectory(process.cwd(), { recursive: true });
    }
    
    // Collect all diagrams
    const allDiagrams = [];
    
    for (const [filePath, diagrams] of diagramCache.entries()) {
      for (const diagram of diagrams) {
        allDiagrams.push({
          id: `${filePath}#${diagram.id}`,
          name: diagram.name,
          description: `Diagram from ${path.basename(filePath)}`,
          uri: `drawio:///${filePath}#${diagram.id}`,
        });
      }
    }
    
    // Sort by name
    allDiagrams.sort((a, b) => a.name.localeCompare(b.name));
    
    // Apply pagination
    return {
      diagrams: allDiagrams.slice(offset, offset + limit),
      total: allDiagrams.length,
      hasMore: offset + limit < allDiagrams.length
    };
  }
};

// Create MCP handler with our methods
const mcpHandler = createMCPHandler(mcpMethods);

// Start the MCP server
const PORT = process.env.PORT || 3000;

// Add middleware for request logging
app.use((req, res, next) => {
  const start = Date.now();
  
  // Log when the request completes
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });
  
  next();
});

// Add MCP endpoints
app.post('/mcp', mcpHandler);

// Add GET handler for /mcp endpoint for browser exploration
app.get('/mcp', (req, res) => {
  res.json({
    status: 'ok',
    name: 'Draw.io Diagrams MCP',
    version: '1.0.0',
    description: 'This MCP server integrates with Draw.io diagrams, allowing you to search, view, and interact with your diagrams directly from Cursor and VS Code.',
    author: 'kowshik24',
    repository: 'https://github.com/kowshik24/drawio-mcp',
    icon: 'https://raw.githubusercontent.com/kowshik24/drawio-mcp/main/draw-io-logo.png',
    message: 'Draw.io MCP server is running',
    usage: 'Send POST requests to this endpoint with method and params in the body',
    supportedMethods: Object.keys(mcpMethods),
    examples: [
      {
        description: 'Search for diagrams',
        method: 'search',
        params: { query: 'diagram name', limit: 50, sort: 'relevance' }
      },
      {
        description: 'Retrieve a diagram',
        method: 'retrieve',
        params: { id: 'path/to/file.drawio#diagram-id' }
      },
      {
        description: 'List all diagrams',
        method: 'list',
        params: { limit: 100, offset: 0 }
      },
      {
        description: 'Watch diagrams for changes',
        method: 'watch',
        params: { paths: ['path/to/file.drawio'] }
      }
    ]
  });
});

// Add a health check endpoint
app.get('/mcp/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    version: '1.0.0',
    uptime: process.uptime(),
    cachedDiagrams: diagramCache.size,
    memory: process.memoryUsage()
  });
});

// Add endpoint to scan directory from web
app.get('/mcp/scan', async (req, res) => {
  const directory = req.query.dir || process.cwd();
  const recursive = req.query.recursive === 'true';
  
  console.log(`Scanning directory: ${directory} (recursive: ${recursive})`);
  
  try {
    const count = await scanDirectory(directory, { recursive });
    res.json({
      status: 'ok',
      directory,
      recursive,
      scanned: count,
      cachedDiagrams: diagramCache.size
    });
  } catch (error) {
    console.error('Error in scan endpoint:', error);
    res.status(500).json({ 
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined 
    });
  }
});

// Add statistics endpoint
app.get('/mcp/stats', (req, res) => {
  // Count the total number of diagrams
  let totalDiagrams = 0;
  
  // Get information about each file in the cache
  const files = [];
  
  for (const [filePath, diagrams] of diagramCache.entries()) {
    totalDiagrams += diagrams.length;
    files.push({
      path: filePath,
      diagrams: diagrams.length,
      names: diagrams.map(d => d.name),
      lastModified: Math.max(...diagrams.map(d => d.lastModified ? d.lastModified.getTime() : 0))
    });
  }
  
  res.json({
    status: 'ok',
    cachedFiles: diagramCache.size,
    totalDiagrams,
    files
  });
});

// Handle CLI arguments
if (process.argv.includes('serve')) {
  // Add initial scanning of current directory
  (async () => {
    try {
      console.log('Scanning current directory for diagrams...');
      const count = await scanDirectory(process.cwd(), { recursive: true });
      console.log(`Initial scan complete. Found ${count} diagrams.`);
    } catch (err) {
      console.error('Error during initial scan:', err);
    }
  })();
  
  // Start the server
  const server = app.listen(PORT, () => {
    const url = `http://localhost:${PORT}/mcp`;
    console.log(`Draw.io MCP server running at ${url}`);
    
    // Generate installation links
    const config = {
      http: {
        url: url
      }
    };
    
    const encodedConfig = Buffer.from(JSON.stringify(config)).toString('base64');
    
    console.log(`\nInstallation links:`);
    console.log(`Cursor: cursor://anysphere.cursor-deeplink/mcp/install?name=Draw.io%20Diagrams&config=${encodedConfig}`);
    console.log(`VS Code: vscode://anysphere.vscode-mcp/install?name=Draw.io%20Diagrams&config=${encodedConfig}`);
    console.log(`\nOr use this configuration in Cursor's MCP settings:`);
    console.log(JSON.stringify({
      "drawio-diagrams": {
        command: process.execPath,
        args: [
          path.resolve(__dirname, 'index.js'),
          'serve'
        ]
      }
    }, null, 2));
  });
  
  // Handle graceful shutdown
  const shutdown = () => {
    console.log('Shutting down server...');
    server.close(() => {
      console.log('Server stopped');
      process.exit(0);
    });
  };
  
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

// Handle errors
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

// Export for CLI usage
module.exports = app;
// Also export the scanDirectory function
module.exports.scanDirectory = scanDirectory;