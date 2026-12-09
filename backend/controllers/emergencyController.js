import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EMERGENCY_PATH = path.resolve(__dirname, '../data/emergencyContacts.json');
const EMERGENCY_CONTACTS = JSON.parse(fs.readFileSync(EMERGENCY_PATH, 'utf-8'));

export function handleGetEmergencyContacts(_req, res) {
  return res.json({
    success: true,
    isDemoData: true,
    notice:
      'DEMO DATA ONLY: Official Godavari Pushkaralu 2027 emergency contacts will be added once published by verified government authorities.',
    data: EMERGENCY_CONTACTS,
  });
}
