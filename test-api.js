#!/usr/bin/env node

/**
 * Test script for the Draw.io MCP Server API
 * This helps diagnose issues with the MCP methods
 */

const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

// Configuration
const PORT = process.env.PORT || 3000;
const API_URL = `http://localhost:${PORT}/mcp`;

// Parse command line args
const args = process.argv.slice(2);
const method = args[0] || 'list';
const params = args[1] ? JSON.parse(args[1]) : {};

// Check available methods from the API
async function getMcpInfo() {
  try {
    console.log(`Fetching MCP server information...`);
    const response = await fetch(API_URL);
    return await response.json();
  } catch (error) {
    console.error(`Error: Could not connect to MCP server at ${API_URL}`);
    console.error(`Make sure the server is running with: npm run serve`);
    process.exit(1);
  }
}

// Check cache status
async function checkCacheStatus() {
  try {
    const response = await fetch(`http://localhost:${PORT}/mcp/stats`);
    return await response.json();
  } catch (error) {
    return { error: error.message, cachedFiles: 0, totalDiagrams: 0 };
  }
}

// Execute the MCP API call
async function testMCPMethod(method, params) {
  console.log(`Testing MCP method: ${method}`);
  console.log(`Params: ${JSON.stringify(params, null, 2)}`);
  
  // First check if the server is running and get info about supported methods
  const info = await getMcpInfo();
  console.log(`\nMCP Server Info:`);
  console.log(`- Status: ${info.status || 'unknown'}`);
  console.log(`- Supported Methods: ${JSON.stringify(info.supportedMethods || [])}`);
  
  // Check if the method is supported
  if (info.supportedMethods && !info.supportedMethods.includes(method)) {
    console.error(`\nWarning: Method '${method}' is not in the server's list of supported methods`);
    console.error(`Supported methods are: ${info.supportedMethods.join(', ')}`);
  }
  
  // Check cache status
  const stats = await checkCacheStatus();
  console.log(`\nCache Status:`);
  console.log(`- Cached Files: ${stats.cachedFiles || 0}`);
  console.log(`- Total Diagrams: ${stats.totalDiagrams || 0}`);
  
  if (!stats.error && stats.totalDiagrams === 0) {
    console.warn(`\nWarning: No diagrams in cache. Try scanning for diagrams first:`);
    console.warn(`curl "http://localhost:${PORT}/mcp/scan?recursive=true"`);
  }
  
  // Send the actual request
  try {
    console.log(`\nSending request to ${API_URL}...`);
    
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        method,
        params
      })
    });
    
    const data = await response.json();
    const status = response.status;
    
    console.log(`\nStatus Code: ${status}`);
    console.log(`Response:`);
    console.log(JSON.stringify(data, null, 2));
    
    // Check for errors
    if (data.error) {
      console.error(`\nError detected in response: ${data.error}`);
      
      if (data.error === `Unknown method: ${method}`) {
        console.error(`\nPossible fix: Check that the '${method}' method is correctly registered in mcpHandler in index.js`);
      }
    }
    
    return { status, data };
  } catch (error) {
    console.error('Request failed:', error);
    return { status: 500, error: error.message };
  }
}

// Check for test diagram
function ensureTestDiagram() {
  const testDiagramPath = path.join(process.cwd(), 'test-diagram.drawio');
  if (!fs.existsSync(testDiagramPath)) {
    console.warn(`\nWarning: test-diagram.drawio not found in the current directory.`);
    console.warn(`Some tests may fail if there are no diagrams available.`);
  }
}

// Run the test
(async () => {
  console.log(`\n=== Draw.io MCP API Test ===\n`);
  
  ensureTestDiagram();
  
  await testMCPMethod(method, params);
  
  console.log(`\nTest completed.`);
})().catch(err => {
  console.error('\nTest failed with an unhandled exception:', err);
  process.exit(1);
});
