/* Bismillah */

/*

ozdenui-panel.ino - OzdenUI ESP Panel v0.1

A board that serves its own panel: a page made with basic.js (web/, gzipped in web_files.h) and its values.
For an ESP8266 or an ESP32, with the Arduino core of the board and no other library.

YOUR PART is "YOUR OWN VALUES", right below: one line for a sensor, a switch, a slider or a button.

  GET  /api/info                        the name of the board, its chip, your sensors, switches, sliders and buttons
  GET  /api/state                       the values, as JSON
  POST /api/set?led=1&brightness=128    the LED (0 / 1), its brightness (0 ... 255), your switches (pump=1), your sliders
                                        (target=21), your buttons (door=1: a press); the answer is the new state
  POST /api/update                      a new firmware over Wi-Fi: a .bin file, as a form (curl -F firmware=@file.bin)
  GET  /api/networks                    the Wi-Fi networks around the board
  POST /api/setup                       ssid, pass, panel: joins that network (only on its own network); it is saved
                                        when it works
  POST /api/forget                      forgets the network, then restarts
  POST /api/restart                     restarts the board
  GET  anything else                    a file of the page (/ is /index.htm)

A new board opens its own network (ozdenui-panel, password 12345678): join it, and the page opens by itself.
When the panel has a password, /api/ asks for it (HTTP Basic, the user name is admin). Holding the button for 5 seconds
forgets the network and the password.

Open http://ozdenui-panel.local, or the address the Serial Monitor writes (115200 baud).
After a change in web/: node tools/make-web-files.js, then upload again.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-esp-panel/

Copyright 2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

// WHY the includes come first: Arduino writes the prototypes of the functions over the first function of the file (it
// can be yours, below), and they use these types.
#if defined(ESP8266)
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <EEPROM.h>
#include <WiFiUdp.h>
#include "local_name.h"
#else
#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>
#include <Preferences.h>
#include <Update.h>
#include <esp_app_format.h>
#if __has_include(<esp_app_desc.h>)
#include <esp_app_desc.h>
#endif
#endif
#include <DNSServer.h>

#include "web_files.h"

// *** YOUR OWN VALUES:

// One line each. The page draws a graph for every sensor, a switch, a slider or a button for the others; /api/state and
// /api/set get their keys. No web code and no new page. Take away the // in the examples below to try them.
// A key: letters and digits, each one once (Ex: soil). A sensor with the key temperature, touch, analog or button takes
// the place of the one of the board.

struct PanelSensor {
    const char* key;   // its key in /api/state
    const char* title; // on the page
    const char* unit;  // after the value ("": none)
    float (*read)();   // reads the sensor, about once a second. NAN: no value now
};

struct PanelSwitch {
    const char* key;   // /api/set?pump=1
    const char* title;
    int pin;
    bool isOnWhenLow;  // you can leave it out. true: a relay module that turns on with LOW
};

struct PanelSlider {
    const char* key;   // /api/set?target=21
    const char* title;
    const char* unit;
    int minValue;
    int maxValue;
    int startValue;            // on a new board. Later the board remembers the last one
    void (*change)(int value); // you can leave it out. Called when the board starts, and at every change
};

struct PanelButton {
    const char* key;   // /api/set?door=1
    const char* title;
    void (*press)();
};

// float readSoil() {
//     return constrain(map(analogRead(34), 3300, 1200, 0, 100), 0, 100); // %: 3300 was in dry soil, 1200 in water
// }
//
// void openDoor() {
//     digitalWrite(26, HIGH);
//     delay(500);
//     digitalWrite(26, LOW);
// }

const PanelSensor SENSORS[] = {
    // key    title            unit  read
    // { "soil", "Soil moisture", "%",  readSoil },
};

const PanelSwitch SWITCHES[] = {
    // key    title         pin
    // { "pump", "Water pump", 14 },
};

const PanelSlider SLIDERS[] = {
    // key      title              unit  min  max  start
    // { "dryAt", "Water it under", "%",  0,   100, 35 },
};

const PanelButton BUTTONS[] = {
    // key    title          press
    // { "door", "Garage door", openDoor },
};

// Once, when the board starts. Ex: pinMode(26, OUTPUT); or dht.begin();
void setupMine() {

}

// Again and again, as loop() of a sketch, also when no page is open. Here the board decides on its own. Ex:
//     if (sensorValue("soil") < sliderValue("dryAt")) setSwitch("pump", true);
//     if (sensorValue("soil") > sliderValue("dryAt") + 10) setSwitch("pump", false);
// sensorValue(key), sliderValue(key), isSwitchOn(key), setSwitch(key, isOn). No long delay() here: the page waits too.
void loopMine() {

}

// *** SETTINGS:

// YOUR WI-FI, IF YOU WANT IT IN THE CODE: in arduino_secrets.h, next to this file (WHY a file of its own: a password must
// not go to git). What is in the code wins over what the page saved, and the page can not forget it.
//     #define SECRET_SSID "my-wifi"
//     #define SECRET_PASS "my-password"
//     #define SECRET_PANEL "a-password-for-the-panel"
#if __has_include("arduino_secrets.h")
#include "arduino_secrets.h"
#endif
#ifndef SECRET_SSID
#define SECRET_SSID ""
#define SECRET_PASS ""
#endif
#ifndef SECRET_PANEL
#define SECRET_PANEL ""
#endif

const char* HOST_NAME = "ozdenui-panel";         // its name, its own network and its .local address. Two boards: two names
const char* OWN_NETWORK_PASSWORD = "12345678";   // for the first run (8 is the shortest). Then the panel password opens it
const char* PANEL_USER = "admin";                // the user name of HTTP Basic (curl -u admin:my-password ...)
const char* FIRMWARE = "0.1.1";
const unsigned long WIFI_WAIT_MS = 15000;        // a network that does not answer in this time is not there
const unsigned long RETRY_EVERY_MS = 60000;      // on its own network, how often it tries the saved network again
const unsigned long OWN_NETWORK_LINGER_MS = 90000; // after the first run: the phone reads the new address, then it closes
const size_t PASSWORD_MIN = 8;                   // WHY: Wi-Fi passwords (WPA2) are 8 ... 63 letters
const size_t PASSWORD_MAX = 63;
const size_t NETWORK_NAME_MAX = 32;
const size_t NETWORKS_MAX = 20;                  // the networks in one answer of /api/networks
const size_t SLIDERS_MAX = 16;                   // the lines SLIDERS can have (their room in the flash)

// The parts of the board. Change them when yours are on other pins; -1: the board has none, or the pin is yours.
// WHY you can forget them: a pin in SWITCHES is never used as the LED or the button.
#if defined(CONFIG_IDF_TARGET_ESP32C3)
const int BUTTON_PIN = 9;  // BOOT of an ESP32-C3
#else
const int BUTTON_PIN = 0;  // FLASH (ESP8266) / BOOT (ESP32, ESP32-S3): LOW while it is pressed
#endif
#if defined(RGB_BUILTIN)
const int LED_PIN = RGB_BUILTIN; // the color LED of most ESP32-S3 and ESP32-C3 boards
#else
const int LED_PIN = 2;     // the blue LED of the ESP-12 module (ESP8266) and of most ESP32 boards
#endif
const int TOUCH_PIN = 4;   // ESP32: T0, ESP32-S3: T4

const size_t SENSOR_COUNT = sizeof(SENSORS) / sizeof(PanelSensor);
const size_t SWITCH_COUNT = sizeof(SWITCHES) / sizeof(PanelSwitch);
const size_t SLIDER_COUNT = sizeof(SLIDERS) / sizeof(PanelSlider);
const size_t BUTTON_COUNT = sizeof(BUTTONS) / sizeof(PanelButton);
static_assert(SLIDER_COUNT <= SLIDERS_MAX, "SLIDERS has more lines than SLIDERS_MAX");

// The touch pin and A0: something to look at on a panel that has nothing of its own yet.
// WHY they go with your first line: reading a pin takes it, and your part can be on it (Ex: a DHT22 on GPIO 4).
// true: they stay.
const bool SHOWS_FREE_PINS = (SENSOR_COUNT + SWITCH_COUNT + SLIDER_COUNT + BUTTON_COUNT == 0);

const int PWM_MAX = 255;
const unsigned long BUTTON_SHOW_MS = 1200;  // WHY: the page asks every second; a short press must still be seen
const unsigned long FORGET_HOLD_MS = 5000;  // the button held this long forgets the network and the password
const unsigned long RESTART_DELAY_MS = 300; // the answer of /api/restart leaves the board first
const unsigned long FILE_WAIT_MS = 10000; // a file of the page waits this long for a silent browser
const unsigned long SENSOR_READ_MS = 1000;  // WHY not at every question: a slow sensor must not slow the page
const unsigned long SLIDER_SAVE_MS = 5000;  // WHY not at every step: a flash can be written only so many times

// *** THE BOARD:

#if defined(ESP8266)
ESP8266WebServer server(80);
const bool LED_IS_ON_WHEN_LOW = true; // WHY: the LED of the ESP-12 module is between 3.3 V and the pin
#else
WebServer server(80);
const bool LED_IS_ON_WHEN_LOW = false;
#endif

// The color LED: its function had another name before the version 3 of the ESP32 core
#if defined(RGB_BUILTIN) && defined(ESP_ARDUINO_VERSION_MAJOR) && (ESP_ARDUINO_VERSION_MAJOR < 3)
#define rgbLedWrite neopixelWrite
#endif

DNSServer dnsServer;
#if defined(ESP8266)
LocalName localName;
#endif
const byte DNS_PORT = 53;

#if defined(ESP8266)
#define CHIP_NAME "esp8266"
#else
#define CHIP_NAME CONFIG_IDF_TARGET // "esp32", "esp32s3", "esp32c3"...
#endif

// The sensors of the chip. A sensor that is not there is not in the answer, and the page makes no graph for it.
#if defined(ESP32)
#define HAS_TEMPERATURE 1
#else
#define HAS_TEMPERATURE 0
#endif
#if defined(ESP32) && defined(SOC_TOUCH_SENSOR_NUM) && (SOC_TOUCH_SENSOR_NUM > 0)
#define HAS_TOUCH 1
#else
#define HAS_TOUCH 0
#endif

// *** THE STATE:

// What the page saved, in the flash of the board
struct Settings {
    uint32_t mark;                        // SETTINGS_MARK: these bytes were written by this sketch
    char ssid[NETWORK_NAME_MAX + 1];
    char pass[PASSWORD_MAX + 1];
    char panelPassword[PASSWORD_MAX + 1];
    uint32_t slidersMark;                 // the keys of SLIDERS these values belong to
    int32_t sliderValues[SLIDERS_MAX];
};
const uint32_t SETTINGS_MARK = 0xB451C502;
const char* SETTINGS_NAME = "ozdenui-panel"; // ESP32: the name in its flash

// The first run: what the page asked, until it works (nothing is saved before that)
enum JoinState { JOIN_NONE, JOIN_TRYING, JOIN_DONE, JOIN_FAILED };

Settings settings;
float sensorValues[SENSOR_COUNT + 1]; // WHY + 1: a list with no sensor must still be a list in C++
bool switchStates[SWITCH_COUNT + 1];
int sliderValues[SLIDER_COUNT + 1];
bool pressedButtons[BUTTON_COUNT + 1]; // pressed on the page; loop() runs them
unsigned long sensorsReadAt = 0;      // 0: not read yet
unsigned long slidersSaveAt = 0;      // 0: nothing to save

bool isLedOn = false;
int brightness = 128; // 0 ... PWM_MAX
unsigned long buttonSeenAt = 0; // millis() of the last time the button was down (0: never)
unsigned long buttonDownAt = 0; // millis() of the moment it went down (0: it is up)
unsigned long restartAt = 0;    // 0: no restart asked

bool isOwnNetwork = false;
bool isRetrying = false;
unsigned long retryAt = 0;       // the next try of the saved network
unsigned long retryEndsAt = 0;   // when that try ends
unsigned long networkLostAt = 0; // when the network went away (0: it is there)
unsigned long ownNetworkClosesAt = 0;

JoinState joinState = JOIN_NONE;
String joinName;
String joinPass;
String joinPanel;
unsigned long joinStartedAt = 0;

// The update over Wi-Fi
const char* updateError = "no file"; // nullptr: the file is good so far
size_t updateBytes = 0;
size_t updateMarkLength = 0;         // how much of UPDATE_MARK the last bytes were
bool isUpdateMarkFound = false;

// *** START:

void setup() {

    Serial.begin(115200);
    Serial.println();
    Serial.printf("ozdenui-panel %s (%s)\n", FIRMWARE, boardName().c_str());

    startSwitches(); // WHY first: a relay must not wait for anything
#if defined(ESP8266)
    analogWriteRange(PWM_MAX);
#endif
    if (hasLed()) pinMode(LED_PIN, OUTPUT);
    if (hasButton()) pinMode(BUTTON_PIN, INPUT_PULLUP);
    showLed();

    loadSettings();
    checkKeys();
    setupMine();
    startSliders();
    readSensors();
    startWifi();
    startServer();

}

void loop() {

    server.handleClient();
#if defined(ESP8266)
    localName.update();
#endif
    if (isOwnNetwork) dnsServer.processNextRequest();
    watchButton();
    watchWifi();
    readSensors();
    runButtons();
    loopMine();
    if (slidersSaveAt != 0 && isTime(slidersSaveAt)) saveSliders();
    if (restartAt != 0 && isTime(restartAt)) restartNow();

}

// WHY not millis() >= moment: millis() starts again from 0 after 49 days, and a board on a wall gets there
bool isTime(unsigned long moment) {
    return (int32_t) (millis() - moment) >= 0;
}

void restartNow() {
    if (slidersSaveAt != 0) saveSliders();
    ESP.restart();
}

// *** THE SETTINGS IN THE FLASH:

void loadSettings() {

#if defined(ESP8266)
    EEPROM.begin(sizeof(Settings));
    EEPROM.get(0, settings);
    EEPROM.end();
#else
    Preferences store;
    store.begin(SETTINGS_NAME, false);
    store.getBytes("settings", &settings, sizeof(Settings));
    store.end();
#endif

    // WHY: a new board has random bytes there
    if (settings.mark != SETTINGS_MARK) clearSettings();

}

void saveSettings() {

    settings.mark = SETTINGS_MARK;
#if defined(ESP8266)
    EEPROM.begin(sizeof(Settings));
    EEPROM.put(0, settings);
    EEPROM.end();
#else
    Preferences store;
    store.begin(SETTINGS_NAME, false);
    store.putBytes("settings", &settings, sizeof(Settings));
    store.end();
#endif

}

void clearSettings() {
    memset(&settings, 0, sizeof(Settings));
}

// What is in the code wins over what the page saved
const char* networkName() {
    return (strlen(SECRET_SSID) > 0) ? SECRET_SSID : settings.ssid;
}

const char* networkPass() {
    return (strlen(SECRET_SSID) > 0) ? SECRET_PASS : settings.pass;
}

const char* panelPassword() {
    return (strlen(SECRET_PANEL) > 0) ? SECRET_PANEL : settings.panelPassword;
}

bool hasNetwork() {
    return strlen(networkName()) > 0;
}

bool hasPanelPassword() {
    return strlen(panelPassword()) > 0;
}

// *** WI-FI:

void startWifi() {

    WiFi.persistent(false); // WHY: this sketch keeps its own settings; the flash is not written at every start
#if defined(ESP32)
    WiFi.setHostname(HOST_NAME); // WHY before mode(): the ESP32 core takes the name only then
#endif

    const bool isJoined = hasNetwork() && joinAtStart();
    if (!isJoined) openOwnNetwork();

    startAddressName();
    Serial.printf("Open http://%s.local or http://%s\n", HOST_NAME, currentAddress().toString().c_str());

}

void setWifiMode(WiFiMode_t mode) {
    WiFi.mode(mode);
#if defined(ESP8266)
    WiFi.hostname(HOST_NAME);
#endif
    // WHY: a radio that sleeps between two beacons answers late and misses the questions for its .local name. (With
    // Bluetooth in the same sketch an ESP32 must sleep: take this line away.)
    WiFi.setSleep(false);
}

// The first try, at the start of the board: it waits for the answer (nothing else has started yet)
bool joinAtStart() {

    setWifiMode(WIFI_STA);
    WiFi.begin(networkName(), networkPass());

    Serial.printf("Wi-Fi: %s ", networkName());
    const unsigned long startedAt = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - startedAt < WIFI_WAIT_MS) {
        delay(250);
        Serial.print(".");
    }

    const bool isJoined = (WiFi.status() == WL_CONNECTED);
    Serial.println(isJoined ? " joined" : " no answer");
    return isJoined;

}

// WHY AP and STA: the board can list the networks around it and try one while the phone stays on this network
void openOwnNetwork() {

    WiFi.disconnect();
    setWifiMode(WIFI_AP_STA);
    WiFi.softAP(HOST_NAME, ownNetworkPassword());

    // WHY every name goes to the board: this is how a phone sees that a network wants a page, and opens it
    dnsServer.start(DNS_PORT, "*", WiFi.softAPIP());

    isOwnNetwork = true;
    isRetrying = false;
    networkLostAt = 0;
    retryAt = millis() + RETRY_EVERY_MS;

    if (hasPanelPassword()) Serial.printf("Its own network: %s (its password is the password of the panel)\n", HOST_NAME);
    else Serial.printf("Its own network: %s (password: %s)\n", HOST_NAME, OWN_NETWORK_PASSWORD);

}

// WHY: once the panel has a password, the password everybody can read on the site must not open its network
const char* ownNetworkPassword() {
    return (strlen(panelPassword()) >= PASSWORD_MIN) ? panelPassword() : OWN_NETWORK_PASSWORD;
}

void closeOwnNetwork() {

    dnsServer.stop();
    WiFi.softAPdisconnect(true);
    setWifiMode(WIFI_STA);

    isOwnNetwork = false;
    ownNetworkClosesAt = 0;
    joinState = JOIN_NONE;

    startAddressName();
    Serial.printf("Joined %s: http://%s.local or http://%s\n", networkName(), HOST_NAME, currentAddress().toString().c_str());

}

// WHY again after a change: the name is given on the network the board is on
void startAddressName() {
#if defined(ESP8266)
    localName.begin(HOST_NAME, currentAddress());
#else
    MDNS.end();
    if (MDNS.begin(HOST_NAME)) MDNS.addService("http", "tcp", 80);
#endif
}

IPAddress currentAddress() {
    return isOwnNetwork ? WiFi.softAPIP() : WiFi.localIP();
}

void watchWifi() {

    const bool isOnNetwork = (WiFi.status() == WL_CONNECTED);

    if (joinState == JOIN_TRYING) {
        watchJoin(isOnNetwork);
    } else if (joinState == JOIN_DONE) {
        if (isTime(ownNetworkClosesAt)) closeOwnNetwork();
    } else if (isOwnNetwork) {
        watchOwnNetwork(isOnNetwork);
    } else {
        watchHomeNetwork(isOnNetwork);
    }

}

// The first run: the network the page asked for. It is saved only when it works
void watchJoin(bool isOnNetwork) {

    if (isOnNetwork) {
        strlcpy(settings.ssid, joinName.c_str(), sizeof(settings.ssid));
        strlcpy(settings.pass, joinPass.c_str(), sizeof(settings.pass));
        if (joinPanel.length() > 0) strlcpy(settings.panelPassword, joinPanel.c_str(), sizeof(settings.panelPassword));
        saveSettings();
        joinState = JOIN_DONE;
        ownNetworkClosesAt = millis() + OWN_NETWORK_LINGER_MS;
        joinPass = "";
        joinPanel = "";
        Serial.printf("Joined %s\n", settings.ssid);
        return;
    }

    if (millis() - joinStartedAt >= WIFI_WAIT_MS) {
        WiFi.disconnect();
        joinState = JOIN_FAILED;
        joinPass = "";
        joinPanel = "";
        Serial.printf("No answer from %s\n", joinName.c_str());
    }

}

// On its own network, with a saved network that did not answer (Ex: the router starts slower after a power cut)
void watchOwnNetwork(bool isOnNetwork) {

    if (!hasNetwork()) return;

    if (isOnNetwork) {
        closeOwnNetwork();
        return;
    }

    if (isRetrying) {
        if (!isTime(retryEndsAt)) return;
        // WHY it stops: while the station looks for its network, the radio leaves the channel of the own network
        WiFi.disconnect();
        isRetrying = false;
        retryAt = millis() + RETRY_EVERY_MS;
        return;
    }

    if (!isTime(retryAt)) return;

    // WHY not while someone is on it: the same reason; a phone in the middle of a page must not lose the board
    if (WiFi.softAPgetStationNum() > 0) {
        retryAt = millis() + RETRY_EVERY_MS;
        return;
    }

    WiFi.begin(networkName(), networkPass());
    isRetrying = true;
    retryEndsAt = millis() + WIFI_WAIT_MS;

}

// On the network: the core comes back by itself when it can; when it can not, the board opens its own
void watchHomeNetwork(bool isOnNetwork) {

    if (isOnNetwork) {
#if defined(ESP8266)
        if (networkLostAt != 0) startAddressName(); // WHY: the network can give another address (the library of the ESP32 sees it)
#endif
        networkLostAt = 0;
        return;
    }

    if (networkLostAt == 0) {
        networkLostAt = millis();
        return;
    }

    if (millis() - networkLostAt >= WIFI_WAIT_MS) openOwnNetwork();

}

// *** THE SERVER:

void startServer() {
    server.on("/api/info", HTTP_GET, sendInfo);
    server.on("/api/state", HTTP_GET, sendState);
    server.on("/api/set", HTTP_POST, setValues);
    server.on("/api/update", HTTP_POST, answerUpdate, receiveUpdate);
    server.on("/api/networks", HTTP_GET, sendNetworks);
    server.on("/api/setup", HTTP_POST, startJoin);
    server.on("/api/forget", HTTP_POST, forgetNetwork);
    server.on("/api/restart", HTTP_POST, restartBoard);
    server.onNotFound(sendWebFile);
    // Origin: who is asking (isFromThisPage). If-None-Match: the ETag of the browser; the server of the ESP8266 keeps it itself
#if defined(ESP8266)
    server.collectHeaders("Origin");
#else
    static const char* KEPT_HEADERS[] = { "If-None-Match", "Origin" };
    server.collectHeaders(KEPT_HEADERS, 2);
#endif
    server.begin();
}

// A file of the page, gzipped; only a 304 when the browser has the same one (its ETag)
// WHY no password here: the files are only code, the values and the buttons are behind /api/
void sendWebFile() {

    if (isCaptiveRequest()) {
        server.sendHeader("Location", String("http://") + WiFi.softAPIP().toString() + "/");
        server.send(302, "text/plain", "");
        return;
    }

    String path = server.uri();
    if (path == "/") path = "/index.htm";
    const WebFile* file = findWebFile(path);
    if (file == nullptr) {
        server.send(404, "text/plain", "Not found");
        return;
    }

    // WHY no-cache: after a new upload the page asks again; a file that did not change costs only a 304
    server.sendHeader("Cache-Control", "no-cache");
    server.sendHeader("ETag", file->tag);
    if (server.header("If-None-Match") == file->tag) {
        server.send(304);
        return;
    }
    server.sendHeader("Content-Encoding", "gzip");
#if defined(ESP8266)
    // WHY not send_P: it gives up after a second of silence, so a lost packet on a weak Wi-Fi cuts the file and the page
    // stays empty
    StreamConstPtr content((PGM_P) file->data, file->size);
    content.setTimeout(FILE_WAIT_MS);
    server.send(200, file->type, &content);
#else
    server.send_P(200, file->type, (PGM_P) file->data, file->size);
#endif

}

// A phone that has just joined the own network asks a known address of the internet; the answer sends it to the page
bool isCaptiveRequest() {
    if (!isOwnNetwork) return false;
    String host = server.hostHeader();
    const int portAt = host.indexOf(':');
    if (portAt >= 0) host = host.substring(0, portAt);
    if (host == WiFi.softAPIP().toString()) return false;
    if (host == WiFi.localIP().toString()) return false;
    return host != String(HOST_NAME) + ".local";
}

const WebFile* findWebFile(const String& path) {
    for (size_t index = 0; index < WEB_FILE_COUNT; index++) {
        if (path == WEB_FILES[index].path) return &WEB_FILES[index];
    }
    return nullptr;
}

// *** WHO IS ASKING:

// A page of another site can send a POST to this board from a browser on this network. The browser writes where that
// page is from in Origin. curl and scripts have no Origin; they have the password.
bool isFromThisPage() {
    const String origin = server.header("Origin");
    if (origin.length() == 0) return true;
    return origin.endsWith(String("//") + server.hostHeader());
}

// Every /api/ request starts with this one
bool isAllowed() {

    if (!isFromThisPage()) {
        server.send(403, "application/json", "{\"error\":\"origin\"}");
        return false;
    }

    if (hasPanelPassword() && !server.authenticate(PANEL_USER, panelPassword())) {
        // WHY no WWW-Authenticate: the browser would open its own window; the page has its own card for it
        server.send(401, "application/json", "{\"error\":\"password\"}");
        return false;
    }

    return true;

}

// *** THE API:

void sendInfo() {

    if (!isAllowed()) return;

    String json;
    json.reserve(160 + (SENSOR_COUNT + SWITCH_COUNT + SLIDER_COUNT + BUTTON_COUNT) * 90);
    json += "{\"name\":" + quoted(HOST_NAME);
    json += ",\"chip\":" + quoted(CHIP_NAME); // the chip a file for /api/update must be made for

    json += ",\"sensors\":[";
    for (size_t index = 0; index < SENSOR_COUNT; index++) {
        if (index > 0) json += ",";
        json += "{\"key\":" + quoted(SENSORS[index].key);
        json += ",\"title\":" + quoted(SENSORS[index].title);
        json += ",\"unit\":" + quoted(SENSORS[index].unit) + "}";
    }

    json += "],\"switches\":[";
    for (size_t index = 0; index < SWITCH_COUNT; index++) {
        if (index > 0) json += ",";
        json += "{\"key\":" + quoted(SWITCHES[index].key);
        json += ",\"title\":" + quoted(SWITCHES[index].title);
        json += ",\"pin\":" + String(SWITCHES[index].pin) + "}";
    }

    json += "],\"sliders\":[";
    for (size_t index = 0; index < SLIDER_COUNT; index++) {
        if (index > 0) json += ",";
        json += "{\"key\":" + quoted(SLIDERS[index].key);
        json += ",\"title\":" + quoted(SLIDERS[index].title);
        json += ",\"unit\":" + quoted(SLIDERS[index].unit);
        json += ",\"min\":" + String(SLIDERS[index].minValue);
        json += ",\"max\":" + String(SLIDERS[index].maxValue) + "}";
    }

    json += "],\"buttons\":[";
    for (size_t index = 0; index < BUTTON_COUNT; index++) {
        if (index > 0) json += ",";
        json += "{\"key\":" + quoted(BUTTONS[index].key);
        json += ",\"title\":" + quoted(BUTTONS[index].title) + "}";
    }

    json += "]}";
    server.send(200, "application/json", json);

}

void sendState() {
    if (!isAllowed()) return;
    answerWithState();
}

void answerWithState() {
    server.sendHeader("Cache-Control", "no-store");
    server.send(200, "application/json", stateJson());
}

void setValues() {

    if (!isAllowed()) return;

    if (server.hasArg("led")) isLedOn = (server.arg("led") == "1");
    if (server.hasArg("brightness")) brightness = constrain(server.arg("brightness").toInt(), 0, PWM_MAX);
    showLed();

    for (size_t index = 0; index < SWITCH_COUNT; index++) {
        if (!server.hasArg(SWITCHES[index].key)) continue;
        switchStates[index] = (server.arg(SWITCHES[index].key) == "1");
        showSwitch(index);
    }
    for (size_t index = 0; index < SLIDER_COUNT; index++) {
        if (server.hasArg(SLIDERS[index].key)) changeSlider(index, server.arg(SLIDERS[index].key).toInt());
    }
    // WHY only a mark: the function can take its time (Ex: half a second for a door), and the answer must not wait
    for (size_t index = 0; index < BUTTON_COUNT; index++) {
        if (server.arg(BUTTONS[index].key) == "1") pressedButtons[index] = true;
    }

    answerWithState();

}

// The networks around the board. WHY so short: the page sorts them and shows each name once
void sendNetworks() {

    if (!isAllowed()) return;

    // WHY: the answer waits for the scan (2 or 3 seconds), and a try of the saved network would make it fail
    if (isRetrying) {
        WiFi.disconnect();
        isRetrying = false;
        retryAt = millis() + RETRY_EVERY_MS;
    }

    const int found = WiFi.scanNetworks();
    const int count = min(found, (int) NETWORKS_MAX);

    String json;
    json.reserve(16 + max(count, 0) * 60);
    json += "[";
    for (int index = 0; index < count; index++) {
        if (index > 0) json += ",";
        json += "{\"name\":" + quoted(WiFi.SSID(index));
        json += ",\"rssi\":" + String(WiFi.RSSI(index));
        json += ",\"isOpen\":" + String(isOpenNetwork(index) ? "true" : "false") + "}";
    }
    json += "]";

    WiFi.scanDelete();
    server.sendHeader("Cache-Control", "no-store");
    server.send(200, "application/json", json);

}

bool isOpenNetwork(int index) {
#if defined(ESP8266)
    return WiFi.encryptionType(index) == ENC_TYPE_NONE;
#else
    return WiFi.encryptionType(index) == WIFI_AUTH_OPEN;
#endif
}

// POST /api/setup: the page asks for a network. The answer is at once; the page follows it in "join" of the state
void startJoin() {

    if (!isAllowed()) return;

    if (!isOwnNetwork || joinState == JOIN_DONE) {
        server.send(409, "application/json", "{\"error\":\"not on its own network\"}");
        return;
    }

    const String name = server.arg("ssid");
    const String pass = server.arg("pass");
    const String panel = server.arg("panel");
    const bool isPassOkay = (pass.length() == 0) || isPasswordLength(pass);
    const bool isPanelOkay = (panel.length() == 0) ? hasPanelPassword() : isPasswordLength(panel);

    if (name.length() == 0 || name.length() > NETWORK_NAME_MAX || !isPassOkay || !isPanelOkay) {
        server.send(400, "application/json", "{\"error\":\"values\"}");
        return;
    }

    joinName = name;
    joinPass = pass;
    joinPanel = panel;
    joinStartedAt = millis();
    joinState = JOIN_TRYING;
    isRetrying = false;
    WiFi.disconnect();
    WiFi.begin(joinName.c_str(), joinPass.c_str());

    answerWithState();

}

bool isPasswordLength(const String& text) {
    return text.length() >= PASSWORD_MIN && text.length() <= PASSWORD_MAX;
}

// The network goes; the password of the panel stays (a network is not a reason to open the panel to everybody)
void forgetNetwork() {

    if (!isAllowed()) return;

    settings.ssid[0] = 0;
    settings.pass[0] = 0;
    saveSettings();

    answerWithState();
    restartAt = millis() + RESTART_DELAY_MS;

}

void restartBoard() {
    if (!isAllowed()) return;
    answerWithState();
    restartAt = millis() + RESTART_DELAY_MS;
}

// The values, as the page reads them (web/device.js)
String stateJson() {

    String json;
    json.reserve(560 + (SENSOR_COUNT + SWITCH_COUNT + SLIDER_COUNT) * 24);
    json += "{\"name\":" + quoted(HOST_NAME);
    json += ",\"board\":" + quoted(boardName());
    json += ",\"firmware\":" + quoted(FIRMWARE);
    json += ",\"ip\":" + quoted(currentAddress().toString());
    json += ",\"wifi\":" + quoted(isOwnNetwork ? String(HOST_NAME) : WiFi.SSID());
    json += ",\"ownNetwork\":" + jsonBool(isOwnNetwork);
    // The network it keeps trying while it is on its own network
    json += ",\"wanted\":" + quoted(isOwnNetwork ? networkName() : "");
    // WHY only what the page saved: a network in the code can not be forgotten from the page
    json += ",\"canForget\":" + jsonBool(strlen(settings.ssid) > 0 && strlen(SECRET_SSID) == 0);
    json += ",\"hasPassword\":" + jsonBool(hasPanelPassword());
    json += ",\"join\":" + quoted(joinStateName());
    // The new address, for the phone that is still on the own network at the end of the first run
    if (joinState == JOIN_DONE) json += ",\"homeIp\":" + quoted(WiFi.localIP().toString());
    // WHY null: on its own network the board has no signal to measure
    json += ",\"rssi\":" + (isOwnNetwork ? String("null") : String(WiFi.RSSI()));
#if HAS_TEMPERATURE
    if (!isSensorKey("temperature")) json += ",\"temperature\":" + numberOrNull(temperatureRead());
#endif
#if HAS_TOUCH
    if (SHOWS_FREE_PINS && TOUCH_PIN >= 0) json += ",\"touch\":" + String(touchRead(TOUCH_PIN));
#endif
    if (SHOWS_FREE_PINS) json += ",\"analog\":" + String(analogRead(A0));
    if (hasButton() && !isSensorKey("button")) json += ",\"button\":" + String(isButtonShown() ? 1 : 0);
    json += ",\"heap\":" + String(ESP.getFreeHeap());
    json += ",\"uptime\":" + String(uptimeMs());
    if (hasLed()) {
        json += ",\"led\":" + jsonBool(isLedOn);
        json += ",\"brightness\":" + String(brightness);
    }
    for (size_t index = 0; index < SENSOR_COUNT; index++) {
        json += String(",\"") + SENSORS[index].key + "\":" + numberOrNull(sensorValues[index]);
    }
    for (size_t index = 0; index < SWITCH_COUNT; index++) {
        json += String(",\"") + SWITCHES[index].key + "\":" + jsonBool(switchStates[index]);
    }
    for (size_t index = 0; index < SLIDER_COUNT; index++) {
        json += String(",\"") + SLIDERS[index].key + "\":" + String(sliderValues[index]);
    }
    json += "}";
    return json;

}

const char* joinStateName() {
    if (joinState == JOIN_TRYING) return "trying";
    if (joinState == JOIN_DONE) return "done";
    if (joinState == JOIN_FAILED) return "failed";
    return "";
}

String jsonBool(bool value) {
    return value ? "true" : "false";
}

// "text", with " and \ escaped (a Wi-Fi name can have them)
String quoted(const String& text) {
    String result = "\"";
    for (size_t index = 0; index < text.length(); index++) {
        const unsigned char letter = text[index];
        if (letter < 32) continue; // WHY: a control letter would break the JSON
        if (letter == '"' || letter == '\\') result += '\\';
        result += (char) letter;
    }
    return result + "\"";
}

// 46.5, 3.28, 42, or null (a sensor that gave no number)
String numberOrNull(float value) {
    if (isnan(value) || isinf(value)) return "null";
    String text = String(value, 2);
    while (text.endsWith("0")) text.remove(text.length() - 1);
    if (text.endsWith(".")) text.remove(text.length() - 1);
    return text;
}

// WHY 64 bits: millis() starts again from 0 after 49 days, and "On for" must not
uint64_t uptimeMs() {
#if defined(ESP8266)
    return micros64() / 1000;
#else
    return (uint64_t) esp_timer_get_time() / 1000;
#endif
}

String boardName() {
#if defined(ESP8266)
    return "ESP8266";
#else
    return ESP.getChipModel(); // Ex: ESP32-D0WD-V3, ESP32-S3
#endif
}

// *** THE UPDATE OVER WI-FI:

// WHY a mark in the firmware: the files of all the chips begin with the same byte, and a board that gets the file of
// another chip never starts again. This text is in every build of this sketch: a file without the one of this chip is
// not written over the running one. (WHY @ and ;: @ is only at its beginning, and esp32 is not esp32s3)
const char UPDATE_MARK[] = "@ozdenui-esp-panel:" CHIP_NAME ";";
const size_t UPDATE_MARK_LENGTH = sizeof(UPDATE_MARK) - 1;

// The parts of the file as they come (the server calls it again and again, before answerUpdate)
void receiveUpdate() {
    HTTPUpload& upload = server.upload();
    if (upload.status == UPLOAD_FILE_START) startUpdate();
    else if (upload.status == UPLOAD_FILE_WRITE) writeUpdate(upload.buf, upload.currentSize);
    else if (upload.status == UPLOAD_FILE_END) endUpdate();
    else if (upload.status == UPLOAD_FILE_ABORTED) cancelUpdate("cut");
}

void startUpdate() {

    updateBytes = 0;
    updateMarkLength = 0;
    isUpdateMarkFound = false;
    updateError = whyNoUpdate();
    if (updateError != nullptr) return;

    Serial.println("An update over Wi-Fi...");
#if defined(ESP8266)
    startImage();
    WiFiUDP::stopAll(); // WHY: what comes to the .local name would fill the memory while loop() waits for the file
    const uint32_t FLASH_SECTOR = 0x1000;
    const bool isStarted = Update.begin((ESP.getFreeSketchSpace() - FLASH_SECTOR) & ~(FLASH_SECTOR - 1));
#else
    const bool isStarted = Update.begin(UPDATE_SIZE_UNKNOWN);
#endif
    if (!isStarted) cancelUpdate("no room");

}

// Who can send one. nullptr: this one can
const char* whyNoUpdate() {
    if (!isFromThisPage()) return "origin";
    // WHY: a firmware can do everything, so a panel that is open to everybody does not take one
    if (!hasPanelPassword()) return "no password";
    if (!server.authenticate(PANEL_USER, panelPassword())) return "password";
    return nullptr;
}

void writeUpdate(uint8_t* data, size_t size) {

    if (updateError != nullptr) return;

    if (updateBytes == 0 && !isFirstBlockOkay(data, size)) {
        cancelUpdate("not this panel");
        return;
    }

    for (size_t index = 0; index < size; index++) {
        lookForUpdateMark(data[index]);
#if defined(ESP8266)
        followImage(updateBytes + index, data[index]);
#endif
    }
    updateBytes += size;

    if (Update.write(data, size) != size) cancelUpdate("no room");

}

bool isFirstBlockOkay(const uint8_t* data, size_t size) {
    const uint8_t FIRMWARE_BYTE = 0xE9;
    if (size == 0 || data[0] != FIRMWARE_BYTE) return false;
#if defined(ESP32)
    // WHY: a merged file (for the first upload with USB) has the start code of the board in front of the same firmware;
    // written as an update it would never start. A firmware has its description right after its two headers.
    const size_t DESCRIPTION_AT = sizeof(esp_image_header_t) + sizeof(esp_image_segment_header_t);
    uint32_t word = 0;
    if (size < DESCRIPTION_AT + sizeof(word)) return false;
    memcpy(&word, data + DESCRIPTION_AT, sizeof(word));
    return word == ESP_APP_DESC_MAGIC_WORD;
#else
    return true;
#endif
}

void lookForUpdateMark(uint8_t letter) {
    if (isUpdateMarkFound) return;
    if (letter == (uint8_t) UPDATE_MARK[updateMarkLength]) updateMarkLength++;
    else updateMarkLength = (letter == (uint8_t) UPDATE_MARK[0]) ? 1 : 0;
    isUpdateMarkFound = (updateMarkLength == UPDATE_MARK_LENGTH);
}

#if defined(ESP8266)
// WHY: an ESP8266 does not check a firmware, so the first half of a file would be written too, and the board would never
// start again. (An ESP32 checks it before it starts it.) The file says how long it is: after 4 KB of start code come a
// header and its parts, each with its size.
const uint32_t IMAGE_AT = 0x1000;
const uint32_t IMAGE_HEADER_SIZE = 8;
const uint32_t PART_HEADER_SIZE = 8; // its address, then its size (4 + 4 bytes)
uint32_t partAt = 0;                 // where the next part begins
uint32_t partSize = 0;
uint8_t partsLeft = 0;

void startImage() {
    partAt = IMAGE_AT + IMAGE_HEADER_SIZE;
    partSize = 0;
    partsLeft = 0;
}

void followImage(uint32_t place, uint8_t value) {
    if (place == IMAGE_AT + 1) partsLeft = value;
    const uint32_t sizeAt = partAt + 4;
    if (partsLeft == 0 || place < sizeAt) return;
    partSize |= (uint32_t) value << (8 * (place - sizeAt));
    if (place < sizeAt + 3) return;
    partAt += PART_HEADER_SIZE + partSize;
    partSize = 0;
    partsLeft--;
}

bool isImageWhole() {
    return partAt > IMAGE_AT + IMAGE_HEADER_SIZE && partsLeft == 0 && updateBytes > partAt;
}
#endif

void endUpdate() {

    if (updateError != nullptr) return;

    if (!isUpdateMarkFound) {
        cancelUpdate("not this panel");
        return;
    }
#if defined(ESP8266)
    if (!isImageWhole()) {
        cancelUpdate("cut");
        return;
    }
#endif
    // The board starts with the new firmware from now on (an ESP32 checks it once more here)
    if (!Update.end(true)) cancelUpdate("not written");

}

// The firmware that runs stays: the new one was written beside it
void cancelUpdate(const char* error) {
    if (updateError != nullptr) return;
    updateError = error;
#if defined(ESP8266)
    Update.end(false);
    startAddressName();
#else
    Update.abort();
#endif
    Serial.printf("No update: %s\n", error);
}

// The answer, after the last byte of the file
void answerUpdate() {

    const char* error = updateError;
    updateError = "no file"; // for a request with no file in it

    if (error == nullptr) {
        Serial.printf("Updated: %u bytes\n", (unsigned int) updateBytes);
        answerWithState();
        restartAt = millis() + RESTART_DELAY_MS;
        return;
    }

    int code = 400;
    if (strcmp(error, "password") == 0) code = 401;
    if (strcmp(error, "origin") == 0 || strcmp(error, "no password") == 0) code = 403;
    server.send(code, "application/json", "{\"error\":" + quoted(error) + "}");

}

// *** YOUR SENSORS, SWITCHES, SLIDERS AND BUTTONS:

void readSensors() {
    if (sensorsReadAt != 0 && millis() - sensorsReadAt < SENSOR_READ_MS) return;
    sensorsReadAt = millis();
    for (size_t index = 0; index < SENSOR_COUNT; index++) {
        sensorValues[index] = SENSORS[index].read();
    }
}

void startSwitches() {
    for (size_t index = 0; index < SWITCH_COUNT; index++) {
        switchStates[index] = false;
        showSwitch(index); // WHY before pinMode: a relay must not click on at the start of the board
        pinMode(SWITCHES[index].pin, OUTPUT);
        showSwitch(index); // WHY again: on some chips a pin takes its level only after pinMode
    }
}

void showSwitch(size_t index) {
    const bool isPinHigh = (switchStates[index] != SWITCHES[index].isOnWhenLow);
    digitalWrite(SWITCHES[index].pin, isPinHigh ? HIGH : LOW);
}

bool isSwitchPin(int pin) {
    for (size_t index = 0; index < SWITCH_COUNT; index++) {
        if (SWITCHES[index].pin == pin) return true;
    }
    return false;
}

// The last values, or the ones of the sketch on a new board (and when the keys of SLIDERS are others now)
void startSliders() {
    const bool isSaved = (settings.slidersMark == slidersMark());
    for (size_t index = 0; index < SLIDER_COUNT; index++) {
        changeSlider(index, isSaved ? settings.sliderValues[index] : SLIDERS[index].startValue);
    }
    slidersSaveAt = 0; // WHY: nothing has changed yet
}

void changeSlider(size_t index, int value) {
    const PanelSlider& slider = SLIDERS[index];
    sliderValues[index] = constrain(value, slider.minValue, slider.maxValue);
    slidersSaveAt = millis() + SLIDER_SAVE_MS;
    if (slider.change != nullptr) slider.change(sliderValues[index]);
}

void saveSliders() {
    slidersSaveAt = 0;
    bool isSame = (settings.slidersMark == slidersMark());
    for (size_t index = 0; index < SLIDER_COUNT; index++) {
        if (settings.sliderValues[index] != sliderValues[index]) isSame = false;
        settings.sliderValues[index] = sliderValues[index];
    }
    settings.slidersMark = slidersMark();
    if (!isSame) saveSettings();
}

// A number made from the keys: other keys, another number (FNV-1a)
uint32_t slidersMark() {
    uint32_t mark = 2166136261u;
    for (size_t index = 0; index < SLIDER_COUNT; index++) {
        for (const char* letter = SLIDERS[index].key; *letter != 0; letter++) mark = (mark ^ (uint8_t) *letter) * 16777619u;
        mark = (mark ^ ',') * 16777619u;
    }
    return mark;
}

void runButtons() {
    for (size_t index = 0; index < BUTTON_COUNT; index++) {
        if (!pressedButtons[index]) continue;
        pressedButtons[index] = false;
        BUTTONS[index].press();
    }
}

// *** FOR YOUR OWN CODE (loopMine): a key of your lists

float sensorValue(const char* key) {
    for (size_t index = 0; index < SENSOR_COUNT; index++) {
        if (strcmp(SENSORS[index].key, key) == 0) return sensorValues[index];
    }
    return NAN;
}

int sliderValue(const char* key) {
    for (size_t index = 0; index < SLIDER_COUNT; index++) {
        if (strcmp(SLIDERS[index].key, key) == 0) return sliderValues[index];
    }
    return 0;
}

bool isSwitchOn(const char* key) {
    for (size_t index = 0; index < SWITCH_COUNT; index++) {
        if (strcmp(SWITCHES[index].key, key) == 0) return switchStates[index];
    }
    return false;
}

void setSwitch(const char* key, bool isOn) {
    for (size_t index = 0; index < SWITCH_COUNT; index++) {
        if (strcmp(SWITCHES[index].key, key) != 0) continue;
        if (switchStates[index] == isOn) return;
        switchStates[index] = isOn;
        showSwitch(index);
        return;
    }
}

// *** THE KEYS:

// The keys of the board in /api/state that a line of yours can not have
const char* const BOARD_KEYS[] = {
    "name", "board", "firmware", "ip", "wifi", "ownNetwork", "wanted", "canForget", "hasPassword", "join", "homeIp",
    "rssi", "heap", "uptime", "led", "brightness",
};

bool isSensorKey(const char* key) {
    for (size_t index = 0; index < SENSOR_COUNT; index++) {
        if (strcmp(SENSORS[index].key, key) == 0) return true;
    }
    return false;
}

// WHY: a key that is there twice shows a wrong value on the page, and nothing else would say why
void checkKeys() {

    const size_t count = SENSOR_COUNT + SWITCH_COUNT + SLIDER_COUNT + BUTTON_COUNT;

    for (size_t index = 0; index < count; index++) {
        const char* key = ownKey(index);
        bool isGood = (strlen(key) > 0);
        for (const char* letter = key; *letter != 0; letter++) {
            if (!isalnum((unsigned char) *letter) && *letter != '_') isGood = false;
        }
        for (const char* boardKey : BOARD_KEYS) {
            if (strcmp(key, boardKey) == 0) isGood = false;
        }
        for (size_t other = 0; other < index; other++) {
            if (strcmp(key, ownKey(other)) == 0) isGood = false;
        }
        if (!isGood) Serial.printf("CHANGE THE KEY \"%s\": letters and digits, used once, not a key of the board\n", key);
    }

}

// The keys of the four lists, one after the other
const char* ownKey(size_t index) {
    if (index < SENSOR_COUNT) return SENSORS[index].key;
    index -= SENSOR_COUNT;
    if (index < SWITCH_COUNT) return SWITCHES[index].key;
    index -= SWITCH_COUNT;
    if (index < SLIDER_COUNT) return SLIDERS[index].key;
    return BUTTONS[index - SLIDER_COUNT].key;
}

// *** THE LED AND THE BUTTON:

bool hasLed() {
    return LED_PIN >= 0 && !isSwitchPin(LED_PIN);
}

// WHY: a relay on the pin of the button would look like a button held down, and the board would forget its settings
bool hasButton() {
    return BUTTON_PIN >= 0 && !isSwitchPin(BUTTON_PIN);
}

void showLed() {
    if (!hasLed()) return;
    // WHY squared: the eye sees the low steps of a LED much more than the high ones (so 50 % looks like half)
    int level = isLedOn ? (brightness * brightness) / PWM_MAX : 0;
#if defined(RGB_BUILTIN)
    rgbLedWrite(LED_PIN, 0, 0, level); // blue, like the LED of the other boards
#else
    if (LED_IS_ON_WHEN_LOW) level = PWM_MAX - level;
    analogWrite(LED_PIN, level);
#endif
}

void watchButton() {

    if (!hasButton()) return;

    if (digitalRead(BUTTON_PIN) != LOW) {
        buttonDownAt = 0;
        return;
    }

    buttonSeenAt = millis();
    if (buttonDownAt == 0) buttonDownAt = buttonSeenAt;
    if (buttonSeenAt - buttonDownAt >= FORGET_HOLD_MS) forgetEverything();

}

bool isButtonShown() {
    return (buttonSeenAt != 0) && (millis() - buttonSeenAt < BUTTON_SHOW_MS);
}

// WHY the password too: this is the way back for someone who forgot it (it needs a hand on the board)
void forgetEverything() {

    Serial.println("The button: forgetting the network and the password");
    clearSettings();
    saveSettings();

    // WHY: the hand on the button must see that it worked
    const int BLINKS = 3;
    const int BLINK_MS = 120;
    isLedOn = true;
    for (int blink = 0; blink < BLINKS; blink++) {
        brightness = PWM_MAX;
        showLed();
        delay(BLINK_MS);
        brightness = 0;
        showLed();
        delay(BLINK_MS);
    }

    ESP.restart();

}
