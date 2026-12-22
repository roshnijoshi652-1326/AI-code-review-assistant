const ApiResponse = require('../utils/apiResponse');
const config = require('../config/env');

/**
 * Service Health & Diagnostics Controller
 */
const getHealthStatus = (req, res) => {
  const memory = process.memoryUsage();

  return ApiResponse.success(
    res,
    {
      status: 'UP',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      environment: config.nodeEnv,
      memory: {
        heapUsedMB: (memory.heapUsed / 1024 / 1024).toFixed(2),
        heapTotalMB: (memory.heapTotal / 1024 / 1024).toFixed(2),
        rssMB: (memory.rss / 1024 / 1024).toFixed(2),
      },
      aiEngine: {
        provider: 'Groq',
        model: config.groqModel,
        isConfigured: Boolean(config.groqApiKey),
      },
    },
    'AI Code Review Assistant Service is healthy.'
  );
};

module.exports = { getHealthStatus };
