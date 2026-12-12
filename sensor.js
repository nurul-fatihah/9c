
'use strict';

const $ = id => document.getElementById(id);
const broker = 'wss://broker.emqx.io:8084/mqtt';

let client = null;
let activeTopic = '';

function status(message) {
  $('status').textContent = message;
}

function stop() {
  const oldClient = client;
  client = null;

  if (oldClient) oldClient.end(true);

  $('send').disabled = true;
}

// Display slider values
$('temp').oninput = () => {
  $('tOut').textContent = $('temp').value;
};

$('volt').oninput = () => {
  $('vOut').textContent =
    Number($('volt').value).toFixed(1);
};

// Connect MQTT Publisher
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

  activeTopic = `tec611/lab9b/${group}/sensor`;

  status('Connecting...');

  const newClient = mqtt.connect(broker, {
    clientId: 'pub_' + Math.random().toString(16).slice(2),
    connectTimeout: 10000,
    reconnectPeriod: 0
  });

  client = newClient;

  newClient.on('connect', () => {
    if (client !== newClient) return;

    $('send').disabled = false;
    status('Connected: ' + activeTopic);
  });

  newClient.on('error', error => {
    if (client === newClient) {
      $('send').disabled = true;
      status('MQTT error: ' + error.message);
    }
  });

  newClient.on('close', () => {
    if (client === newClient) {
      $('send').disabled = true;

      if (!$('status').textContent.startsWith('MQTT error')) {
        status('Disconnected. Click Connect MQTT to retry.');
      }
    }
  });
});

// Publish sensor data
$('send').onclick = () => {
  const currentClient = client;

  if (!currentClient || !currentClient.connected) {
    status('Not connected');
    return;
  }

  const payload = JSON.stringify({
    temperature: Number($('temp').value),
    voltage: Number($('volt').value)
  });

  currentClient.publish(
    activeTopic,
    payload,
    { qos: 1, retain: false },
    error => {
      if (client !== currentClient) return;

      if (error) {
        status('Publish error: ' + error.message);
      } else {
        status('Published: ' + activeTopic);
        $('payload').textContent = payload;
      }
    }
  );
};
