/* Bismillah */

/*

board.cpp - OzdenUI ESP Panel v0.1

The parts of a drawn ESP8266 that the host emulation of its Arduino core does not have: networks to join, an own network,
a button, pins and a flash. tools/sketch-on-pc.js takes the ones of the core out and puts these in.

What the board sees is in the file BOARD_CONTROL (an environment variable), one word and one number on a line; it can
change while the sketch runs:
  router 1     0: the home network is away
  button 0     1: the button is held down
  phones 0     how many phones are on the own network of the board
  analog 2400  what analogRead() gives
What the board does goes into files next to it: pins.txt (a line for every change: "14 1"), update.bin (the firmware an
update wrote, when it was taken).

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-esp-panel/

Copyright 2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

#include <Arduino.h>
#include <Esp.h>
#include <arpa/inet.h>
#include <eboot_command.h>
#include <stdio.h>
#include <string.h>
#include <map>
#include <string>
#include <vector>

extern "C" {
#include <user_interface.h>
}

// *** WHAT THE BOARD SEES AND DOES:

static std::string controlPath() {
    const char* path = getenv("BOARD_CONTROL");
    return path ? path : "board.txt";
}

static std::string besideControl(const char* name) {
    const std::string path = controlPath();
    const size_t slash = path.find_last_of('/');
    return (slash == std::string::npos) ? name : path.substr(0, slash + 1) + name;
}

static int seen(const char* word, int whenMissing) {
    static std::map<std::string, int> values;
    static unsigned long readAt = 0;
    const unsigned long READ_EVERY_MS = 50; // WHY: digitalRead() asks a thousand times a second
    if (readAt == 0 || millis() - readAt > READ_EVERY_MS) {
        readAt = millis() + 1;
        FILE* file = fopen(controlPath().c_str(), "r");
        char name[32];
        int value = 0;
        while (file && fscanf(file, "%31s %d", name, &value) == 2) values[name] = value;
        if (file) fclose(file);
    }
    return values.count(word) ? values[word] : whenMissing;
}

// *** THE PINS:

const int PIN_COUNT = 17;
const int BUTTON = 0;
static int pinLevels[PIN_COUNT];

static void setPin(uint8_t pin, int level) {
    if (pin >= PIN_COUNT) return;
    static bool isWritten[PIN_COUNT];
    if (isWritten[pin] && pinLevels[pin] == level) return;
    isWritten[pin] = true;
    pinLevels[pin] = level;
    FILE* file = fopen(besideControl("pins.txt").c_str(), "a");
    if (!file) return;
    fprintf(file, "%d %d\n", pin, level);
    fclose(file);
}

void digitalWrite(uint8_t pin, uint8_t level) { setPin(pin, level); }
void analogWrite(uint8_t pin, int level) { setPin(pin, level); }
int analogRead(uint8_t) { return seen("analog", 2400); } // 42 % in the example of the sketch

int digitalRead(uint8_t pin) {
    if (pin == BUTTON) return seen("button", 0) ? LOW : HIGH;
    return (pin < PIN_COUNT) ? pinLevels[pin] : LOW;
}

// *** WI-FI:

const char* const HOME = "home-wifi";
const char* const OPEN = "office-guest";
const char* const WRONG_PASSWORD = "wrong-password";
const unsigned long JOIN_MS = 700;
const unsigned long SCAN_MS = 300;

static uint8 wifiMode = NULL_MODE;
static station_config wanted;
static unsigned long joinedAt = 0; // 0: not joining
static scan_done_cb_t scanDone = nullptr;
static void* scanList = nullptr;

// WHY this one too: the core's version is the server's (it looks for an interface of this computer)
extern "C" bool core_wifi_get_ip_info(uint8 index, struct ip_info* info);

static bool isInTheAir() {
    const char* name = (const char*) wanted.ssid;
    if (!seen("router", 1)) return false;
    return strcmp(name, HOME) == 0 || strcmp(name, OPEN) == 0;
}

extern "C" {

uint8 wifi_get_opmode(void) { return wifiMode; }
bool wifi_set_opmode(uint8 mode) { wifiMode = mode; return true; }
bool wifi_set_opmode_current(uint8 mode) { wifiMode = mode; return true; }

bool wifi_station_get_config(struct station_config* config) { *config = wanted; return true; }
bool wifi_station_set_config_current(struct station_config* config) { wanted = *config; return true; }

bool wifi_station_connect(void) { joinedAt = millis() + JOIN_MS; return true; }
bool wifi_station_disconnect(void) { joinedAt = 0; return true; }

station_status_t wifi_station_get_connect_status(void) {
    if (joinedAt == 0) return STATION_IDLE;
    if (millis() < joinedAt) return STATION_CONNECTING;
    if (!isInTheAir()) return STATION_NO_AP_FOUND;
    if (strcmp((const char*) wanted.password, WRONG_PASSWORD) == 0) return STATION_WRONG_PASSWORD;
    return STATION_GOT_IP;
}

sint8 wifi_station_get_rssi(void) { return -58; }
uint8 wifi_softap_get_station_num(void) { return seen("phones", 0); }

bool wifi_get_ip_info(uint8 index, struct ip_info* info) {
    core_wifi_get_ip_info(index, nullptr);
    if (info) info->ip.addr = inet_addr(index == SOFTAP_IF ? "192.168.4.1" : "127.0.0.1");
    if (info) info->netmask.addr = inet_addr("255.255.255.0");
    if (info) info->gw.addr = info->ip.addr;
    return true;
}

bool wifi_station_scan(struct scan_config*, scan_done_cb_t done) {
    struct Network { const char* name; int rssi; AUTH_MODE lock; };
    static const Network NETWORKS[] = {
        { HOME, -48, AUTH_WPA2_PSK }, { HOME, -70, AUTH_WPA2_PSK }, { "say \"hi\" \\ 5G", -71, AUTH_WPA2_PSK },
        { OPEN, -80, AUTH_OPEN }, { "", -60, AUTH_WPA2_PSK },
    };
    const size_t count = sizeof(NETWORKS) / sizeof(Network);
    static bss_info list[count];
    memset(list, 0, sizeof(list));
    for (size_t index = 0; index < count; index++) {
        strcpy((char*) list[index].ssid, NETWORKS[index].name);
        list[index].ssid_len = strlen(NETWORKS[index].name);
        list[index].rssi = NETWORKS[index].rssi;
        list[index].authmode = NETWORKS[index].lock;
        list[index].next.stqe_next = (index + 1 < count) ? &list[index + 1] : nullptr;
    }
    scanDone = done;
    scanList = list;
    return true;
}

// The core waits here for the answer of a scan (it calls this again and again)
void esp_suspend(void) {
    if (!scanDone) return;
    const scan_done_cb_t done = scanDone;
    scanDone = nullptr;
    delay(SCAN_MS);
    done(scanList, OK);
}

}

// *** THE FLASH:

const uint32_t FLASH_SIZE = 4 * 1024 * 1024;
static std::vector<uint8_t> flash(FLASH_SIZE, 0xff);

// WHY: the emulation has no file system, so the core counts the place of an update back from an address that is not there
static uint8_t* flashAt(uint32_t place) { return &flash[place % FLASH_SIZE]; }

bool EspClass::flashEraseSector(uint32_t sector) {
    memset(flashAt(sector * 0x1000), 0xff, 0x1000);
    return true;
}

bool EspClass::flashWrite(uint32_t place, const uint8_t* data, size_t size) {
    memcpy(flashAt(place), data, size);
    return true;
}

bool EspClass::flashRead(uint32_t place, uint8_t* data, size_t size) {
    memcpy(data, flashAt(place), size);
    return true;
}

bool EspClass::flashWrite(uint32_t place, const uint32_t* data, size_t size) { return flashWrite(place, (const uint8_t*) data, size); }
bool EspClass::flashRead(uint32_t place, uint32_t* data, size_t size) { return flashRead(place, (uint8_t*) data, size); }

uint32_t EspClass::getFreeSketchSpace() { return 1024 * 1024; }

// The updater leaves this order for the start code of the board: copy the new firmware over the old one
void eboot_command_write(struct eboot_command* command) {
    FILE* file = fopen(besideControl("update.bin").c_str(), "wb");
    if (!file) return;
    fwrite(flashAt(command->args[0]), 1, command->args[2], file);
    fclose(file);
}

uint64_t micros64() { return micros(); }
