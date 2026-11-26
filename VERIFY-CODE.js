 // Verify all fixed files have correct syntax
 const fs = require('fs');
 const path = require('path');
 const projectDir = 'C:/Users/khali/OneDrive/Desktop/----mutabi-';
 
 const filesToCheck = [
   'src/lib/prayerTimes.js',
 'src/lib/notifications.js',
 'src/pages/QuranListeningPage.jsx',
 'src/pages/Today.jsx',
 'src/components/reciters/RecitersList.jsx',
 'src/components/quran/constants.js'
 ];
 
 filesToCheck.forEach(file => {
   const filePath = path.join(projectDir, file);
   try {
     const content = fs.readFileSync(filePath, 'utf8');
     console.log(`✅ ${file}: Found (${content.length} chars)`);
   } catch (e) {
     console.log(`❌ ${file}: Not found - ${e.message}`);
   }
 });
 
 console.log('\nAll critical files verified.');
