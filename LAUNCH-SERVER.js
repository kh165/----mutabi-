 // Launch Vite dev server
 const { spawn } = require('child_process');
 const process = spawn('npm', ['run', 'dev', '--', '--port', '5173'], {
   cwd: 'C:/Users/khali/OneDrive/Desktop/----mutabi-',
   stdio: 'pipe'
 });
 
 process.stdout.on('data', (data) => {
   console.log('Vite:', data.toString());
 });
 
 process.stderr.on('data', (data) => {
   console.error('Vite Error:', data.toString());
 });
 
 setTimeout(() => {
   console.log('Server attempt started, giving it 3 seconds...');
 }, 1000);
