const ftp = require("basic-ftp");

async function testFTP() {
  const client = new ftp.Client();
  client.ftp.verbose = true;

  try {
    console.log("Connecting to FTP: 46.202.161.242 port: 21 secure: false");

    await client.access({
      host: "46.202.161.242",
      port: 21,
      user: "u901275346.kustomkoats.in",
      password: "Sailendra1010",
      secure: false
    });

    console.log("FTP connected successfully!");
    console.log("Current directory:", await client.pwd());

    const files = await client.list();
    console.table(
      files.map(file => ({
        name: file.name,
        directory: file.isDirectory,
        size: file.size
      }))
    );

  } catch (error) {
    console.error("FTP Error:", error.message);
  } finally {
    client.close();
  }
}

testFTP();
