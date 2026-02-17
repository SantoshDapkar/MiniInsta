const fetch = require('node-fetch');

async function test() {
    const baseUrl = 'http://localhost:3000/api';

    console.log('Test 1: GET known user');
    let res = await fetch(`${baseUrl}/users/6992c359d072864ee44a089c`);
    console.log('Status:', res.status, 'Type:', res.headers.get('content-type'));

    console.log('\nTest 2: PUT with no token');
    res = await fetch(`${baseUrl}/users/6992c359d072864ee44a089c`, { method: 'PUT' });
    console.log('Status:', res.status, 'Type:', res.headers.get('content-type'));
    const data = await res.json();
    console.log('Data:', data);

    console.log('\nTest 3: PUT with invalid ID');
    res = await fetch(`${baseUrl}/users/invalid-id`, { method: 'PUT', headers: { 'x-auth-token': 'fake' } });
    console.log('Status:', res.status, 'Type:', res.headers.get('content-type'));
    const data2 = await res.json();
    console.log('Data:', data2);
}

test();
