
'use strict';

const $ = id => document.getElementById(id);
const broker = 'wss://broker.emqx.io:8084/mqtt';

let client = null;

function status(message) {
  $('status').textContent = message;
}

function stop() {
  const oldClient = client;
  client = null;
  if (oldClient) oldClient.end(true);
}

function display(data, source) {
  const temperature = Number(data.temperature);
  const voltage = Number(data.voltage);

  if (!Number.isFinite(temperature) ||
      !Number.isFinite(voltage)) return;

  const high = temperature >= 35;
  const state = high ? 'HIGH' : 'NORMAL';
  const message =
    `${temperature} C | ${voltage.toFixed(1)} V | ${state}`;

  $('reading').textContent = source + ': ' + message;

  // Update 3D device body
  $('device').setAttribute(
    'color', high ? '#dc2626' : '#263B50'
  );

  // Update indicator light
  $('indicator').setAttribute(
    'color', high ? '#dc2626' : '#16a34a'
  );

  // Update digital display
  $('label').setAttribute('value', message);
  $('label').setAttribute(
    'color', high ? '#ff3333' : '#00ff88'
  );
}

$('connect').onclick = () => {
  const group = $('group').value.trim();

  if (!/^[a-zA-Z0-9_-]{6,40}$/.test(group)) {
    status('Enter a unique 6-40 character group code.');
    return;
  }

  stop();

  if (typeof mqtt === 'undefined') {
    status('MQTT library failed to load');
    return;
  }

  const topic = `tec611/lab9b/${group}/sensor`;

  status('Connecting...');
  $('reading').textContent = 'Waiting for sensor data';

  const newClient = mqtt.connect(broker, {
    clientId: 'sub_' + Math.random().toString(16).slice(2),
    connectTimeout: 10000,
    reconnectPeriod: 0
  });

  client = newClient;

  newClient.on('connect', () => {
    if (client !== newClient) return;

    status('Connected. Subscribing...');

    newClient.subscribe(topic, { qos: 1 }, (error, granted) => {
      if (client !== newClient) return;

      if (error || !granted || !granted.length ||
          granted[0].qos >= 128) {
        status('Subscribe failed');
        return;
      }

      status('Subscribed: ' + topic);
    });
  });

  newClient.on('message', (receivedTopic, payload) => {
    if (client !== newClient || receivedTopic !== topic) return;

    try {
      display(JSON.parse(payload.toString()), 'MQTT');
    } catch (error) {
      status('Invalid data: ' + error.message);
    }
  });

  newClient.on('error', error => {
    if (client === newClient) {
      status('MQTT error: ' + error.message);
    }
  });

  newClient.on('close', () => {
    if (client === newClient &&
        !$('status').textContent.startsWith('MQTT error')) {
      status('Disconnected. Click Connect MQTT to retry.');
    }
  });
});

// Local demonstration without MQTT
let highDemo = false;

$('demo').onclick = () => {
  stop();
  highDemo = !highDemo;

  status('LOCAL TEST (no MQTT)');

  display({
    temperature: highDemo ? 40 : 28,
    voltage: 5.0
  }, 'LOCAL');
};
