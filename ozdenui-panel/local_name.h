/* Bismillah */

/*

local_name.h - OzdenUI ESP Panel v0.1

The .local name of an ESP8266: it answers the question "where is ozdenui-panel.local?" of the devices on the same network
(mDNS, RFC 6762). An ESP32 uses the library of its core.
WHY not ESP8266mDNS of the core: a computer asks for two addresses, IPv4 and IPv6. That library answers the first one and
says nothing to the second, so Chrome on a Mac waits 5 seconds for it, every time. Here every answer also says "there is
nothing but an IPv4 address" (an NSEC record).

USAGE:
LocalName localName;
localName.begin("ozdenui-panel", WiFi.localIP()); // again after the board joins a network
localName.update();                               // in loop()

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-esp-panel/

Copyright 2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

#pragma once

#include <Arduino.h>
#include <WiFiUdp.h>

class LocalName {

public:

    void begin(const char* name, const IPAddress& boardAddress) {
        fullName = String(name) + ".local";
        address = boardAddress;
        udp.stop();
        udp.beginMulticast(address, everybody(), PORT);
        announcesLeft = ANNOUNCES;
        announceAt = millis();
    }

    void update() {

        // WHY: a device that knew another address of this name forgets it
        if (announcesLeft > 0 && (int32_t) (millis() - announceAt) >= 0) {
            announcesLeft--;
            announceAt = millis() + ANNOUNCE_EVERY_MS;
            sendToEverybody();
        }

        if (udp.parsePacket() <= 0) return;
        const int size = udp.read(packet, sizeof(packet)); // the questions come first: the end of a long one is not needed
        packetSize = (size > 0) ? size : 0;
        answerPacket();

    }

private:

    static const uint16_t PORT = 5353;
    static const int ANNOUNCES = 2;
    static const unsigned long ANNOUNCE_EVERY_MS = 1000;
    static const uint32_t LIFE_S = 120;     // how long a device may remember the address
    static const uint32_t SHORT_LIFE_S = 10; // for a program that asks from another port (Ex: dig, some phones)
    static const size_t HEAD_SIZE = 12;
    static const size_t NAME_MAX_SIZE = 80; // "name.local": a part of a name is 63 letters at most

    static const uint16_t TYPE_A = 1;       // an IPv4 address
    static const uint16_t TYPE_NSEC = 47;   // "this name has only these types"
    static const uint16_t TYPE_ANY = 255;
    static const uint16_t CLASS_IN = 1;
    static const uint16_t TOP_BIT = 0x8000; // in a question: "answer only me"; in an answer: "forget what you knew"

    WiFiUDP udp;
    String fullName;
    IPAddress address;
    int announcesLeft = 0;
    unsigned long announceAt = 0;
    uint8_t packet[512];
    size_t packetSize = 0;

    static IPAddress everybody() {
        return IPAddress(224, 0, 0, 251);
    }

    // *** THE QUESTION:

    void answerPacket() {

        if (packetSize < HEAD_SIZE) return;
        const bool isQuestion = (packet[2] & 0xF8) == 0; // not an answer, and not another kind of message
        if (!isQuestion) return;

        const uint16_t count = numberAt(4);
        size_t at = HEAD_SIZE;

        for (uint16_t index = 0; index < count; index++) {
            char name[NAME_MAX_SIZE];
            if (!readName(at, name) || at + 4 > packetSize) return;
            const uint16_t type = numberAt(at);
            const uint16_t kind = numberAt(at + 2);
            at += 4;
            if (!fullName.equalsIgnoreCase(name)) continue;

            if (udp.remotePort() != PORT) sendToProgram(type);
            else if (kind & TOP_BIT) sendToOne();
            else sendToEverybody();
            return; // one answer says everything about the name
        }

    }

    uint16_t numberAt(size_t at) const {
        return (packet[at] << 8) | packet[at + 1];
    }

    // The parts of a name, each with its length in front of it; a 0 ends it. A part can also be a jump to a name before it.
    // false: the packet is broken. WHY the checks at every step: anybody on the network can send one
    bool readName(size_t& at, char* name) const {

        const int STEPS_MAX = 40; // WHY: two jumps to each other would never end
        size_t from = at;
        size_t length = 0;
        bool hasJumped = false;

        for (int step = 0; step < STEPS_MAX; step++) {

            if (from >= packetSize) return false;
            const uint8_t partSize = packet[from];

            if (partSize == 0) {
                name[length] = 0;
                if (!hasJumped) at = from + 1;
                return true;
            }

            if ((partSize & 0xC0) == 0xC0) {
                if (from + 1 >= packetSize) return false;
                if (!hasJumped) at = from + 2;
                hasJumped = true;
                from = numberAt(from) & 0x3FFF;
                continue;
            }

            if (partSize > 63 || from + 1 + partSize > packetSize) return false;
            if (length > 0) addLetter(name, length, '.');
            for (uint8_t index = 0; index < partSize; index++) addLetter(name, length, (char) packet[from + 1 + index]);
            from += 1 + partSize;

        }
        return false;

    }

    // A name longer than the room is cut: it is not ours
    static void addLetter(char* name, size_t& length, char letter) {
        if (length < NAME_MAX_SIZE - 1) name[length++] = letter;
    }

    // *** THE ANSWER:

    void sendToEverybody() {
        udp.beginPacketMulticast(everybody(), PORT, address, 255);
        writeAnswer();
        udp.endPacket();
    }

    void sendToOne() {
        udp.beginPacket(udp.remoteIP(), udp.remotePort());
        writeAnswer();
        udp.endPacket();
    }

    void writeAnswer() {
        writeHead(0, 0, 2);
        writeName();
        writeAddress(TOP_BIT | CLASS_IN, LIFE_S);
        writeNameAgain();
        writeOnlyAddress();
    }

    // A program that knows only the usual DNS: its question goes back too, with the number it gave
    void sendToProgram(uint16_t type) {
        const bool wantsAddress = (type == TYPE_A || type == TYPE_ANY);
        udp.beginPacket(udp.remoteIP(), udp.remotePort());
        writeHead(numberAt(0), 1, wantsAddress ? 1 : 0);
        writeName();
        writeNumber(type);
        writeNumber(CLASS_IN);
        if (wantsAddress) {
            writeNameAgain();
            writeAddress(CLASS_IN, SHORT_LIFE_S);
        }
        udp.endPacket();
    }

    void writeHead(uint16_t id, uint16_t questions, uint16_t answers) {
        writeNumber(id);
        writeNumber(0x8400); // an answer, from the one who knows
        writeNumber(questions);
        writeNumber(answers);
        writeNumber(0);
        writeNumber(0);
    }

    void writeAddress(uint16_t kind, uint32_t life) {
        writeNumber(TYPE_A);
        writeNumber(kind);
        writeLife(life);
        writeNumber(4);
        for (int index = 0; index < 4; index++) udp.write(address[index]);
    }

    // NSEC: the name again, then a list with one bit for each type it has (only the bit of TYPE_A)
    void writeOnlyAddress() {
        writeNumber(TYPE_NSEC);
        writeNumber(TOP_BIT | CLASS_IN);
        writeLife(LIFE_S);
        writeNumber(5);
        writeNameAgain();
        udp.write((uint8_t) 0);
        udp.write((uint8_t) 1);
        udp.write((uint8_t) (0x80 >> TYPE_A));
    }

    // "name.local" -> 4 name 5 local 0
    void writeName() {
        const int dotAt = fullName.lastIndexOf('.');
        writePart(fullName.substring(0, dotAt));
        writePart(fullName.substring(dotAt + 1));
        udp.write((uint8_t) 0);
    }

    void writePart(const String& part) {
        udp.write((uint8_t) part.length());
        udp.write((const uint8_t*) part.c_str(), part.length());
    }

    // A jump to the first name of the answer
    void writeNameAgain() {
        writeNumber(0xC000 | HEAD_SIZE);
    }

    void writeLife(uint32_t seconds) {
        writeNumber(seconds >> 16);
        writeNumber(seconds & 0xFFFF);
    }

    void writeNumber(uint16_t number) {
        udp.write((uint8_t) (number >> 8));
        udp.write((uint8_t) (number & 0xFF));
    }

};
