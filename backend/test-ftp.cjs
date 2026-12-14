const ftp = require("basic-ftp");

async function testFTP() {
  const client = new ftp.Client();
  client.ftp.verbose = true;

  try {
    console.log('\n🔌 Connecting to Hostinger FTP...');
    console.log('Host: 46.202.161.242');
    console.log('User: u901275346.kustomkoats.in');

    await client.access({
      host: "46.202.161.242",
      port: 21,
      user: "u901275346.kustomkoats.in",
      password: "Sailendra1010",
      secure: false
    });

    console.log('✅ Connected successfully!\n');
    
    // List current directory
    console.log('📂 Current directory:', await client.pwd());
    const list = await client.list();
    console.log('Contents:');
    list.forEach(item => {
      console.log(`  ${item.isDirectory ? '📁' : '📄'} ${item.name}`);
    });
    
    // Check if public_html exists
    console.log('\n📂 Checking /public_html...');
    await client.cd('/public_html');
    const publicHtmlList = await client.list();
    console.log('Contents of /public_html:');
    publicHtmlList.forEach(item => {
      console.log(`  ${item.isDirectory ? '📁' : '📄'} ${item.name}`);
    });
    
    // Check if uploads folder exists
    const uploadsExists = publicHtmlList.some(item => item.name === 'uploads' && item.isDirectory);
    
    if (!uploadsExists) {
      console.log('\n⚠️  /public_html/uploads does NOT exist!');
      console.log('🔧 Creating folders...');
      
      await client.ensureDir('/public_html/uploads');
      await client.ensureDir('/public_html/uploads/products');
      await client.ensureDir('/public_html/uploads/categories');
      await client.ensureDir('/public_html/uploads/subcategories');
      await client.ensureDir('/public_html/uploads/banners');
      
      console.log('✅ Created folders:');
      console.log('  📁 /public_html/uploads');
      console.log('  📁 /public_html/uploads/products');
      console.log('  📁 /public_html/uploads/categories');
      console.log('  📁 /public_html/uploads/subcategories');
      console.log('  📁 /public_html/uploads/banners');
      
      // Create .htaccess file for MIME types
      console.log('\n🔧 Creating .htaccess for proper MIME types...');
      const htaccessContent = `# Fix MIME types for images
<IfModule mod_mime.c>
    AddType image/jpeg .jpg .jpeg
    AddType image/png .png
    AddType image/gif .gif
    AddType image/webp .webp
    AddType image/svg+xml .svg
    AddType video/mp4 .mp4
    AddType video/webm .webm
</IfModule>

# Enable CORS for images
<IfModule mod_headers.c>
    Header set Access-Control-Allow-Origin "*"
    Header set Access-Control-Allow-Methods "GET, OPTIONS"
    Header set Access-Control-Allow-Headers "Content-Type"
</IfModule>

# Prevent directory browsing
Options -Indexes

# Allow image files to be accessed
<FilesMatch "\\.(jpg|jpeg|png|gif|webp|svg|mp4|webm)$">
    Header set Access-Control-Allow-Origin "*"
</FilesMatch>`;

      const { Readable } = require('stream');
      const stream = Readable.from([htaccessContent]);
      await client.uploadFrom(stream, '/public_html/uploads/.htaccess');
      console.log('✅ Created .htaccess file');
      
    } else {
      console.log('\n✅ /public_html/uploads exists!');
      await client.cd('uploads');
      const uploadsList = await client.list();
      console.log('Contents of /public_html/uploads:');
      uploadsList.forEach(item => {
        console.log(`  ${item.isDirectory ? '📁' : '📄'} ${item.name}`);
      });
    }
    
    console.log('\n✅ FTP test completed successfully!');
    console.log('\n📌 Next steps:');
    console.log('1. Re-upload product images from Admin Products page');
    console.log('2. Check https://www.kustomkoats.in/uploads/ in browser');

  } catch (error) {
    console.error('\n❌ FTP Error:', error.message);
    console.error('\nTroubleshooting:');
    console.error('1. Check FTP credentials');
    console.error('2. Verify FTP is enabled in Hostinger cPanel');
  } finally {
    client.close();
  }
}

testFTP();
