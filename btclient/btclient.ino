#include <Arduino.h>
#include <NimBLEDevice.h>


static const char *SERVICE_UUID = "12345678-1234-5678-1234-56789abcdef0";
static const char *CHAR_UUID    = "12345678-1234-5678-1234-56789abcdef1";

NimBLECharacteristic *pCharacteristic = nullptr;
volatile bool deviceConnected = false;
uint32_t counter = 0;


class MyCharCallbacks : public NimBLECharacteristicCallbacks {
  void onWrite(NimBLECharacteristic *pChar, NimBLEConnInfo &connInfo) override {
    std::string v = pChar->getValue();
    Serial.print("RX WRITE: ");
    for (size_t i = 0; i < v.size(); i++) Serial.print((char)v[i]);
    Serial.println();
  }
};


class MyServerCallbacks : public NimBLEServerCallbacks {
  void onConnect(NimBLEServer *pServer, NimBLEConnInfo &connInfo) override {
    deviceConnected = true;
    Serial.println("BLE connected");
  }

  void onDisconnect(NimBLEServer *pServer, NimBLEConnInfo &connInfo, int reason) override {
    deviceConnected = false;
    Serial.printf("BLE disconnected, reason=%d, restarting advertising\n", reason);
    NimBLEDevice::startAdvertising();
  }
};

static void startAdvertising() {
  NimBLEAdvertising *adv = NimBLEDevice::getAdvertising();
  adv->stop();
  adv->addServiceUUID(SERVICE_UUID);
  adv->start();
  Serial.println("Advertising, waiting for connection...");
}

void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println();
  Serial.println("ESP32 NimBLE peripheral starting...");

  NimBLEDevice::init("esp32 ble");

  NimBLEServer *server = NimBLEDevice::createServer();
  server->setCallbacks(new MyServerCallbacks());

  NimBLEService *service = server->createService(SERVICE_UUID);

  pCharacteristic = service->createCharacteristic(
    CHAR_UUID,
    NIMBLE_PROPERTY::READ |
    NIMBLE_PROPERTY::WRITE |
    NIMBLE_PROPERTY::NOTIFY
  );

  pCharacteristic->createDescriptor("2902");
  pCharacteristic->setCallbacks(new MyCharCallbacks());
  pCharacteristic->setValue("hello");

  service->start();
  startAdvertising();
}

void loop() {
  if (deviceConnected && pCharacteristic) {
    counter++;
    char buf[20];
    snprintf(buf, sizeof(buf), "cnt:%lu", (unsigned long)counter);
    pCharacteristic->setValue((uint8_t *)buf, strlen(buf));
    pCharacteristic->notify();
    Serial.printf("cnt: %lu\n", (unsigned long)counter);
    delay(1000);
  } else {
    delay(200);
  }
}
