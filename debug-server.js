#!/usr/bin/env node

/**
 * Debugging script for the Draw.io MCP Server
 * This is a modified version of index.js that adds more diagnostic information
 * to help identify issues with method registration
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const xml2js = require('xml2js');

console.log('Starting MCP server in debug mode...');

// Initialize express app
const app = express();
app.use(cors());
app.use(express.json());

// Simple in-memory cache for diagrams
const diagramCache = new Map();

// Create a simple MCP server handler function with improved logging and error handling
const createMCPHandler = (handlers) => {
  console.log('\nRegistered MCP methods:');
  for (const method of Object.keys(handlers)) {
    console.log(`- ${method}`);
  }
  
  return async (req, res) => {
    const startTime = Date.now();
    
    try {
      // Validate request
      if (!req.body) {
        console.error('Request body is missing');
        return res.status(400).json({
          error: "Request body is missing"
        });
      }
      
      const { method, params = {} } = req.body;
      
      // Log incoming requests
      console.log(`\nMCP Request received at ${new Date().toISOString()}`);
      console.log(`Method: ${method || 'unknown'}`);
      console.log(`Params:`, JSON.stringify(params, null, 2));
      
      if (!method) {
        console.error('Method parameter is missing');
        return res.status(400).json({
          error: "Method parameter is required"
        });
      }
      
      console.log(`Checking if method '${method}' is registered...`);
      console.log(`Available methods: ${Object.keys(handlers).join(', ')}`);
      
      if (!handlers[method]) {
        console.error(`Method '${method}' not found in registered handlers`);
        return res.status(400).json({
          error: `Unknown method: ${method}`,
          availableMethods: Object.keys(handlers)
        });
      }
      
      console.log(`Method '${method}' found, executing...`);
      
      // Execute the handler
      const result = await handlers[method](params);
      
      // Log execution time for performance monitoring
      const executionTime = Date.now() - startTime;
      console.log(`MCP ${method} completed in ${executionTime}ms`);
      
      // Send response
      console.log(`Sending response for method ${method}...`);
      res.json({ result });
      console.log(`Response sent successfully`);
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

// Define method handlers
const mcpMethods = {
  async search(params) {
    console.log('Executing search method...');
    const { query = '', limit = 50, sort = 'relevance' } = params || {};
    
    // Search implementation...
    console.log(`Searching with query: "${query}", limit: ${limit}, sort: ${sort}`);
    
    // Return mock result for testing
    return [
      { id: 'test1', name: 'Test Diagram 1', description: 'Test diagram', uri: 'drawio:///test1' },
      { id: 'test2', name: 'Test Diagram 2', description: 'Another test diagram', uri: 'drawio:///test2' }
    ];
  },
  
  async retrieve(params) {
    console.log('Executing retrieve method...');
    // Mock implementation
    return {
      content: '<xml>test content</xml>',
      contentType: 'text/plain',
      metadata: { name: 'Test Diagram' }
    };
  },
  
  async watch(params) {
    console.log('Executing watch method...');
    // Mock implementation
    return [{ path: 'test.drawio', status: 'success' }];
  },
  
  async list(params) {
    console.log('Executing list method...');
    const { limit = 100, offset = 0 } = params || {};
    
    // Mock implementation
    return {
      diagrams: [
        { id: 'test1', name: 'Test Diagram 1' },
        { id: 'test2', name: 'Test Diagram 2' }
      ],
      total: 2,
      hasMore: false
    };
  }
};

// Create handler with all methods
console.log('Creating MCP handler with methods...');
const mcpHandler = createMCPHandler(mcpMethods);

// Set up endpoints
app.post('/mcp', (req, res) => {
  console.log('\nReceived POST request to /mcp endpoint');
  mcpHandler(req, res);
});

app.get('/mcp', (req, res) => {
  console.log('\nReceived GET request to /mcp endpoint');
  res.json({
    status: 'ok',
    name: 'Draw.io MCP Server (Debug Mode)',
    version: '1.0.0',
    message: 'Draw.io MCP server is running in debug mode',
    supportedMethods: Object.keys(mcpMethods)
  });
});

// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\nDebug MCP Server running on port ${PORT}`);
  console.log(`Test with: curl -X POST http://localhost:${PORT}/mcp -H "Content-Type: application/json" -d '{"method":"list","params":{}}'`);
});
