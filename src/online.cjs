const {execFileSync} = require('node:child_process');
const {isIPv4} = require('node:net');
const {randomBytes} = require('node:crypto');

function tailscaleIP(run=execFileSync,platform=process.platform,programFiles=process.env.ProgramFiles){
  const query=exe=>run(exe,['ip','-4'],{
    encoding:'utf8',timeout:8000,stdio:['ignore','pipe','pipe']
  });
  try { return query('tailscale'); }
  catch(error){
    if(error.code!=='ENOENT'||platform!=='win32'||!programFiles)throw error;
    return query(require('node:path').win32.join(programFiles,'Tailscale','tailscale.exe'));
  }
}

function privateHost(readIP = tailscaleIP) {
  let ip;
  try { ip = readIP().trim(); } catch {}
  if (!isIPv4(ip) || !/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip)) {
    throw Error('Connect Tailscale and check "tailscale ip -4" in this terminal, then retry npm run online.');
  }
  return ip;
}

function playtest(host) {
  const password = randomBytes(12).toString('hex');
  const auth = 'Basic ' + Buffer.from('play:' + password).toString('base64');
  const room = randomBytes(12).toString('hex');
  function address(port) { return host + (port === 80 ? '' : ':' + port); }
  return {
    host,
    invite(port) {
      return 'Private table: http://' + address(port) + '/?room=' + room +
        '\nUsername: play\nPassword: ' + password + '\nShare privately with trusted players only. Ctrl+C ends all matches.';
    },
    allow(req, res) {
      const authority = address(req.socket.localPort);
      const {origin, authorization} = req.headers;
      if (req.headers.host !== authority || (origin && origin !== 'http://' + authority) ||
          (req.method === 'POST' && !origin)) {
        res.writeHead(403).end();
        return false;
      }
      if (authorization !== auth) {
        res.writeHead(401, {'WWW-Authenticate': 'Basic realm="Private tabletop"', 'Cache-Control':'no-store'}).end();
        return false;
      }
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Referrer-Policy', 'no-referrer');
      return true;
    }
  };
}
module.exports = {privateHost, playtest, tailscaleIP};
