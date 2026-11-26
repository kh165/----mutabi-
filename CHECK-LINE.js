 // Read line 143 of prayerTimes.js
 const fs = require('fs');
 const path = require('path');
 const filePath = path.join('C:/Users/khali/OneDrive/Desktop/----mutabi-', 'src', 'lib', 'prayerTimes.js');
 const content = fs.readFileSync(filePath, 'utf8');
 const lines = content.split('\n');
 console.log('Line 143:', lines[142]); // 0-indexed, so 143 is index 142
 console.log('Line 144:', lines[143]);
 console.log('Line 145:', lines[144]);
