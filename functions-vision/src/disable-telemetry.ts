// onnxruntime-node sends usage data to Microsoft by default. It reads this when
// it loads, so import this file before it.
process.env.ORT_DISABLE_TELEMETRY = '1';
