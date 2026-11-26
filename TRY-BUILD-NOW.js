 // Try building using Node.js directly
 const { exec } = require('child_process');
 exec('cd C:\\Users\\khali\\OneDrive\\Desktop\\----mutabi- && npm run build', function(error, stdout, stderr) {
   console.log('STDOUT:', stdout.substring(0, 500));
   console.log('STDERR:', stderr.substring(0, 500));
   if (error !== null) {
     console.log('exec error:', error);
   }
 });
