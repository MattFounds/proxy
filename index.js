const express = require('express');
const axios = require('axios');
const app = express();

// Configuration
const PORT = process.env.PORT || 3000;
const AUTH_KEY = process.env.KEY || '';

// Middleware to parse JSON
app.use(express.json());

// CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, PROXYKEY');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Authentication middleware
app.use((req, res, next) => {
  if (AUTH_KEY) {
    const proxyKey = req.headers['proxykey'];
    if (proxyKey !== AUTH_KEY) {
      return res.status(401).json({ error: 'Unauthorized: Invalid or missing PROXYKEY' });
    }
  }
  next();
});

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ 
    status: 'online',
    message: 'RoProxy-Lite is running',
    authRequired: AUTH_KEY ? true : false
  });
});

// Main proxy route
app.all('/:subdomain/*', async (req, res) => {
  try {
    const subdomain = req.params.subdomain;
    const path = req.params[0] || '';
    
    const targetUrl = `https://${subdomain}.roblox.com/${path}${req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : ''}`;
    
    const config = {
      method: req.method,
      url: targetUrl,
      headers: {
        ...req.headers,
        host: `${subdomain}.roblox.com`
      },
      validateStatus: () => true
    };
    
    delete config.headers['proxykey'];
    delete config.headers['host'];
    
    if (['POST', 'PUT', 'PATCH'].includes(req.method.toUpperCase())) {
      config.data = req.body;
    }
    
    const response = await axios(config);
    
    Object.keys(response.headers).forEach(key => {
      res.setHeader(key, response.headers[key]);
    });
    
    res.status(response.status).send(response.data);
    
  } catch (error) {
    console.error('Proxy error:', error.message);
    res.status(500).json({ 
      error: 'Proxy request failed', 
      message: error.message 
    });
  }
});

app.listen(PORT, () => {
  console.log(`RoProxy-Lite running on port ${PORT}`);
  console.log(`Authentication: ${AUTH_KEY ? 'Enabled' : 'Disabled'}`);
});
