# Device pairing protocol

Requirements:
- R1. Two devices on the same local network establish a shared session key.
- R2. A passive eavesdropper on the network cannot learn the session key.
- R3. An active man-in-the-middle is detected when the user compares a
  short code shown on both screens.
- R4. Session messages are confidential and tamper-evident.
- R5. Replayed session messages are rejected.
- R6. Compromise of any long-term key does not expose past sessions.

Design:
1. Each device has a long-term Ed25519 identity keypair.
2. For each pairing, both devices generate ephemeral X25519 keypairs.
3. Device A sends a commitment `SHA-256(ephA || nonceA)` before revealing
   anything.
4. Device B replies with its ephemeral public key `ephB` and a random
   `nonceB`.
5. Device A reveals `ephA` and `nonceA`; B checks them against the
   commitment.
6. Each device signs its own ephemeral public key with its Ed25519
   identity key, and the devices exchange and verify the signatures.
7. Shared secret = `X25519(ephA, ephB)`.
8. HKDF over the shared secret, salted with `nonceA || nonceB`, derives an
   encryption key and a separate MAC key.
9. Short code = first 6 decimal digits of
   `SHA-256(ephA || ephB || nonceA || nonceB)`, shown on both screens.
10. Each message is encrypted with AES-256-CBC, then authenticated with
    HMAC-SHA256 over the ciphertext using the MAC key.
11. Each message carries a random 128-bit IV for CBC.
12. Each message carries a 64-bit sequence number and a timestamp. The
    receiver rejects any sequence number it has already seen or that goes
    backwards, and any timestamp older than 30 seconds.
13. Both keys are rotated every 100 messages by re-running HKDF with a
    counter.
14. Pairing aborts if any step takes longer than 60 seconds.
