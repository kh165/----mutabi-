 // Check notifications.js for duplicate exports
 const fs = require('fs');
 const path = require('path');
 const filePath = path.join('C:/Users/khali/OneDrive/Desktop/----mutabi-', 'src', 'lib', 'notifications.js');
 const content = fs.readFileSync(filePath, 'utf8');
 const formatCount = (content.match(/export const formatDate/g) || []).length;
 const getLocalKeyCount = (content.match(/export const getLocalDateKey/g) || []).length;
 console.log('formatDate exports count:', formatCount);
 console.log('getLocalDateKey exports count:', getLocalKeyCount);
 if (formatCount > 1) {
   console.log('WARNING: formatDate has duplicates - needs fix');
 } else {
   console.log('OK: formatDate has single export');
 }
 if (getLocalKeyCount > 1) {
   console.log('WARNING: getLocalDateKey has duplicates - needs fix');
 } else {
   console.log('OK: getLocalDateKey has single export');
 }
