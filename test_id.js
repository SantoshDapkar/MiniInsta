const http = require('http');

const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/users/6992b094486bc877cdf1388e2',
    method: 'GET'
};

const req = http.request(options, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    let data = '';
    res.on('data', (d) => { data += d; });
    res.on('end', () => { console.log('DATA:', data); });
});

req.on('error', (e) => { console.error(`problem: ${e.message}`); });
req.end();
