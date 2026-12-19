#!/bin/sh
# V5.1 "shell" channel template. The app calls:  notify.sh <phone> sms "<text>"   - exit 0 = sent, anything else = failed (the next channel is tried).
# Put ONE light command below (curl to your own gateway, mailx, a WhatsApp CLI ...), then DELETE the "exit 3" line.
# Activate it by setting FISHADDA_NOTIFY_SCRIPT=/full/path/to/this/file in secrets.properties.
TO="$1"; KIND="$2"; TEXT="$3"
# example:  curl -s -m 15 -X POST "http://192.168.1.50:8080/message" -H 'Content-Type: application/json' -d "{\"phoneNumbers\":[\"$TO\"],\"message\":\"$TEXT\"}" >/dev/null && exit 0
exit 3
