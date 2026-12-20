import { createApp } from './app.js'
import { config } from './config.js'

if (config.production && config.pepper === 'dev-only-pepper-change-me') { console.error('Set SECRET_PEPPER before running in production.'); process.exit(1) }
if (config.production && !config.smtpUrl) { console.error('Set SMTP_URL so login codes can be emailed.'); process.exit(1) }
createApp().listen(config.port, () => console.log(`Plate Quest API on http://localhost:${config.port} (${config.production ? 'production' : 'development'})`))
