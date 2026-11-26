 // Verify the prayerTimes.js fix
 const fs = require('fs');
 const path = require('path');
 const filePath = path.join('C:/Users/khali/OneDrive/Desktop/----mutabi-', 'src', 'lib', 'prayerTimes.js');
 const content = fs.readFileSync(filePath, 'utf8');
 console.log('File exists, checking syntax...');
 console.log('First 200 chars:', content.substring(0, 200));
 // Check for forbidden export const pattern
 if (content.includes('export const')) {
   console.log('WARNING: Found export const - may cause issues with createRequire');
 } else {
   console.log('OK: No export const found - using module.exports');
 }
 if (content.includes('module.exports')) {
   console.log('OK: module.exports is used');
 }
 if (content.includes('createRequire')) {
   console.log('OK: createRequire pattern is used');
 }
